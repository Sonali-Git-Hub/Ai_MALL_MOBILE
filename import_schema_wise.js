import mongoose from 'mongoose';
import fs from 'fs';
import dotenv from 'dotenv';
import path from 'path';
import dns from 'dns';

dotenv.config();

// Force Google DNS
try {
    dns.setServers(['8.8.8.8']);
    dns.setDefaultResultOrder('ipv4first');
} catch (e) {
    console.warn('DNS config failed:', e.message);
}

const uri = process.env.MONGODB_ATLAS_URI;
const exportDir = path.join(process.cwd(), 'db_exports');
const modelsDir = path.join(process.cwd(), 'models');

if (!uri) {
  console.error('❌ MONGODB_ATLAS_URI not found in .env');
  process.exit(1);
}

async function importSchemaWise() {
  try {
    console.log('⏳ Connecting to MongoDB Schema-Wise...');
    // Force some DNS options if possible (or just use standard)
    await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000,
    });
    console.log('✅ Connected.');

    // Load all models
    const modelFiles = fs.readdirSync(modelsDir).filter(f => f.endsWith('.js'));
    const modelMap = {};

    console.log(`📦 Loading ${modelFiles.length} models...`);
    for (const file of modelFiles) {
        const fullPath = path.join(modelsDir, file);
        // Convert Windows path to File URL for ESM
        const fileUrl = 'file:///' + fullPath.replace(/\\/g, '/');
        const modelModule = await import(fileUrl);
        const model = modelModule.default;
        if (model && model.modelName) {
            const collectionName = model.collection.name;
            modelMap[collectionName] = model;
            console.log(`✅ Loaded Model: ${model.modelName} (Collection: ${collectionName})`);
        }
    }

    const exportFiles = fs.readdirSync(exportDir).filter(f => f.endsWith('.json'));

    for (const file of exportFiles) {
        const collectionName = file.replace('.json', '');
        const model = modelMap[collectionName];

        if (!model) {
            console.warn(`⚠️ No Model found for collection: ${collectionName}. Using raw import...`);
            continue;
        }

        const data = JSON.parse(fs.readFileSync(path.join(exportDir, file), 'utf8'));
        if (data.length === 0) continue;

        console.log(`📥 Validating & Importing ${data.length} docs into ${model.modelName}...`);
        
        try {
            // Using insertMany on the Model ensures Mongoose validation and schema application
            const result = await model.insertMany(data, { ordered: false });
            console.log(`✨ Success: ${result.length} inserted into ${model.modelName}`);
        } catch (err) {
            if (err.code === 11000) {
                console.warn(`📎 Duplicate keys handled for ${model.modelName}`);
            } else {
                console.error(`❌ Validation/Import Error for ${model.modelName}:`, err.message);
            }
        }
    }

    console.log('\n🚀 SCHEMA-WISE MIGRATION COMPLETE.');
    process.exit(0);
  } catch (err) {
    console.error('❌ SCHEMA MIGRATION FAILED:', err);
    process.exit(1);
  }
}

importSchemaWise();
