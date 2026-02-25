import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const MONGO_URI = process.env.MONGODB_ATLAS_URI || 'mongodb+srv://gurumukhahuja3_db_user:I264cAAGxgT9YcQR@cluster0.selr4is.mongodb.net/AI_MALL';

async function checkUser() {
    try {
        await mongoose.connect(MONGO_URI);
        const email = 'admin@uwo24.com';
        const user = await mongoose.connection.db.collection('users').findOne({ email: email });

        if (user) {
            console.log('User found:', JSON.stringify({
                email: user.email,
                role: user.role,
                isVerified: user.isVerified,
                isBlocked: user.isBlocked,
                password_length: user.password ? user.password.length : 0
            }, null, 2));
        } else {
            console.log('User not found');
        }
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}
checkUser();
