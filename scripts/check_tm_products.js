import dotenv from 'dotenv';
dotenv.config();
import connectDB from '../config/db.js';
import Agent from '../models/Agents.js';

async function check() {
  await connectDB();
  const list = await Agent.find({
    $or: [
      { agentName: /™/ },
      { agentName: /uwo connect/i },
      { agentName: /ai ads/i },
      { agentName: /aibiz/i },
      { agentName: /aisa/i },
      { agentName: /school/i },
      { agentName: /legal/i }
    ]
  });
  console.log('Matching agents:');
  list.forEach(a => console.log(`- ${a.agentName} (cat: ${a.category}, status: ${a.status}, reviewStatus: ${a.reviewStatus})`));
  process.exit(0);
}

check();
