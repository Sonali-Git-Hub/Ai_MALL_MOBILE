import mongoose from 'mongoose';

const uri1 = "mongodb+srv://admin_db_user:Mh0fXpXHaWH7lGT9@ai-mall.d7i1tvj.mongodb.net/?appName=AI-MALL";
const uri2 = "mongodb://admin_db_user:Mh0fXpXHaWH7lGT9@ac-5vgi1tl-shard-00-00.d7i1tvj.mongodb.net:27017,ac-5vgi1tl-shard-00-01.d7i1tvj.mongodb.net:27017,ac-5vgi1tl-shard-00-02.d7i1tvj.mongodb.net:27017/?ssl=true&replicaSet=atlas-5vgi1tl-shard-0&authSource=admin&retryWrites=true&w=majority&appName=AI-MALL";

async function testConnection(uri, label) {
  try {
    console.log(`Testing ${label}...`);
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    console.log(`✅ ${label} successful!`);
    await mongoose.disconnect();
  } catch (err) {
    console.error(`❌ ${label} failed: ${err.message}`);
  }
}

async function run() {
  await testConnection(uri1, 'SRV String');
  await testConnection(uri2, 'Standard String');
  
  // Test family: 4
  try {
    console.log(`Testing SRV with family: 4...`);
    await mongoose.connect(uri1, { serverSelectionTimeoutMS: 5000, family: 4 });
    console.log(`✅ SRV with family 4 successful!`);
    await mongoose.disconnect();
  } catch (err) {
    console.error(`❌ SRV with family 4 failed: ${err.message}`);
  }
}

run();
