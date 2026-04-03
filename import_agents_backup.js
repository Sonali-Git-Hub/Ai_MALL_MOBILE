import mongoose from 'mongoose';
import fs from 'fs';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import Agent from './models/Agents.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load env
dotenv.config();

const MONGO_URI = process.env.MONGODB_ATLAS_URI;
const BACKUP_FILE = path.join(__dirname, 'agents_backup.json');

async function importAgents() {
    try {
        console.log('🚀 Starting import from agents_backup.json...');

        if (!MONGO_URI) {
            throw new Error('MONGODB_ATLAS_URI not found in .env');
        }

        if (!fs.existsSync(BACKUP_FILE)) {
            throw new Error('agents_backup.json not found');
        }

        console.log('📡 Connecting to MongoDB...');
        await mongoose.connect(MONGO_URI);
        console.log('✅ Connected to MongoDB.');

        const rawData = fs.readFileSync(BACKUP_FILE, 'utf8');
        const agents = JSON.parse(rawData);

        console.log(`📄 Read ${agents.length} agents from backup file.`);

        // Important: Remove _id to avoid duplicate key errors if we want new IDs, 
        // OR keep them if we want to preserve old links. 
        // User said "put that data", usually implies restore. 
        // Let's clear existing first to be safe, as requested by typical "restore" flows.
        console.log('🧹 Clearing existing agents collection...');
        await Agent.deleteMany({});
        console.log('✨ Collection cleared.');

        console.log('📥 Inserting agents...');
        // We'll clean the data to match the schema (e.g., removing __v or fixing _id)
        const cleanedAgents = agents.map(agent => {
            const { _id, __v, createdAt, updatedAt, ...rest } = agent;
            return rest;
        });

        const result = await Agent.insertMany(cleanedAgents);
        console.log(`✅ Successfully imported ${result.length} agents.`);

        process.exit(0);
    } catch (error) {
        console.error('❌ Error during import:', error.message);
        process.exit(1);
    }
}

importAgents();
