import mongoose from 'mongoose';
import connectDB from './config/db.js';
import Agent from './models/Agents.js';

async function testQuery() {
    try {
        await connectDB();
        const filterQuery = {
            $or: [{ status: 'Live' }, { status: 'active' }],
            reviewStatus: 'Approved',
            isDeleted: { $ne: true }
        };
        const count = await Agent.countDocuments(filterQuery);
        console.log('MATCHING_AGENTS:' + count);
        
        const allAgents = await Agent.find({});
        console.log('TOTAL_AGENTS:' + allAgents.length);
        if (allAgents.length > 0) {
            console.log('SAMPLE_AGENT:' + JSON.stringify({
                name: allAgents[0].agentName,
                status: allAgents[0].status,
                reviewStatus: allAgents[0].reviewStatus,
                isDeleted: allAgents[0].isDeleted
            }));
        }
        
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

testQuery();
