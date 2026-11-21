import { Storage } from '@google-cloud/storage';
import { GoogleAuth, Impersonated } from 'google-auth-library';
import crypto from 'crypto';
import AppError from '../utils/AppError.js';

const storageScopes = [
  'https://www.googleapis.com/auth/cloud-platform',
  'https://www.googleapis.com/auth/devstorage.full_control',
  'https://www.googleapis.com/auth/iam'
];

const parseBoolean = (value, fallback = false) => {
  if (value === undefined || value === null || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(value).trim().toLowerCase());
};

const parsePositiveInteger = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const parseServiceAccountJson = () => {
  if (!process.env.GOOGLE_CLOUD_KEY_JSON) return null;

  try {
    return JSON.parse(process.env.GOOGLE_CLOUD_KEY_JSON);
  } catch (error) {
    throw new AppError('Invalid GOOGLE_CLOUD_KEY_JSON environment variable', 500, error.message);
  }
};

const serviceAccount = parseServiceAccountJson();
const projectId = process.env.GOOGLE_CLOUD_PROJECT_ID || process.env.GCP_PROJECT_ID;
const impersonatedServiceAccountEmail =
  process.env.GCS_IMPERSONATE_SERVICE_ACCOUNT_EMAIL ||
  process.env.GCS_SIGNING_SERVICE_ACCOUNT_EMAIL ||
  '';

let gcsAuthClient = null;
let gcsAuthUnavailable = false;

const createGcsAuthClient = async () => {
  if (gcsAuthUnavailable) {
    throw new AppError('Google Cloud credentials are not configured in this environment', 503);
  }

  try {
    const sourceAuth = new GoogleAuth({
      projectId,
      scopes: storageScopes,
      ...(serviceAccount ? { credentials: serviceAccount } : {})
    });
    const sourceClient = await sourceAuth.getClient();

    if (!impersonatedServiceAccountEmail) {
      return sourceClient;
    }

    const sourceCredentials = await sourceAuth.getCredentials().catch(() => ({}));
    if (sourceCredentials?.client_email === impersonatedServiceAccountEmail) {
      return sourceClient;
    }

    return new Impersonated({
      sourceClient,
      targetPrincipal: impersonatedServiceAccountEmail,
      targetScopes: storageScopes,
      lifetime: 3600
    });
  } catch (err) {
    gcsAuthUnavailable = true;
    throw err;
  }
};

const createStorageClient = async () => {
  gcsAuthClient = await createGcsAuthClient();

  if (!impersonatedServiceAccountEmail) {
    return new Storage({
      projectId,
      scopes: storageScopes,
      ...(serviceAccount ? { credentials: serviceAccount } : {})
    });
  }

  return new Storage({
    projectId,
    authClient: gcsAuthClient
  });
};

let storage = null;
const hasGcpRuntimeOrExplicitKey = Boolean(
  serviceAccount ||
  process.env.GOOGLE_APPLICATION_CREDENTIALS ||
  process.env.K_SERVICE ||
  process.env.GAE_SERVICE
);

if (hasGcpRuntimeOrExplicitKey) {
  try {
    storage = await createStorageClient();
  } catch (err) {
    console.warn(`⚠️ [GCS] Google Cloud credentials unavailable (${err.message}). GCS signed URLs disabled; falling back to direct/Cloudinary URLs.`);
  }
} else {
  gcsAuthUnavailable = true;
  console.warn('⚠️ [GCS] Running outside GCP without GOOGLE_CLOUD_KEY_JSON / GOOGLE_APPLICATION_CREDENTIALS. GCS signed URLs disabled; falling back to direct/Cloudinary URLs.');
}

export const gcsBucketName = process.env.GCS_BUCKET_NAME;
export const gcsPublicBaseUrl = process.env.GCS_PUBLIC_BASE_URL;
export const gcsSignedUrlsEnabled =
  Boolean(storage) &&
  parseBoolean(
    process.env.GCS_SIGNED_URL_ENABLED,
    Boolean(impersonatedServiceAccountEmail)
  );
export const gcsSignedUrlTtlSeconds = Math.min(
  parsePositiveInteger(process.env.GCS_SIGNED_URL_TTL_SECONDS, 3600),
  604800
);
export const gcsImpersonatedServiceAccountEmail = impersonatedServiceAccountEmail;

export const getGcsBucket = () => {
  if (!storage) {
    throw new AppError('Google Cloud Storage client is not initialized', 503);
  }
  if (!gcsBucketName) {
    throw new AppError('GCS_BUCKET_NAME is not configured', 500);
  }

  return storage.bucket(gcsBucketName);
};

export const getGcsAuthClient = async () => {
  if (!gcsAuthClient) {
    gcsAuthClient = await createGcsAuthClient();
  }

  return gcsAuthClient;
};

export const getGcsBearerToken = async () => {
  const authClient = await getGcsAuthClient();
  const tokenResponse = await authClient.getAccessToken();
  const token = typeof tokenResponse === 'string' ? tokenResponse : tokenResponse?.token;

  if (!token) {
    throw new AppError('Google Cloud auth token could not be created', 500);
  }

  return token;
};

const encodeRfc3986 = (value) =>
  encodeURIComponent(value).replace(/[!'()*]/g, (char) =>
    `%${char.charCodeAt(0).toString(16).toUpperCase()}`
  );

const encodeStoragePath = (storagePath) => storagePath.split('/').map(encodeRfc3986).join('/');

const sha256Hex = (value) => crypto.createHash('sha256').update(value).digest('hex');

const getSigningServiceAccountEmail = async () => {
  if (impersonatedServiceAccountEmail) return impersonatedServiceAccountEmail;

  const authClient = await getGcsAuthClient();
  const credentials = await authClient.getCredentials?.();
  const email = credentials?.client_email;

  if (!email) {
    throw new AppError('GCS signing service account email is not configured', 500);
  }

  return email;
};

const signBlobWithIam = async (serviceAccountEmail, payload) => {
  const response = await fetch(
    `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${encodeURIComponent(serviceAccountEmail)}:signBlob`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${await getGcsBearerToken()}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        payload: Buffer.from(payload).toString('base64')
      })
    }
  );

  if (!response.ok) {
    const details = await response.text().catch(() => '');
    throw new AppError(`GCS signed URL signing failed with ${response.status}`, 500, details);
  }

  const data = await response.json();
  if (!data.signedBlob) {
    throw new AppError('GCS signed URL signing did not return a signature', 500);
  }

  return Buffer.from(data.signedBlob, 'base64').toString('hex');
};

export const uploadBufferToGcs = async (storagePath, buffer, options = {}) => {
  if (!gcsBucketName) {
    throw new AppError('GCS_BUCKET_NAME is not configured', 500);
  }

  if (!storagePath || !buffer?.length) {
    throw new AppError('GCS upload requires a storage path and file buffer', 400);
  }

  const boundary = `aimall-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const metadata = {
    name: storagePath,
    contentType: options.contentType || 'application/octet-stream',
    cacheControl: options.cacheControl,
    metadata: options.metadata || undefined
  };

  const body = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\n` +
        'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
        `${JSON.stringify(metadata)}\r\n` +
        `--${boundary}\r\n` +
        `Content-Type: ${metadata.contentType}\r\n\r\n`
    ),
    buffer,
    Buffer.from(`\r\n--${boundary}--\r\n`)
  ]);

  const response = await fetch(
    `https://storage.googleapis.com/upload/storage/v1/b/${encodeURIComponent(gcsBucketName)}/o?uploadType=multipart`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${await getGcsBearerToken()}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
        'Content-Length': String(body.length)
      },
      body
    }
  );

  if (!response.ok) {
    const details = await response.text().catch(() => '');
    throw new AppError(`GCS upload failed with ${response.status}`, 500, details);
  }

  return response.json();
};

export const buildCanonicalGcsUrl = (storagePath) => {
  const encodedPath = storagePath.split('/').map(encodeURIComponent).join('/');
  const baseUrl = gcsPublicBaseUrl || `https://storage.googleapis.com/${gcsBucketName}`;
  return `${baseUrl.replace(/\/$/, '')}/${encodedPath}`;
};

export const getSignedGcsReadUrl = async (storagePath) => {
  if (!storagePath) {
    throw new AppError('GCS storage path is required for signed URL generation', 400);
  }

  if (!gcsBucketName) {
    throw new AppError('GCS_BUCKET_NAME is not configured', 500);
  }

  const signingEmail = await getSigningServiceAccountEmail();
  const now = new Date();
  const timestamp = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const date = timestamp.slice(0, 8);
  const credentialScope = `${date}/auto/storage/goog4_request`;
  const credential = `${signingEmail}/${credentialScope}`;
  const canonicalUri = `/${gcsBucketName}/${encodeStoragePath(storagePath)}`;
  const host = 'storage.googleapis.com';
  const query = {
    'X-Goog-Algorithm': 'GOOG4-RSA-SHA256',
    'X-Goog-Credential': credential,
    'X-Goog-Date': timestamp,
    'X-Goog-Expires': String(gcsSignedUrlTtlSeconds),
    'X-Goog-SignedHeaders': 'host',
    'response-content-type': 'image/webp'
  };
  const canonicalQueryString = Object.entries(query)
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
    .map(([key, value]) => `${encodeRfc3986(key)}=${encodeRfc3986(value)}`)
    .join('&');
  const canonicalRequest = [
    'GET',
    canonicalUri,
    canonicalQueryString,
    `host:${host}\n`,
    'host',
    'UNSIGNED-PAYLOAD'
  ].join('\n');
  const stringToSign = [
    'GOOG4-RSA-SHA256',
    timestamp,
    credentialScope,
    sha256Hex(canonicalRequest)
  ].join('\n');
  const signature = await signBlobWithIam(signingEmail, stringToSign);

  return `https://${host}${canonicalUri}?${canonicalQueryString}&X-Goog-Signature=${signature}`;
};

export default storage;
