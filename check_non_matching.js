import mongoose from 'mongoose';
import connectDB from './config/db.js';
import Agent from './models/Agents.js';

async function checkNonMatching() {
    try {
        await connectDB();
        const allAgents = await Agent.find({});
        console.log('--- ALL AGENTS ---');
        allAgents.forEach(a => {
            const isLive = a.status === 'Live' || a.status === 'active';
            const isApproved = a.reviewStatus === 'Approved';
            if (!(isLive && isApproved)) {
                console.log(`NON-MATCHING: ${a.agentName} | status: ${a.status} | reviewStatus: ${a.reviewStatus}`);
            }
        });
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

checkNonMatching();
