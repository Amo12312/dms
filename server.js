'use strict';

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const mongoose = require('mongoose');
const connectDB = require('./src/config/db');
const { errorHandler, notFound } = require('./src/middleware/errorHandler');

// Route imports
const authRoutes = require('./src/routes/auth');
const userRoutes = require('./src/routes/users');
const notificationRoutes = require('./src/routes/notifications');
const categoryRoutes = require('./src/routes/categories');
const documentRoutes = require('./src/routes/documents');
const reportRoutes = require('./src/routes/reports');
const auditRoutes = require('./src/routes/audit');
const systemRoutes = require('./src/routes/system');

// ────────────────────────────────────────────────
// Initialize Express App
// ────────────────────────────────────────────────
const app = express();

// ────────────────────────────────────────────────
// Connect to MongoDB
// ────────────────────────────────────────────────
connectDB();

// ────────────────────────────────────────────────
// Security Middleware
// ────────────────────────────────────────────────
app.use(helmet());

// CORS - Allow only frontend origin
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

// Global rate limiter (relaxed for development and local testing)
const isDev = process.env.NODE_ENV !== 'production';

const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 min
  max: isDev ? 50000 : (parseInt(process.env.RATE_LIMIT_MAX) || 100),
  skip: () => isDev,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please try again later.',
  },
});
app.use('/api/', limiter);

// Stricter limiter for auth routes (relaxed in development)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 50000 : 20,
  skip: () => isDev,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
  },
});
app.use('/api/auth/login', authLimiter);

// ────────────────────────────────────────────────
// Request Parsing
// ────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ────────────────────────────────────────────────
// Logging (development only)
// ────────────────────────────────────────────────
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// ────────────────────────────────────────────────
// Health Check
// ────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1;
  res.json({
    success: true,
    message: 'DMS API is running.',
    environment: process.env.NODE_ENV,
    database: isDbConnected ? 'connected' : 'connecting_or_disconnected',
    timestamp: new Date().toISOString(),
  });
});

// ────────────────────────────────────────────────
// API Routes
// ────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/audit-logs', auditRoutes);
app.use('/api/system', systemRoutes);

// TODO: Register more routes in subsequent phases
// app.use('/api/users', userRoutes);
// app.use('/api/documents', documentRoutes);
// app.use('/api/categories', categoryRoutes);

// ────────────────────────────────────────────────
// Error Handling (must be last)
// ────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ────────────────────────────────────────────────
// Start Server
// ────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 DMS Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
  console.log(`📋 API Base URL : http://localhost:${PORT}/api`);
  console.log(`🏥 Health Check : http://localhost:${PORT}/api/health`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('📴 SIGTERM received. Closing server...');
  server.close(() => {
    console.log('✅ Server closed.');
    process.exit(0);
  });
});

process.on('unhandledRejection', (err) => {
  console.error('❌ Unhandled Promise Rejection:', err.message);
  server.close(() => process.exit(1));
});

module.exports = app;

