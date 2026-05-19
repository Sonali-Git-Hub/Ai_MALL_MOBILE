import mongoose from 'mongoose';
import dns from 'dns';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dns.setServers(['8.8.8.8', '8.8.4.4']);

const uri = "mongodb+srv://admin_db_user:Mh0fXpXHaWH7lGT9@ai-mall.d7i1tvj.mongodb.net/?appName=AI-MALL";

async function exportAgents() {
  console.log('Connecting to MongoDB...');
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000, family: 4 });
  console.log('Connected!');
  
  const all = await mongoose.connection.collection('agents').find({}).toArray();
  console.log(`Total agents: ${all.length}`);
  
  const outputPath = path.join(__dirname, 'agents_backup.json');
  fs.writeFileSync(outputPath, JSON.stringify(all, null, 2), 'utf8');
  console.log(`✅ Exported ${all.length} agents to agents_backup.json`);
  
  await mongoose.disconnect();
  process.exit(0);
}

exportAgents().catch(err => {
  console.error('Failed:', err.message);
  process.exit(1);
});
