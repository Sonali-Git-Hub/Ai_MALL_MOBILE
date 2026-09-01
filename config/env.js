import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Explicitly load .env from AIMALL-BACKEND root or parent directory
const localEnvPath = path.join(__dirname, '../.env');
const parentEnvPath = path.join(__dirname, '../../.env');

if (fs.existsSync(localEnvPath)) {
  dotenv.config({ path: localEnvPath });
} else if (fs.existsSync(parentEnvPath)) {
  dotenv.config({ path: parentEnvPath });
} else {
  dotenv.config();
}

if (process.env.NODE_ENV !== 'production') {
  console.log("DEBUG ENV: MONGODB_ATLAS_URI configured:", Boolean(process.env.MONGODB_ATLAS_URI));
}

export const PORT = process.env.PORT || 8080;
export const MONGO_URI = process.env.MONGODB_ATLAS_URI;
export const JWT_SECRET = process.env.JWT_SECRET;
export const NODE_ENV = process.env.NODE_ENV || 'development';
export const APP_NAME = process.env.APP_NAME || 'AI-MALL';
export const TOKEN_EX = process.env.TOKEN_EX ? process.env.TOKEN_EX.trim() : '7d';
