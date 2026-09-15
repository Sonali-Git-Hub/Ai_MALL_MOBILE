import dotenv from 'dotenv';
dotenv.config();
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Agent from '../models/Agents.js';

async function removeAisaConnectFromMarketplace() {
  try {
    await connectDB();

    const target = await Agent.findOne({ agentName: /AISA Connect/i });
    if (!target) {
      console.log('No AISA Connect agent found in database.');
      return;
    }

    console.log(`Found agent: "${target.agentName}" (ID: ${target._id}). Removing from marketplace...`);

    // Delete agent from MongoDB
    const result = await Agent.deleteOne({ _id: target._id });
    console.log('Delete result:', result);

    console.log(`Successfully removed "${target.agentName}" from the marketplace.`);
  } catch (error) {
    console.error('Error removing AISA Connect:', error);
  } finally {
    await mongoose.disconnect();
    console.log('MongoDB disconnected.');
  }
}

removeAisaConnectFromMarketplace();
