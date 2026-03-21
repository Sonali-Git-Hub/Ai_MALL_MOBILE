import mongoose from 'mongoose';
import fs from 'fs';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

const uri = process.env.MONGODB_ATLAS_URI;
const exportDir = path.join(process.cwd(), 'db_exports');

if (!uri) {
  console.error('❌ MONGODB_ATLAS_URI not found in .env');
  process.exit(1);
}

// Ensure export directory exists
if (!fs.existsSync(exportDir)) {
  fs.mkdirSync(exportDir);
}

async function exportSplitDB() {
  try {
    console.log('⏳ Connecting to MongoDB...');
    await mongoose.connect(uri);
    console.log('✅ Connected.');

    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();

    console.log(`🔍 Exporting ${collections.length} collections into separate files...`);

    for (const collectionInfo of collections) {
      const collectionName = collectionInfo.name;
      console.log(`📤 Dumping: ${collectionName}.json...`);
      
      const data = await db.collection(collectionName).find({}).toArray();
      const outputPath = path.join(exportDir, `${collectionName}.json`);
      
      fs.writeFileSync(outputPath, JSON.stringify(data, null, 2));
      console.log(`✅ Saved ${data.length} records.`);
    }

    console.log(`\n🎉 SUCCESS: All files saved to: ${exportDir}`);
    process.exit(0);
  } catch (err) {
    console.error('❌ EXPORT FAILED:', err);
    process.exit(1);
  }
}

exportSplitDB();
