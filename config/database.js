const mongoose = require('mongoose');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/paintshop-management';

const connectDB = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('MongoDB connected successfully');
    
    // Initialize default users if they don't exist
    await initializeDefaultUsers();
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

const initializeDefaultUsers = async () => {
  const User = require('../models/User');
  
  // Check if default users exist and update passwords
  const grandAdmin = await User.findOne({ username: 'grandadmin' });
  const masterAdmin = await User.findOne({ username: 'masteradmin' });
  const adminUser = await User.findOne({ username: 'admin' });
  
  if (!grandAdmin) {
    await User.create({
      username: 'grandadmin',
      password: 'grandadmin123',
      role: 'grandadmin',
      createdAt: new Date()
    });
    console.log('Default GrandAdmin created: grandadmin / grandadmin123');
  } else {
    // Update password if user exists
    grandAdmin.password = 'grandadmin123';
    await grandAdmin.save();
    console.log('GrandAdmin password updated: grandadmin / grandadmin123');
  }
  
  // Check if masteradmin exists, if so rename to admin and update password
  const adminPassword = 'admin123';
  if (masterAdmin && !adminUser) {
    masterAdmin.username = 'admin';
    masterAdmin.password = adminPassword;
    await masterAdmin.save();
    console.log('MasterAdmin renamed to admin and password updated: admin / admin123');
  } else if (!masterAdmin && !adminUser) {
    await User.create({
      username: 'admin',
      password: adminPassword,
      role: 'masteradmin',
      createdAt: new Date()
    });
    console.log('Default Admin created: admin / admin123');
  } else if (adminUser) {
    adminUser.password = adminPassword;
    await adminUser.save();
    console.log('Admin password updated: admin / admin123');
  }
};

module.exports = connectDB;

