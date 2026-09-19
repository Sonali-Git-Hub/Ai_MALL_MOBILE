import dotenv from 'dotenv';
dotenv.config();
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Agent from '../models/Agents.js';

async function addAiSchoolCard() {
  try {
    await connectDB();

    console.log('Searching for existing AI School record...');
    let agent = await Agent.findOne({ 
      $or: [
        { agentName: /ai\s*school/i },
        { slug: /ai-school/i }
      ]
    });

    const agentData = {
      agentName: 'AISchool™',
      slug: agent?.slug || ('aischool-' + Math.random().toString(36).substring(2, 7)),
      description: "AI School is UWO's smart AI-powered learning and academic platform designed for students, educators, personalized study, and tutoring.",
      category: 'Business',
      subcategory: 'Education',
      platform: 'AI-MALL',
      avatar: {
        url: '/logo/ai-school.png',
        storagePath: '',
        uploadedAt: new Date()
      },
      url: 'https://aischool.aisa24.com',
      pricing: {
        type: 'free',
        plans: []
      },
      status: 'Live',
      reviewStatus: 'Approved',
      visibility: 'public',
      isDeleted: false,
      createdAt: new Date(), // Put it at the top of recent additions
      updatedAt: new Date()
    };

    if (agent) {
      console.log(`Found existing agent: "${agent.agentName}" (ID: ${agent._id}). Updating to AISchool™...`);
      Object.assign(agent, agentData);
      await agent.save();
      await Agent.collection.updateOne(
        { _id: agent._id },
        { $set: { createdAt: new Date() } }
      );
      const updated = await Agent.findById(agent._id);
      console.log('✅ Successfully updated agent to AISchool™:');
      console.log(JSON.stringify(updated, null, 2));
    } else {
      console.log('No existing agent found. Creating new AISchool™ agent...');
      agent = new Agent(agentData);
      await agent.save();
      console.log('✅ Successfully created new AISchool™ agent:');
      console.log(JSON.stringify(agent, null, 2));
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error adding AISchool™ card:', error);
    process.exit(1);
  }
}

addAiSchoolCard();
