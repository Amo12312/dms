'use strict';

const mongoose = require('mongoose');

let cachedConnectionPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (cachedConnectionPromise) {
    return cachedConnectionPromise;
  }

  if (!process.env.MONGO_URI) {
    console.error('❌ MONGO_URI is not defined in environment variables.');
    if (process.env.NODE_ENV === 'production' && !process.env.VERCEL) {
      process.exit(1);
    }
    return null;
  }

  cachedConnectionPromise = mongoose
    .connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    })
    .then((conn) => {
      console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
      return conn;
    })
    .catch((error) => {
      cachedConnectionPromise = null;
      console.error('❌ MongoDB connection failed:', error.message);
      if (process.env.NODE_ENV === 'production' && !process.env.VERCEL) {
        process.exit(1);
      }
      if (process.env.NODE_ENV !== 'production') {
        console.warn('⚠️  Server is continuing in development mode without active MongoDB connection.');
        console.log('🔄 Will automatically retry connecting to MongoDB in 10 seconds...');
        setTimeout(() => {
          connectDB();
        }, 10000);
      }
      throw error;
    });

  return cachedConnectionPromise;
};

module.exports = connectDB;

