import mongoose from 'mongoose';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import User from './models/User.js';

dotenv.config();

/**
 * Admin User Creator
 * Usage: node createAdmin.js
 *
 * Edit the ADMIN_CONFIG below to set your admin credentials,
 * then run this script once from the backend folder.
 */

const ADMIN_CONFIG = {
  name:       'Admin',
  email:      'admin@smartcampus.edu',
  password:   'Admin@123',          // min 8 chars, letter + number
  phone:      '+911234567890',
  department: 'Administration',
  role:       'admin',
};

const run = async () => {
  try {
    await connectDB();

    // Validate password strength
    const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(ADMIN_CONFIG.password)) {
      console.error('❌ Password must be at least 8 characters and contain a letter + number.');
      process.exit(1);
    }

    const existing = await User.findOne({ email: ADMIN_CONFIG.email.toLowerCase() });

    if (existing) {
      // Update existing user → promote to admin + reset password
      existing.name       = ADMIN_CONFIG.name;
      existing.role       = 'admin';
      existing.password   = ADMIN_CONFIG.password; // pre-save hook will hash it
      existing.phone      = ADMIN_CONFIG.phone;
      existing.department = ADMIN_CONFIG.department;
      await existing.save();
      console.log(`✅ Existing user updated and promoted to admin: ${existing.email}`);
    } else {
      const admin = await User.create({
        name:       ADMIN_CONFIG.name,
        email:      ADMIN_CONFIG.email.toLowerCase(),
        password:   ADMIN_CONFIG.password,
        phone:      ADMIN_CONFIG.phone,
        department: ADMIN_CONFIG.department,
        role:       'admin',
      });
      console.log(`✅ Admin user created successfully!`);
      console.log(`   Email   : ${admin.email}`);
      console.log(`   Password: ${ADMIN_CONFIG.password}  ← change this after first login`);
    }

    process.exit(0);
  } catch (error) {
    console.error(`❌ Error: ${error.message}`);
    process.exit(1);
  }
};

run();
