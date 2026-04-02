
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '.env') });

const findAgentsEverywhere = async () => {
    try {
        const uri = process.env.MONGODB_ATLAS_URI;
        if (!uri) throw new Error("URI missing");
        
        // Connect to default
        const client = await mongoose.connect(uri);
        const admin = new mongoose.mongo.Admin(client.connection.db);
        const dbs = await admin.listDatabases();
        
        console.log("Found Databases:", dbs.databases.map(d => d.name));

        for (const dbInfo of dbs.databases) {
            const dbName = dbInfo.name;
            if (['admin', 'local', 'config'].includes(dbName)) continue;
            
            console.log(`Checking DB: ${dbName}...`);
            const db = client.connection.useDb(dbName);
            const collections = await db.db.listCollections().toArray();
            const hasAgents = collections.some(c => c.name === 'agents');
            
            if (hasAgents) {
                const count = await db.collection('agents').countDocuments({});
                console.log(`[MATCH] DB "${dbName}" has ${count} agents!`);
            }
        }
        process.exit(0);
    } catch (error) {
        console.error("Error:", error.message);
        process.exit(1);
    }
};

findAgentsEverywhere();
