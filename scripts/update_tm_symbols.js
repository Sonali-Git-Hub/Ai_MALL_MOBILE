import dotenv from 'dotenv';
dotenv.config();
import connectDB from '../config/db.js';
import Agent from '../models/Agents.js';

async function updateTm() {
  await connectDB();
  
  await Agent.updateMany({ agentName: 'UWO Connect' }, { $set: { agentName: 'UWO Connect™' } });
  await Agent.updateMany({ agentName: 'AI Ads' }, { $set: { agentName: 'AI Ads™' } });
  await Agent.updateMany({ agentName: 'AIBIZ' }, { $set: { agentName: 'AIBIZ™' } });

  const updated = await Agent.find({ agentName: /™/ }, 'agentName category status');
  console.log('All TM agents now in MongoDB:');
  updated.forEach(u => console.log('- ' + u.agentName));
  process.exit(0);
}

updateTm();
