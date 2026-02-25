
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

const checkAgents = async () => {
    await connectDB();
    const agents = await Agent.find({});
    console.log(`TOTAL_AGENTS:${agents.length}`);

    let liveCount = 0;
    let approvedCount = 0;
    let bothCount = 0;
    let marketplaceCount = 0;

    const aSeriesNames = [
        'AIBIZ', 'AIBASE', 'AICRAFT', 'AISA', 'AIBOTT',
        'AIGENE', 'AIBRAND', 'AISTREAM', 'AIOFFICE', 'AIDESK', 'AIFLOW'
    ];

    agents.forEach(a => {
        const name = (a.agentName || a.name || "").trim().toUpperCase();
        const status = a.status;
        const reviewStatus = a.reviewStatus;

        const isLive = !status || status === 'Live' || status === 'active';
        const isApproved = reviewStatus === 'Approved';
        const isASeries = aSeriesNames.includes(name);

        if (isLive) liveCount++;
        if (isApproved) approvedCount++;
        if (isLive && isApproved) bothCount++;
        if (isLive && isApproved && !isASeries) marketplaceCount++;
    });
    const marketplaceAgents = [];

    agents.forEach(a => {
        const name = (a.agentName || a.name || "").trim().toUpperCase();
        const status = a.status;
        const reviewStatus = a.reviewStatus;

        const isLive = !status || status === 'Live' || status === 'active';
        const isApproved = reviewStatus === 'Approved';
        const isASeries = aSeriesNames.includes(name);

        if (isLive) liveCount++;
        if (isApproved) approvedCount++;
        if (isLive && isApproved) bothCount++;
        if (isLive && isApproved && !isASeries) {
            marketplaceCount++;
            marketplaceAgents.push({ name: a.agentName || a.name, category: a.category });
        }
    });

    console.log(`LIVE_COUNT:${liveCount}`);
    console.log(`APPROVED_COUNT:${approvedCount}`);
    console.log(`BOTH_COUNT:${bothCount}`);
    console.log(`MARKETPLACE_COUNT:${marketplaceCount}`);
    console.log(`MARKETPLACE_AGENTS:${JSON.stringify(marketplaceAgents)}`);
    process.exit();
};

checkAgents();
