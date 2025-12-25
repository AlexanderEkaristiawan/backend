const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('../models/User');

async function connectDb() {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/ems';
  await mongoose.connect(uri, { dbName: 'ems' });
  console.log('Connected to MongoDB for migration');
}

async function hashPasswords() {
  await connectDb();

  const users = await User.find();
  console.log(`Found ${users.length} users`);

  let updated = 0;
  for (const user of users) {
    const pw = user.password || '';
    // Heuristic: bcrypt hashes start with $2
    if (pw.startsWith('$2')) {
      // already hashed
      continue;
    }

  // Hash and persist directly with an update to avoid triggering Mongoose middleware
  const salt = await bcrypt.genSalt(10);
  const hashed = await bcrypt.hash(pw, salt);
  await User.updateOne({ _id: user._id }, { $set: { password: hashed } });
    updated++;
    console.log(`Hashed password for user ${user.email}`);
  }

  console.log(`Completed. Updated ${updated} users.`);
  process.exit(0);
}

hashPasswords().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
