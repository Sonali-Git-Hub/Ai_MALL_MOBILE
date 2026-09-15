import dotenv from 'dotenv';
dotenv.config();
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Agent from '../models/Agents.js';

async function updateMarketplaceAgents() {
  try {
    await connectDB();

    // 1. Update AISA Connect
    const aisa = await Agent.findOne({ agentName: /AISA Connect/i });
    if (aisa) {
      aisa.url = 'https://connect.aisa24.com/login';
      aisa.avatar = {
        url: '/logo/aisa-connect.png',
        storagePath: '',
        uploadedAt: new Date()
      };
      aisa.status = 'Live';
      aisa.reviewStatus = 'Approved';
      aisa.visibility = 'public';
      await aisa.save();
      console.log('Updated AISA Connect:', aisa._id, aisa.agentName, aisa.url, aisa.avatar);
    } else {
      console.log('AISA Connect not found in database!');
    }

    // 2. Update or Create UWO Connect
    let uwo = await Agent.findOne({ agentName: /uwo connect/i });
    if (!uwo) {
      // Check if dummy uwo24.com exists to convert it
      uwo = await Agent.findById('6a081fd24868e2cf4ca4c080');
    }

    if (uwo) {
      uwo.agentName = 'UWO Connect';
      uwo.slug = 'uwo-connect-' + Math.random().toString(36).substring(2, 7);
      uwo.description = "UWO Connect is UWO's professional networking platform for users, businesses, professionals, and collaboration opportunities.";
      uwo.category = 'Business';
      uwo.url = 'https://uwoconnect.aisa24.com';
      uwo.avatar = {
        url: '/logo/uwo-connect.png',
        storagePath: '',
        uploadedAt: new Date()
      };
      uwo.status = 'Live';
      uwo.reviewStatus = 'Approved';
      uwo.visibility = 'public';
      uwo.platform = 'AI-MALL';
      await uwo.save();
      console.log('Updated UWO Connect:', uwo._id, uwo.agentName, uwo.url, uwo.avatar);
    } else {
      const newUwo = new Agent({
        agentName: 'UWO Connect',
        slug: 'uwo-connect-' + Math.random().toString(36).substring(2, 7),
        description: "UWO Connect is UWO's professional networking platform for users, businesses, professionals, and collaboration opportunities.",
        category: 'Business',
        url: 'https://uwoconnect.aisa24.com',
        avatar: {
          url: '/logo/uwo-connect.png',
          storagePath: '',
          uploadedAt: new Date()
        },
        status: 'Live',
        reviewStatus: 'Approved',
        visibility: 'public',
        platform: 'AI-MALL'
      });
      await newUwo.save();
      console.log('Created new UWO Connect:', newUwo._id, newUwo.agentName);
    }

    console.log('Marketplace update completed successfully.');
  } catch (error) {
    console.error('Error updating marketplace agents:', error);
  } finally {
    await mongoose.disconnect();
    console.log('MongoDB disconnected.');
  }
}

updateMarketplaceAgents();
