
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

const approveAllAgents = async () => {
    await connectDB();
    
    console.log("Approving all agents...");
    const result = await Agent.updateMany(
        { isDeleted: { $ne: true } }, 
        { 
            $set: { 
                status: 'Live', 
                reviewStatus: 'Approved' 
            } 
        }
    );

    console.log(`Successfully updated ${result.modifiedCount} agents.`);
    process.exit();
};

approveAllAgents();
