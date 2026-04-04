const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const User = require('./models/User.js');

dotenv.config();

async function main() {
  await mongoose.connect(process.env.MONGODB_ATLAS_URI);
  console.log("Connected to MongoDB");

  const users = await User.find({});
  console.log("Users in DB:");
  users.forEach(u => console.log(`- ${u.email} (Role: ${u.role})`));

  let admin = await User.findOne({ email: 'admin@uwo24.com' });
  if (admin) {
    console.log("Found admin. Resetting password to 'password123'...");
    admin.password = 'password123'; // User model has a pre-save hook that hashes it!
    await admin.save();
    console.log("Admin password reset successfully.");
  } else {
    console.log("Admin not found. Creating...");
    admin = new User({
        name: 'Admin',
        email: 'admin@uwo24.com',
        password: 'password123',
        role: 'admin'
    });
    await admin.save();
    console.log("Created admin@uwo24.com with password123");
  }
  process.exit(0);
}

main().catch(console.error);
