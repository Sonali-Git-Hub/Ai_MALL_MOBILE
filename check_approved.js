
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '.env') });

const connectDB = async () => {
    try {
        const uri = process.env.MONGODB_ATLAS_URI;
        if (!uri) throw new Error("MONGODB_ATLAS_URI is missing in .env");
        await mongoose.connect(uri);
        console.log(`MongoDB Connected`);
    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
};

const agentSchema = new mongoose.Schema({}, { strict: false });
const Agent = mongoose.model('Agent', agentSchema);

const checkApproved = async () => {
    await connectDB();
    
    // Check with the EXACT filter from agentRoutes.js
    const filter = { 
        status: 'Live', 
        reviewStatus: 'Approved', 
        isDeleted: { $ne: true } 
    };

    console.log("Using filter:", JSON.stringify(filter));
    const agents = await Agent.find(filter);
    console.log(`APPROVED_AND_LIVE_COUNT:${agents.length}`);
    
    if(agents.length > 0) {
        console.log(`FIRST_AGENT_SAMPLE:${JSON.stringify(agents[0].agentName || agents[0].name)}`);
        console.log(`FIRST_AGENT_CATEGORY:${JSON.stringify(agents[0].category)}`);
    }

    process.exit();
};

checkApproved();
