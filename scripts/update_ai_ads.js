import dotenv from 'dotenv';
dotenv.config();
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Agent from '../models/Agents.js';

async function updateAiAdsAgent() {
  try {
    await connectDB();

    let agent = await Agent.findOne({ agentName: /AI AD/i });
    if (!agent) {
      console.log('AI AD agent not found!');
      return;
    }

    console.log(`Found agent: "${agent.agentName}" (ID: ${agent._id})`);

    const rawRes = await mongoose.connection.db.collection('agents').updateOne(
      { _id: agent._id },
      {
        $set: {
          agentName: "AI Ads",
          description: "AI-powered advertising and marketing solutions for smart campaign management, ad creative generation, and higher reach.",
          category: "Sales & Marketing",
          avatar: {
            url: "/logo/ai-ads.png",
            storagePath: "",
            uploadedAt: new Date()
          },
          url: "https://ai-ads-743928421487.asia-south1.run.app/",
          "access.redirectUrl": "https://ai-ads-743928421487.asia-south1.run.app/",
          createdAt: new Date(),
          status: "Live",
          reviewStatus: "Approved",
          visibility: "public",
          isDeleted: false
        }
      }
    );
    console.log("Successfully updated AI Ads agent and createdAt in MongoDB:", rawRes);

  } catch (err) {
    console.error("Error updating AI Ads agent:", err);
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB disconnected.");
  }
}

updateAiAdsAgent();
