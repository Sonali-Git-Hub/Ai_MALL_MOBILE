import dotenv from 'dotenv';
dotenv.config();
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Agent from '../models/Agents.js';

async function updateAiSchoolToAiEducation() {
  try {
    await connectDB();

    console.log('Searching for existing AISchool record...');
    let agent = await Agent.findOne({ 
      $or: [
        { agentName: /ai\s*school/i },
        { slug: /ai.?school/i },
        { agentName: /aischool/i }
      ]
    });

    if (!agent) {
      console.log('No AISchool agent found in the database.');
      process.exit(1);
    }

    console.log(`Found: "${agent.agentName}" (ID: ${agent._id})`);
    console.log('Updating to AIEducation...');

    const updateData = {
      agentName: 'AIEducation\u2122',
      slug: 'aieducation',
      description: "AIEducation is UWO's smart AI-powered learning and academic platform designed for students, educators, personalized study, and tutoring.",
      'avatar.url': '/logo/ai-education.png',
      url: 'https://education.uwo24.com',
      updatedAt: new Date()
    };

    await Agent.collection.updateOne(
      { _id: agent._id },
      { $set: updateData }
    );

    const updated = await Agent.findById(agent._id);
    console.log('Successfully updated agent:');
    console.log(`   Name:   ${updated.agentName}`);
    console.log(`   URL:    ${updated.url}`);
    console.log(`   Avatar: ${updated.avatar?.url}`);
    console.log(`   Slug:   ${updated.slug}`);

    process.exit(0);
  } catch (error) {
    console.error('Error updating AISchool to AIEducation:', error);
    process.exit(1);
  }
}

updateAiSchoolToAiEducation();
