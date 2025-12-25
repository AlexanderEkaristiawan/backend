const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const fs = require('fs');
require('dotenv').config();

const User = require('../models/User');

function randomSuffix(len = 6) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

async function connectDb() {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/ems';
  await mongoose.connect(uri, { dbName: 'ems' });
  console.log('Connected to MongoDB for temp-password assignment');
}

async function setTempPasswords() {
  await connectDb();

  const users = await User.find();
  console.log(`Found ${users.length} users`);

  const results = [];
  for (const user of users) {
    const temp = `Temp!${randomSuffix(6)}`;
    const hashed = await bcrypt.hash(temp, 10);
    await User.updateOne({ _id: user._id }, { $set: { password: hashed } });
    results.push({ email: user.email, tempPassword: temp });
    console.log(`Set temp password for ${user.email}`);
  }

  const outPath = require('path').join(__dirname, 'temp-passwords.json');
  fs.writeFileSync(outPath, JSON.stringify(results, null, 2));
  console.log(`Wrote ${results.length} temp passwords to ${outPath}`);
  process.exit(0);
}

setTempPasswords().catch(err => {
  console.error('Failed to set temp passwords:', err);
  process.exit(1);
});
