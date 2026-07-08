import express from 'express';
import axios from 'axios';
import mongoose from 'mongoose';
import Agent from '../models/Agents.js';
import { normalizeCategory } from '../utils/category.js';
import { createSlug } from '../utils/slug.js';
import { calculateAgentHash } from '../utils/hash.js';

const router = express.Router();

const convertGoogleDriveUrl = (url) => {
  if (typeof url !== 'string') return url;
  const driveRegex = /(?:drive\.google\.com\/(?:file\/d\/|open\?id=)|docs\.google\.com\/(?:file\/d\/|open\?id=))([a-zA-Z0-9_-]+)/;
  const match = url.match(driveRegex);
  if (match && match[1]) {
    return `https://lh3.googleusercontent.com/d/${match[1]}`;
  }
  return url;
};

// Simple in-memory upload state tracking
let currentUploadState = {
  status: 'idle', // 'syncing', 'synced', 'uploading', 'completed', 'failed'
  progress: {
    total: 0,
    current: 0,
    uploaded: 0,
    updated: 0,
    deleted: 0,
    skipped: 0,
    failed: 0,
    currentAgentName: '',
    categoriesCreated: 0,
    timeStarted: null,
    timeTaken: null
  },
  error: null,
  syncedData: null,
  comparison: null
};

// Parse CSV content simple parser
function parseCSV(text) {
  const lines = [];
  let row = [""];
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const next = text[i+1];

    if (c === '"') {
      if (inQuotes && next === '"') {
        row[row.length - 1] += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === ',' && !inQuotes) {
      row.push('');
    } else if ((c === '\r' || c === '\n') && !inQuotes) {
      if (c === '\r' && next === '\n') {
        i++;
      }
      lines.push(row);
      row = [''];
    } else {
      row[row.length - 1] += c;
    }
  }
  if (row.length > 1 || row[0] !== '') {
    lines.push(row);
  }
  return lines;
}

// Map column headers to standard object keys case-insensitively
function normalizeHeader(header) {
  return header.toLowerCase().replace(/[^a-z0-9]/g, '');
}

// Synchronize sheet data
router.post('/sync', async (req, res) => {
  const { sheetUrl } = req.body;
  
  if (!sheetUrl) return res.status(400).json({ success: false, error: 'Google Sheet URL is required.' });

  const sheetIdMatch = sheetUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!sheetIdMatch) return res.status(400).json({ success: false, error: 'Invalid Google Sheet URL format.' });

  const sheetId = sheetIdMatch[1];
  const gidMatch = sheetUrl.match(/[\#\&]gid=([0-9]+)/);
  const gidParam = gidMatch ? `&gid=${gidMatch[1]}` : '';
  const csvExportUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv${gidParam}`;

  currentUploadState.status = 'syncing';
  currentUploadState.error = null;

  let response;
  try {
    response = await axios.get(csvExportUrl, { timeout: 15000 });
  } catch (fetchErr) {
    currentUploadState.status = 'failed';
    return res.status(400).json({ success: false, error: 'Failed to fetch CSV from Google.' });
  }

  const csvData = response.data;
  let rows;
  try {
    rows = parseCSV(csvData);
  } catch (parseErr) {
    currentUploadState.status = 'failed';
    return res.status(400).json({ success: false, error: 'CSV parsing failed.' });
  }

  const headers = rows[0].map(h => normalizeHeader(h));
  const nameIdx = headers.indexOf('agentname');
  const descIdx = headers.indexOf('description');
  const catIdx = headers.indexOf('category');

  if (nameIdx === -1 || descIdx === -1 || catIdx === -1) {
    currentUploadState.status = 'failed';
    return res.status(400).json({ success: false, error: 'Missing required columns.' });
  }

  const getVal = (row, headerName) => {
    const idx = headers.indexOf(normalizeHeader(headerName));
    return idx !== -1 ? row[idx] : undefined;
  };

  const validRows = [];
  let invalidRowsCount = 0;
  const categoriesFound = {};

  const existingAgents = await Agent.find({ isDeleted: { $ne: true } }).lean();
  const seenDbIds = new Set();

  const newAgents = [];
  const updatedAgents = [];
  const unchangedAgents = [];

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.length === 0 || r.join('').trim() === '') continue; 

    const agentName = r[nameIdx]?.trim();
    if (!agentName) {
      invalidRowsCount++;
      continue;
    }

    const description = r[descIdx]?.trim() || '';
    const rawCategory = r[catIdx]?.trim() || 'Upcoming';

    let category = normalizeCategory(rawCategory);
    if (/Ai CashFlow|Ai Builder|Ai Creatives/i.test(agentName || '')) {
      category = 'Upcoming';
    }
    categoriesFound[category] = (categoriesFound[category] || 0) + 1;

    const parsedAgent = {
      agentName,
      description,
      category,
      subCategory: getVal(r, 'Sub Category') || '',
      logoUrl: getVal(r, 'Logo URL') || '',
      bannerUrl: getVal(r, 'Banner URL') || '',
      prompt: getVal(r, 'Prompt') || '',
      welcomeMessage: getVal(r, 'Welcome Message') || '',
      planMonthly: getVal(r, 'Plan Monthly') || '',
      planYearly: getVal(r, 'Plan Yearly') || '',
      status: getVal(r, 'Status') || 'Live',
      tags: getVal(r, 'Tags') || '',
      industry: getVal(r, 'Industry') || '',
      version: getVal(r, 'Version') || '1.0.0',
      language: getVal(r, 'Language') || 'en',
      knowledgeBaseUrl: getVal(r, 'Knowledge Base URL') || '',
      website: getVal(r, 'Website') || '',
      email: getVal(r, 'Email') || '',
      phone: getVal(r, 'Phone') || ''
    };

    const rowHash = calculateAgentHash(parsedAgent);
    parsedAgent.lastModifiedHash = rowHash;
    parsedAgent.sheetId = sheetId;
    parsedAgent.spreadsheetUrl = sheetUrl.trim();
    parsedAgent.sheetRowId = String(i + 1);

    let match = null;
    const rowId = getVal(r, 'Agent ID') || getVal(r, 'ID');
    if (rowId && mongoose.Types.ObjectId.isValid(rowId.trim())) {
      match = existingAgents.find(db => db._id.toString() === rowId.trim());
    }
    if (!match) {
      const cleanName = agentName.toLowerCase();
      match = existingAgents.find(db => {
        const dbName = (db.agentName || db.name || '').toLowerCase();
        return dbName === cleanName;
      });
    }
    if (!match) {
      const rowSlug = createSlug(agentName);
      match = existingAgents.find(db => db.slug === rowSlug);
    }

    if (match) {
      const dbHash = calculateAgentHash(match);
      const changes = [];
      if ((parsedAgent.agentName || '') !== (match.agentName || match.name || '')) changes.push('Name Changed');
      if ((parsedAgent.description || '') !== (match.description || '')) changes.push('Description Changed');
      if (parsedAgent.category !== match.category) changes.push('Category Changed');
      if ((parsedAgent.prompt || '') !== (match.prompt || '')) changes.push('Prompt Updated');
      if ((parsedAgent.welcomeMessage || '') !== (match.welcomeMessage || '')) changes.push('Welcome Message Updated');
      const convertedLogoUrl = convertGoogleDriveUrl(parsedAgent.logoUrl);
      if (parsedAgent.logoUrl && convertedLogoUrl !== match.logo && convertedLogoUrl !== match.avatar?.url) {
        changes.push('Logo Updated');
      }
      if (parsedAgent.bannerUrl && parsedAgent.bannerUrl !== match.banner) changes.push('Banner Updated');
      if (parsedAgent.website && parsedAgent.website !== match.url) changes.push('Website URL Updated');
      if (parsedAgent.status !== match.status) changes.push('Status Updated');

      const hasChanges = changes.length > 0 || rowHash !== (match.lastModifiedHash || dbHash);

      if (hasChanges) {
        parsedAgent.dbId = match._id;
        parsedAgent.changes = changes.length > 0 ? changes : ['Details Updated'];
        updatedAgents.push(parsedAgent);
      } else {
        unchangedAgents.push(parsedAgent);
      }
      seenDbIds.add(match._id.toString());
    } else {
      newAgents.push(parsedAgent);
    }
    validRows.push(parsedAgent);
  }

  const deletedAgents = existingAgents.filter(db =>
    db.source === 'google_sheet' &&
    (db.sheetId === sheetId || db.spreadsheetUrl === sheetUrl.trim()) &&
    !seenDbIds.has(db._id.toString())
  );

  currentUploadState.status = 'synced';
  currentUploadState.syncedData = validRows;
  currentUploadState.comparison = { newAgents, updatedAgents, deletedAgents, unchangedAgents, newCount: newAgents.length, updatedCount: updatedAgents.length, deletedCount: deletedAgents.length, unchangedCount: unchangedAgents.length };
  currentUploadState.progress = { total: newAgents.length + updatedAgents.length + deletedAgents.length, current: 0, uploaded: 0, updated: 0, deleted: 0, skipped: unchangedAgents.length, failed: 0, currentAgentName: '', categoriesCreated: 0, timeStarted: null, timeTaken: null };

  return res.status(200).json({
    success: true,
    totalAgents: validRows.length + invalidRowsCount,
    validAgents: validRows.length,
    invalidRows: invalidRowsCount,
    categories: categoriesFound,
    comparison: {
      newCount: newAgents.length,
      updatedCount: updatedAgents.length,
      deletedCount: deletedAgents.length,
      unchangedCount: unchangedAgents.length,
      newAgents: newAgents.map(a => ({ agentName: a.agentName, category: a.category })),
      updatedAgents: updatedAgents.map(a => ({ agentName: a.agentName, category: a.category, changes: a.changes })),
      deletedAgents: deletedAgents.map(a => ({ agentName: a.agentName || a.name, category: a.category, dbId: a._id }))
    }
  });
});

router.post('/upload', async (req, res) => {
  if (currentUploadState.status !== 'synced' || !currentUploadState.comparison) {
    return res.status(400).json({ success: false, error: 'No synced spreadsheet data found. Run sync first.' });
  }

  const { deleteAction } = req.body;
  const adminUser = req.user;
  const comp = currentUploadState.comparison;

  currentUploadState.status = 'uploading';
  currentUploadState.progress.total = comp.newAgents.length + comp.updatedAgents.length + comp.deletedAgents.length;
  currentUploadState.progress.current = 0;
  currentUploadState.progress.uploaded = 0;
  currentUploadState.progress.updated = 0;
  currentUploadState.progress.deleted = 0;
  currentUploadState.progress.failed = 0;
  currentUploadState.progress.categoriesCreated = 0;
  currentUploadState.progress.timeStarted = Date.now();
  currentUploadState.error = null;

  res.status(200).json({ success: true, message: 'Upload started in background.' });

  (async () => {
    try {
      for (const item of comp.newAgents) {
        if (currentUploadState.status !== 'uploading') break;
        currentUploadState.progress.currentAgentName = `Scanning Google Sheet... ${item.agentName} (New)`;
        try {
          const baseSlug = item.agentName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
          const uniqueSuffix = Date.now().toString(36);
          const slug = `${baseSlug || 'agent'}-${uniqueSuffix}`;
          let pricingData = { type: 'free', plans: [] };
          if (item.planMonthly || item.planYearly) {
            pricingData = { type: 'subscription', plans: [item.planMonthly ? { name: 'Monthly', price: item.planMonthly, period: 'monthly' } : null, item.planYearly ? { name: 'Yearly', price: item.planYearly, period: 'yearly' } : null].filter(Boolean) };
          }
          const tagsArray = item.tags ? item.tags.split(',').map(t => t.trim()).filter(Boolean) : [];
          const convertedLogoUrl = convertGoogleDriveUrl(item.logoUrl);
          const agentPayload = {
            agentName: item.agentName,
            slug,
            description: item.description,
            category: item.category,
            subcategory: item.subCategory,
            avatar: { url: convertedLogoUrl || '/logo/Logo.png', storagePath: '', uploadedAt: null },
            logo: convertedLogoUrl,
            banner: item.bannerUrl,
            prompt: item.prompt,
            welcomeMessage: item.welcomeMessage,
            knowledgeBaseUrl: item.knowledgeBaseUrl,
            website: item.website,
            email: item.email,
            phone: item.phone,
            tags: tagsArray,
            industry: item.industry,
            version: item.version || '1.0.0',
            language: item.language || 'en',
            url: item.website || '',
            pricing: pricingData,
            status: item.status || 'Live',
            reviewStatus: 'Approved',
            owner: adminUser?._id || adminUser?.id,
            source: 'google_sheet',
            sheetId: item.sheetId,
            spreadsheetUrl: item.spreadsheetUrl,
            sheetRowId: item.sheetRowId,
            lastSyncedAt: new Date(),
            lastModifiedHash: item.lastModifiedHash
          };
          await Agent.create(agentPayload);
          currentUploadState.progress.uploaded++;
        } catch (itemErr) { currentUploadState.progress.failed++; }
        currentUploadState.progress.current++;
        await new Promise(r => setTimeout(r, 100));
      }
      for (const item of comp.updatedAgents) {
        if (currentUploadState.status !== 'uploading') break;
        currentUploadState.progress.currentAgentName = `Comparing Existing Agents... ${item.agentName} (Updating)`;
        try {
          let pricingData = { type: 'free', plans: [] };
          if (item.planMonthly || item.planYearly) {
            pricingData = { type: 'subscription', plans: [item.planMonthly ? { name: 'Monthly', price: item.planMonthly, period: 'monthly' } : null, item.planYearly ? { name: 'Yearly', price: item.planYearly, period: 'yearly' } : null].filter(Boolean) };
          }
          const tagsArray = item.tags ? item.tags.split(',').map(t => t.trim()).filter(Boolean) : [];
          const convertedLogoUrl = convertGoogleDriveUrl(item.logoUrl);
          await Agent.updateOne({ _id: item.dbId }, { $set: { agentName: item.agentName, description: item.description, category: item.category, subcategory: item.subCategory, logo: convertedLogoUrl, avatar: { url: convertedLogoUrl || '/logo/Logo.png', storagePath: '', uploadedAt: new Date() }, banner: item.bannerUrl, prompt: item.prompt, welcomeMessage: item.welcomeMessage, knowledgeBaseUrl: item.knowledgeBaseUrl, website: item.website, email: item.email, phone: item.phone, tags: tagsArray, industry: item.industry, version: item.version || '1.0.0', language: item.language || 'en', url: item.website || '', pricing: pricingData, status: item.status || 'Live', sheetId: item.sheetId, spreadsheetUrl: item.spreadsheetUrl, sheetRowId: item.sheetRowId, lastSyncedAt: new Date(), lastModifiedHash: item.lastModifiedHash } });
          currentUploadState.progress.updated++;
        } catch (itemErr) { currentUploadState.progress.failed++; }
        currentUploadState.progress.current++;
        await new Promise(r => setTimeout(r, 100));
      }
      for (const item of comp.deletedAgents) {
        if (currentUploadState.status !== 'uploading') break;
        const name = item.agentName || item.name || 'Unnamed';
        currentUploadState.progress.currentAgentName = `Processing Agent Cards... ${name} (Deleted Action)`;
        try {
          if (deleteAction === 'delete') { await Agent.findByIdAndDelete(item._id); currentUploadState.progress.deleted++; }
          else if (deleteAction === 'archive') { await Agent.updateOne({ _id: item._id }, { $set: { status: 'Archived', visibility: 'private' } }); currentUploadState.progress.deleted++; }
          else { currentUploadState.progress.skipped++; }
        } catch (itemErr) { currentUploadState.progress.failed++; }
        currentUploadState.progress.current++;
        await new Promise(r => setTimeout(r, 100));
      }
      currentUploadState.status = 'completed';
      currentUploadState.progress.timeTaken = Math.round((Date.now() - currentUploadState.progress.timeStarted) / 1000);
      currentUploadState.syncedData = null;
    } catch (bgErr) {
      currentUploadState.status = 'failed';
      currentUploadState.error = bgErr.message;
    }
  })();
});

router.get('/status', (req, res) => {
  const timeElapsed = currentUploadState.progress.timeStarted ? Math.round((Date.now() - currentUploadState.progress.timeStarted) / 1000) : 0;
  res.status(200).json({
    success: true,
    status: currentUploadState.status,
    progress: {
      total: currentUploadState.progress.total,
      current: currentUploadState.progress.current,
      uploaded: currentUploadState.progress.uploaded,
      updated: currentUploadState.progress.updated || 0,
      deleted: currentUploadState.progress.deleted || 0,
      skipped: currentUploadState.progress.skipped,
      failed: currentUploadState.progress.failed,
      currentAgentName: currentUploadState.progress.currentAgentName,
      categoriesCreated: currentUploadState.progress.categoriesCreated,
      timeTaken: currentUploadState.status === 'completed' ? currentUploadState.progress.timeTaken : timeElapsed
    },
    error: currentUploadState.error
  });
});

export default router;
