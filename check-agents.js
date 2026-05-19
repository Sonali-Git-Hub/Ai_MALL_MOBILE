import mongoose from 'mongoose';
import dns from 'dns';

dns.setServers(['8.8.8.8']);

const uri = "mongodb+srv://admin_db_user:Mh0fXpXHaWH7lGT9@ai-mall.d7i1tvj.mongodb.net/?appName=AI-MALL";

async function check() {
  await mongoose.connect(uri);
  const db = mongoose.connection.collection('agents');
  
  const valid = await db.find({ 
    isDeleted: { $ne: true }, 
    status: { $in: ['Live', 'active'] }, 
    reviewStatus: 'Approved' 
  }).toArray();
  
  console.log('Valid agents:', valid.length);
  
  const all = await db.find({}).toArray();
  console.log('Total agents in DB:', all.length);
  
  if (all.length > 0) {
    console.log('First agent sample:');
    console.log(`- name: ${all[0].agentName}`);
    console.log(`- status: ${all[0].status}`);
    console.log(`- reviewStatus: ${all[0].reviewStatus}`);
    console.log(`- isDeleted: ${all[0].isDeleted}`);
  }
  
  process.exit();
}

check();
