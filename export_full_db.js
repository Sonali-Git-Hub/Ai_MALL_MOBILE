import mongoose from 'mongoose';
import fs from 'fs';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

const uri = process.env.MONGODB_ATLAS_URI;

if (!uri) {
  console.error('❌ MONGODB_ATLAS_URI not found in .env');
  process.exit(1);
}

async function exportFullDB() {
  try {
    console.log('⏳ Connecting to MongoDB...');
    await mongoose.connect(uri);
    console.log('✅ Connected.');

    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();
    const fullData = {};

    console.log(`🔍 Found ${collections.length} collections.`);

    for (const collectionInfo of collections) {
      const collectionName = collectionInfo.name;
      console.log(`📤 Exporting collection: ${collectionName}...`);
      
      const data = await db.collection(collectionName).find({}).toArray();
      fullData[collectionName] = data;
      console.log(`✅ Done: ${data.length} documents.`);
    }

    const outputPath = path.join(process.cwd(), 'full_database_export.json');
    fs.writeFileSync(outputPath, JSON.stringify(fullData, null, 2));

    console.log(`\n🎉 SUCCESS: All data exported to: ${outputPath}`);
    process.exit(0);
  } catch (err) {
    console.error('❌ EXPORT FAILED:', err);
    process.exit(1);
  }
}

exportFullDB();
