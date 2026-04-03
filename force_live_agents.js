import mongoose from 'mongoose';
import connectDB from './config/db.js';
import Agent from './models/Agents.js';

async function updateAll() {
    try {
        await connectDB();
        const res = await Agent.updateMany({}, {
            status: 'Live',
            reviewStatus: 'Approved',
            isDeleted: false
        });
        console.log(`UPDATED_COUNT:${res.modifiedCount}`);
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

updateAll();
