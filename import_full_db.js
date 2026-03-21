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

if (!fs.existsSync(exportDir)) {
  console.error('❌ db_exports folder not found. Please export first.');
  process.exit(1);
}

async function importFullDB() {
  try {
    console.log('⏳ Connecting to NEW MongoDB Atlas...');
    await mongoose.connect(uri);
    console.log('✅ Connected.');

    const db = mongoose.connection.db;
    const files = fs.readdirSync(exportDir).filter(f => f.endsWith('.json'));

    console.log(`🔍 Found ${files.length} collection files to import.`);

    for (const file of files) {
      const collectionName = file.replace('.json', '');
      const data = JSON.parse(fs.readFileSync(path.join(exportDir, file), 'utf8'));

      if (!Array.isArray(data) || data.length === 0) {
        console.log(`⏩ Skipping empty collection: ${collectionName}`);
        continue;
      }

      console.log(`📥 Importing ${data.length} records into: ${collectionName}...`);

      // Optionally drop existing collection (commented out for safety unless requested)
      // await db.collection(collectionName).drop().catch(e => console.log('Notice: New collection created'));

      try {
        const result = await db.collection(collectionName).insertMany(data, { ordered: false });
        console.log(`✅ Success: ${result.insertedCount} inserted.`);
      } catch (insertErr) {
        if (insertErr.code === 11000) {
          console.warn(`⚠️ Partial Success: Duplicate keys skipped (${insertErr.writeErrors?.length || 'Some'} errors).`);
        } else {
          console.error(`❌ FAILED IMPORT for ${collectionName}:`, insertErr.message);
        }
      }
    }

    console.log('\n🎉 ALL DONE: Migration complete.');
    process.exit(0);
  } catch (err) {
    console.error('❌ MIGRATION FAILED:', err);
    process.exit(1);
  }
}

importFullDB();
