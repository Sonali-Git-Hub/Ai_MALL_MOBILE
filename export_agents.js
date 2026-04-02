
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const exportAllAgents = async () => {
    try {
        const uri = process.env.MONGODB_ATLAS_URI;
        if (!uri) throw new Error("MONGODB_ATLAS_URI is missing in .env");

        console.log("Connecting to MongoDB Atlas (Persistent Mode)...");
        await mongoose.connect(uri, {
            serverSelectionTimeoutMS: 60000,
            socketTimeoutMS: 120000
        });

        const db = mongoose.connection.useDb('test');
        console.log("Connected to 'test' database. Fetching agents in batches...");
        
        let allAgents = [];
        const batchSize = 10;
        let skip = 0;
        let moreData = true;

        while (moreData) {
            console.log(`Fetching batch: skip ${skip}, limit ${batchSize}...`);
            const batch = await db.collection('agents').find({}).skip(skip).limit(batchSize).toArray();
            
            if (batch.length === 0) {
              moreData = false;
            } else {
              allAgents = allAgents.concat(batch);
              skip += batchSize;
              console.log(`Accumulated ${allAgents.length} agents...`);
            }
        }

        console.log(`✅ COMPLETE! Successfully fetched ${allAgents.length} agents!`);

        const filePath = path.join(__dirname, 'data', 'marketplace_agents.json');
        if (!fs.existsSync(path.join(__dirname, 'data'))) {
            fs.mkdirSync(path.join(__dirname, 'data'));
        }

        fs.writeFileSync(filePath, JSON.stringify(allAgents, null, 2));
        console.log(`✅ Data saved to: ${filePath}`);
        
        process.exit(0);
    } catch (error) {
        console.error("❌ EXPORT FAILED:", error.message);
        process.exit(1);
    }
};

exportAllAgents();
