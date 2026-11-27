'use strict';

/**
 * Super Admin Seed Script
 * Run once to create the initial Super Admin account.
 *
 * Usage:
 *   node src/utils/seedSuperAdmin.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const connectDB = require('../config/db');

const seed = async () => {
  await connectDB();

  const email = process.env.SUPER_ADMIN_EMAIL;
  const password = process.env.SUPER_ADMIN_PASSWORD;
  const fullName = process.env.SUPER_ADMIN_FULLNAME;

  if (!email || !password || !fullName) {
    console.error('❌ Missing SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD, or SUPER_ADMIN_FULLNAME in .env');
    process.exit(1);
  }

  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`ℹ️  Super Admin already exists: ${email}`);
    await mongoose.disconnect();
    process.exit(0);
  }

  const passwordHash = await User.hashPassword(password);

  await User.create({
    fullName,
    email,
    passwordHash,
    role: 'superadmin',
    status: 'active',
  });

  console.log(`✅ Super Admin created successfully!`);
  console.log(`   Email    : ${email}`);
  console.log(`   Password : ${password}`);
  console.log(`   ⚠️  Change this password immediately after first login!`);

  await mongoose.disconnect();
  process.exit(0);
};

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});

