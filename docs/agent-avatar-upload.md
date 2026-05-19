# Agent Avatar Upload System

This backend stores optimized agent avatar images in Google Cloud Storage and stores only URL metadata in MongoDB. The bucket can remain private because API responses generate short-lived V4 signed URLs from the saved `storagePath`.

## Environment

```env
GCP_PROJECT_ID=ai-mall-484810
GCS_BUCKET_NAME=ai-mall_objects
GCS_PUBLIC_BASE_URL=https://storage.googleapis.com/ai-mall_objects

# Private bucket signed URL mode
GCS_SIGNED_URL_ENABLED=true
GCS_SIGNED_URL_TTL_SECONDS=3600

# Recommended local auth: your user ADC impersonates this service account.
# No service-account JSON key file is needed.
GCS_IMPERSONATE_SERVICE_ACCOUNT_EMAIL=aimall-avatar-signer@ai-mall-484810.iam.gserviceaccount.com
```

Do not use service account JSON keys for local development. Use ADC plus service account impersonation.

## GCS Setup

1. Create or use the bucket, for example `ai-mall_objects`.
2. Keep the bucket private. You do not need to grant `allUsers` access when signed URLs are enabled.
3. Enable required APIs:

```bash
gcloud services enable storage.googleapis.com iamcredentials.googleapis.com --project ai-mall-484810
```

4. Create a service account used by the backend for uploads and URL signing:

```bash
gcloud iam service-accounts create aimall-avatar-signer --project ai-mall-484810
```

5. Give that service account object access on the bucket:

```bash
gcloud storage buckets add-iam-policy-binding gs://ai-mall_objects \
  --member="serviceAccount:aimall-avatar-signer@ai-mall-484810.iam.gserviceaccount.com" \
  --role="roles/storage.objectUser"
```

6. Let your Google user impersonate that service account:

```bash
gcloud iam service-accounts add-iam-policy-binding \
  aimall-avatar-signer@ai-mall-484810.iam.gserviceaccount.com \
  --member="user:YOUR_GOOGLE_EMAIL" \
  --role="roles/iam.serviceAccountTokenCreator" \
  --project ai-mall-484810
```

7. Login locally with ADC:

```bash
gcloud auth application-default login
```

The backend uses your ADC as the source credential and `GCS_IMPERSONATE_SERVICE_ACCOUNT_EMAIL` as the target service account. Alternative: omit `GCS_IMPERSONATE_SERVICE_ACCOUNT_EMAIL` and create an impersonated ADC file directly:

```bash
gcloud auth application-default login \
  --impersonate-service-account=aimall-avatar-signer@ai-mall-484810.iam.gserviceaccount.com
```

For production on Cloud Run, attach a runtime service account with bucket permissions and keep `GCS_SIGNED_URL_ENABLED=true`.

## Endpoint

`POST /api/agents/create`

Headers:

```http
Authorization: Bearer <jwt>
Content-Type: multipart/form-data
```

Form fields:

```text
agentName: SalesGPT Pro
description: Automates outbound sales workflows.
category: Sales & Marketing
url: https://example.com
pricingModel: free
avatar: <file> jpg/jpeg/png/webp, max 2MB
```

Response:

```json
{
  "success": true,
  "agent": {
    "id": "agent_id",
    "name": "SalesGPT Pro",
    "avatar": {
      "url": "https://storage.googleapis.com/ai-mall_objects/agents/vendor/agent/avatar/file.webp",
      "storagePath": "agents/vendor/agent/avatar/file.webp",
      "uploadedAt": "2026-05-19T07:30:00.000Z",
      "signed": true,
      "signedUrlExpiresInSeconds": 3600
    }
  }
}
```

The saved MongoDB `avatar.url` is a canonical GCS object URL. The API response replaces it with a fresh signed URL when `GCS_SIGNED_URL_ENABLED=true`.

## Postman Test

1. Method: `POST`
2. URL: `http://localhost:8080/api/agents/create`
3. Authorization header: `Bearer <token>`
4. Body: `form-data`
5. Add text fields listed above.
6. Add file field named `avatar`.

## React Example

```jsx
import axios from 'axios';
import { apis } from './types';

async function createAgent({ token, values, avatarFile }) {
  const formData = new FormData();
  formData.append('agentName', values.agentName);
  formData.append('description', values.description);
  formData.append('category', values.category);
  formData.append('url', values.url || '');
  formData.append('pricingModel', values.pricingModel || 'free');

  if (avatarFile) {
    formData.append('avatar', avatarFile);
  }

  const response = await axios.post(`${apis.agents}/create`, formData, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  return response.data;
}
```

## Processing Rules

- Multer uses memory storage.
- Accepted types: `jpg`, `jpeg`, `png`, `webp`.
- Max size: `2MB`.
- Sharp auto-rotates, resizes to `256x256`, converts to WEBP, and compresses.
- GCS path:

```text
agents/{vendorId}/{agentId}/avatar/{uuid}.webp
```

## MongoDB Shape

```js
avatar: {
  url: String,
  storagePath: String,
  uploadedAt: Date
}
```
