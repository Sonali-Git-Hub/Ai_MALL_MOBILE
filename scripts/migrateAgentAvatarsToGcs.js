import dns from 'dns';
import mongoose from 'mongoose';
import { MONGO_URI } from '../config/env.js';
import Agent from '../models/Agents.js';

dns.setServers(['8.8.8.8', '8.8.4.4']);
mongoose.set('bufferCommands', false);

const IMAGE_DATA_URL_REGEX = /^data:(image\/(?:jpe?g|png|webp|svg\+xml));base64,([\s\S]+)$/i;
const IMAGE_DATA_URL_PREFIX_REGEX = /^data:image\/(?:jpe?g|png|webp|svg\+xml);base64,/i;
const BASE64_CHARS_REGEX = /^[A-Za-z0-9+/=\r\n]+$/;
const MIN_RAW_BASE64_LENGTH = 500;

const args = new Set(process.argv.slice(2));
const applyChanges = args.has('--apply');
const includeRawBase64 = args.has('--include-raw-base64');
const limitArg = process.argv.find((arg) => arg.startsWith('--limit='));
const limit = limitArg ? Number.parseInt(limitArg.split('=')[1], 10) : 0;

const getAvatarSource = (agent) => {
  if (typeof agent.avatar === 'string') return agent.avatar;
  if (agent.avatar && typeof agent.avatar.url === 'string') return agent.avatar.url;
  return '';
};

const parseAvatarBase64 = (value) => {
  const source = String(value || '').trim();
  const dataUrlMatch = source.match(IMAGE_DATA_URL_REGEX);

  if (dataUrlMatch) {
    return {
      mimeType: dataUrlMatch[1].toLowerCase(),
      base64: dataUrlMatch[2].replace(/\s/g, '')
    };
  }

  const compactSource = source.replace(/\s/g, '');
  if (
    compactSource.length >= MIN_RAW_BASE64_LENGTH &&
    compactSource.length % 4 === 0 &&
    BASE64_CHARS_REGEX.test(compactSource)
  ) {
    return {
      mimeType: 'image/unknown',
      base64: compactSource
    };
  }

  return null;
};

const getExtension = (mimeType) => {
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/webp') return 'webp';
  if (mimeType === 'image/svg+xml') return 'svg';
  return 'jpg';
};

const buildQuery = () => {
  if (includeRawBase64) {
    return {
      $expr: {
        $or: [
          {
            $gt: [
              {
                $strLenCP: {
                  $cond: [{ $eq: [{ $type: '$avatar' }, 'string'] }, '$avatar', '']
                }
              },
              MIN_RAW_BASE64_LENGTH
            ]
          },
          {
            $gt: [
              {
                $strLenCP: {
                  $cond: [{ $eq: [{ $type: '$avatar.url' }, 'string'] }, '$avatar.url', '']
                }
              },
              MIN_RAW_BASE64_LENGTH
            ]
          }
        ]
      }
    };
  }

  return {
    $or: [
      { avatar: IMAGE_DATA_URL_PREFIX_REGEX },
      { 'avatar.url': IMAGE_DATA_URL_PREFIX_REGEX }
    ]
  };
};

const connectForMigration = async () => {
  if (!MONGO_URI) {
    throw new Error('MONGODB_ATLAS_URI is not configured');
  }

  const sanitizedUri = MONGO_URI.replace(/:([^@]+)@/, ':****@');
  console.log(`[avatar-migration] Connecting to MongoDB: ${sanitizedUri}`);

  await mongoose.connect(MONGO_URI, {
    serverSelectionTimeoutMS: 20000,
    socketTimeoutMS: 120000,
    connectTimeoutMS: 20000,
    family: 4,
    retryWrites: true,
    w: 'majority'
  });
};

const run = async () => {
  console.log(
    applyChanges
      ? '[avatar-migration] APPLY mode: uploading base64 avatars to GCS and updating MongoDB.'
      : '[avatar-migration] DRY RUN mode: no database writes. Add --apply to migrate.'
  );
  if (includeRawBase64) {
    console.log('[avatar-migration] Including raw base64 strings without data:image prefix. This can be slower.');
  }

  await connectForMigration();

  const uploadAgentAvatar = applyChanges
    ? (await import('../services/avatarService.js')).uploadAgentAvatar
    : null;

  const cursor = Agent.collection.find(buildQuery(), {
    projection: {
      agentName: 1,
      avatar: 1,
      owner: 1,
      vendor: 1
    },
    batchSize: 5,
    ...(limit ? { limit } : {})
  });

  let scanned = 0;
  let found = 0;
  let migrated = 0;
  let skipped = 0;
  let failed = 0;

  for await (const agent of cursor) {
    scanned += 1;
    const parsed = parseAvatarBase64(getAvatarSource(agent));
    if (!parsed) {
      skipped += 1;
      continue;
    }

    found += 1;
    const label = `${agent.agentName || 'Untitled Agent'} (${agent._id})`;
    console.log(`[avatar-migration] Found base64 avatar: ${label}`);

    if (!applyChanges) continue;

    try {
      const buffer = Buffer.from(parsed.base64, 'base64');
      const avatar = await uploadAgentAvatar({
        file: {
          buffer,
          originalname: `${agent._id}.${getExtension(parsed.mimeType)}`
        },
        vendorId: agent.vendor?.vendorId || agent.owner?.toString?.() || 'unknown_vendor',
        agentId: agent._id.toString()
      });

      await Agent.collection.updateOne(
        { _id: agent._id },
        {
          $set: { avatar },
          $currentDate: { updatedAt: true }
        }
      );

      migrated += 1;
      console.log(`[avatar-migration] Migrated: ${label} -> ${avatar.storagePath}`);
    } catch (error) {
      failed += 1;
      console.error(`[avatar-migration] Failed: ${label}: ${error.message}`);
    }
  }

  console.log('[avatar-migration] Complete');
  console.log(
    JSON.stringify(
      {
        scanned: limit ? Math.min(scanned, limit) : scanned,
        base64AvatarsFound: found,
        migrated,
        skipped,
        failed,
        mode: applyChanges ? 'apply' : 'dry-run'
      },
      null,
      2
    )
  );

  await mongoose.disconnect();

  if (failed > 0) process.exitCode = 1;
};

run().catch(async (error) => {
  console.error(`[avatar-migration] Fatal: ${error.message}`);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
