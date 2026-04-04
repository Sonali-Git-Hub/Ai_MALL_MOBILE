const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

dotenv.config();

const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  role: String
});
const User = mongoose.model('User', userSchema);

async function main() {
  await mongoose.connect(process.env.MONGODB_ATLAS_URI);
  console.log("Connected to MongoDB");

  const users = await User.find({});
  console.log("Users in DB:");
  users.forEach(u => console.log(`- ${u.email} (Role: ${u.role})`));

  let admin = await User.findOne({ email: 'admin@uwo24.com' });
  if (admin) {
    console.log("Found admin. Resetting password to 'password123'...");
    admin.password = await bcrypt.hash('password123', 10);
    await admin.save();
    console.log("Admin password reset successfully.");
  } else {
    console.log("Admin not found. Creating...");
    admin = new User({
        name: 'Admin',
        email: 'admin@uwo24.com',
        password: await bcrypt.hash('password123', 10),
        role: 'admin'
    });
    await admin.save();
    console.log("Created admin@uwo24.com with password123");
  }
  process.exit(0);
}

main().catch(console.error);
