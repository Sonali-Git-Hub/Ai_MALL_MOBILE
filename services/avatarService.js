import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';
import {
  buildCanonicalGcsUrl,
  gcsSignedUrlsEnabled,
  gcsSignedUrlTtlSeconds,
  getSignedGcsReadUrl,
  uploadBufferToGcs
} from '../config/gcs.js';
import { uploadToCloudinary } from './cloudinary.service.js';
import AppError from '../utils/AppError.js';

export const DEFAULT_AGENT_AVATAR_URL = '/logo/Logo.png';
const LEGACY_DEFAULT_AGENT_AVATAR_URL = '/AGENTS_IMG/default.png';
const signedUrlCache = new Map();
const SIGNED_URL_REFRESH_BUFFER_MS = 60 * 1000;
const SIGNED_URL_CACHE_MAX_ITEMS = 1000;

const sanitizePathPart = (value) => {
  const safe = String(value || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_');

  return safe || 'unknown';
};

const isDataUrl = (value) => typeof value === 'string' && /^data:/i.test(value.trim());

const convertGoogleDriveUrl = (url) => {
  if (typeof url !== 'string') return url;
  const driveRegex = /(?:drive\.google\.com\/(?:file\/d\/|open\?id=)|docs\.google\.com\/(?:file\/d\/|open\?id=))([a-zA-Z0-9_-]+)/;
  const match = url.match(driveRegex);
  if (match && match[1]) {
    return `https://lh3.googleusercontent.com/d/${match[1]}`;
  }
  return url;
};

const normalizeAvatarUrl = (value) => {
  if (!value || isDataUrl(value)) return DEFAULT_AGENT_AVATAR_URL;
  const converted = convertGoogleDriveUrl(value);
  return converted === LEGACY_DEFAULT_AGENT_AVATAR_URL ? DEFAULT_AGENT_AVATAR_URL : converted;
};

const getCachedSignedUrl = async (storagePath) => {
  const now = Date.now();
  const cached = signedUrlCache.get(storagePath);

  if (cached && cached.expiresAt > now + SIGNED_URL_REFRESH_BUFFER_MS) {
    return cached.url;
  }

  const url = await getSignedGcsReadUrl(storagePath);
  signedUrlCache.set(storagePath, {
    url,
    expiresAt: now + gcsSignedUrlTtlSeconds * 1000
  });

  if (signedUrlCache.size > SIGNED_URL_CACHE_MAX_ITEMS) {
    const oldestKey = signedUrlCache.keys().next().value;
    signedUrlCache.delete(oldestKey);
  }

  return url;
};

export const normalizeStoredAvatar = (avatar) => {
  if (!avatar) {
    return {
      url: DEFAULT_AGENT_AVATAR_URL,
      storagePath: '',
      uploadedAt: null
    };
  }

  if (typeof avatar === 'object') {
    return {
      url: normalizeAvatarUrl(avatar.url),
      storagePath: avatar.storagePath || '',
      uploadedAt: avatar.uploadedAt || null
    };
  }

  return {
    url: normalizeAvatarUrl(avatar),
    storagePath: '',
    uploadedAt: null
  };
};

export const getAvatarUrlForResponse = async (avatar) => {
  const responseAvatar = await getAvatarForResponse(avatar);
  return responseAvatar.url;
};

export const getAvatarForResponse = async (avatar) => {
  const storedAvatar = normalizeStoredAvatar(avatar);
  let signed = false;
  let url = storedAvatar.url || DEFAULT_AGENT_AVATAR_URL;

  if (storedAvatar.storagePath && gcsSignedUrlsEnabled) {
    try {
      url = await getCachedSignedUrl(storedAvatar.storagePath);
      signed = true;
    } catch (error) {
      console.error(
        `[GCS SIGNED URL] Failed to sign ${storedAvatar.storagePath}: ${error.message}`
      );
    }
  }

  return {
    ...storedAvatar,
    url,
    signed,
    signedUrlExpiresInSeconds: signed ? gcsSignedUrlTtlSeconds : null
  };
};

export const optimizeAvatar = async (file) => {
  if (!file?.buffer) {
    throw new AppError('Avatar file is missing', 400);
  }

  return sharp(file.buffer, { failOn: 'warning' })
    .rotate()
    .resize(256, 256, {
      fit: 'cover',
      position: 'center',
      withoutEnlargement: false
    })
    .webp({
      quality: 82,
      effort: 6,
      smartSubsample: true
    })
    .toBuffer();
};

export const uploadAgentAvatar = async ({ file, vendorId, agentId }) => {
  const optimizedBuffer = await optimizeAvatar(file);
  const filename = `${uuidv4()}.webp`;
  const storagePath = [
    'agents',
    sanitizePathPart(vendorId),
    sanitizePathPart(agentId),
    'avatar',
    filename
  ].join('/');

  try {
    await uploadBufferToGcs(storagePath, optimizedBuffer, {
      contentType: 'image/webp',
      cacheControl: 'public, max-age=31536000, immutable',
      metadata: {
        originalName: file.originalname || '',
        optimizedBy: 'sharp',
        width: '256',
        height: '256'
      }
    });

    return {
      url: buildCanonicalGcsUrl(storagePath),
      storagePath,
      uploadedAt: new Date()
    };
  } catch (gcsErr) {
    console.warn(`⚠️ [AvatarService] GCS upload unavailable (${gcsErr.message}), falling back to Cloudinary...`);
    const cloudResult = await uploadToCloudinary(optimizedBuffer, {
      folder: `aimall_agents/${sanitizePathPart(vendorId)}/${sanitizePathPart(agentId)}`,
      resource_type: 'image',
      format: 'webp'
    });
    return {
      url: cloudResult.secure_url,
      storagePath: '',
      uploadedAt: new Date()
    };
  }
};
