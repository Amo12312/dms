'use strict';

const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️  MongoDB disconnected. Attempting to reconnect...');
    });

    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB connection error:', err);
    });

  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    } else {
      console.warn('⚠️  Server is continuing in development mode without active MongoDB connection.');
      console.warn('⚠️  Please configure a valid MONGO_URI or whitelist your IP in Atlas.');
      console.log('🔄 Will automatically retry connecting to MongoDB in 10 seconds...');
      setTimeout(() => {
        connectDB();
      }, 10000);
    }
  }
};

module.exports = connectDB;

