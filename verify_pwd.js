import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const MONGO_URI = process.env.MONGODB_ATLAS_URI || 'mongodb+srv://gurumukhahuja3_db_user:I264cAAGxgT9YcQR@cluster0.selr4is.mongodb.net/AI_MALL';

async function verify() {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(MONGO_URI);
        console.log('Connected.');

        const email = 'admin@uwo24.com';
        const passwordToTest = 'admin@1234';

        const user = await mongoose.connection.db.collection('users').findOne({ email: email });

        if (!user) {
            console.log('User not found!');
            process.exit(1);
        }

        console.log('User found in DB.');
        console.log('Stored Hashed Password:', user.password);

        const isMatch = await bcrypt.compare(passwordToTest, user.password);

        if (isMatch) {
            console.log('✅ SUCCESS: The password "admin@1234" MATCHES the hash in the database.');
        } else {
            console.log('❌ FAILURE: The password "admin@1234" DOES NOT match the hash in the database.');
        }

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

verify();
