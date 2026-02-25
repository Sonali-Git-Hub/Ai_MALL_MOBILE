import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const MONGO_URI = process.env.MONGODB_ATLAS_URI;

async function setAdmin() {
    if (!MONGO_URI) {
        console.error('MONGODB_ATLAS_URI not found in .env');
        process.exit(1);
    }

    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(MONGO_URI);
        console.log('Connected.');

        const email = 'admin@uwo24.com';
        const password = 'admin@1234';

        console.log(`Setting credentials for: ${email}`);
        console.log(`Target Password: ${password}`);

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const result = await mongoose.connection.db.collection('users').updateOne(
            { email: email.toLowerCase().trim() },
            {
                $set: {
                    name: 'System Admin',
                    email: email.toLowerCase().trim(),
                    password: hashedPassword,
                    role: 'admin',
                    isVerified: true,
                    isBlocked: false,
                    updatedAt: new Date()
                },
                $setOnInsert: { createdAt: new Date() }
            },
            { upsert: true }
        );

        if (result.upsertedCount > 0) {
            console.log(`✅ Successfully created new admin user: ${email}`);
        } else {
            console.log(`✅ Successfully updated existing admin user: ${email}`);
        }

        console.log('--- Verification ---');
        const user = await mongoose.connection.db.collection('users').findOne({ email: email.toLowerCase().trim() });
        console.log('User in DB:', JSON.stringify({
            email: user.email,
            role: user.role,
            isVerified: user.isVerified,
            isBlocked: user.isBlocked
        }, null, 2));

        process.exit(0);
    } catch (err) {
        console.error('❌ Error setting admin:', err);
        process.exit(1);
    }
}

setAdmin();
