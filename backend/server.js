'use strict';

require('dotenv').config();

const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const mongoose = require('mongoose');
const connectDB = require('./src/config/db');
const { errorHandler, notFound } = require('./src/middleware/errorHandler');
const { isCloudinaryConfigured } = require('./src/utils/cloudStorage');

// Route imports
const authRoutes = require('./src/routes/auth');
const userRoutes = require('./src/routes/users');
const notificationRoutes = require('./src/routes/notifications');
const categoryRoutes = require('./src/routes/categories');
const documentRoutes = require('./src/routes/documents');
const reportRoutes = require('./src/routes/reports');
const auditRoutes = require('./src/routes/audit');
const systemRoutes = require('./src/routes/system');

const isProd = process.env.NODE_ENV === 'production';
const isDev = !isProd;

if (isProd && !process.env.VERCEL) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error('❌ FATAL: JWT_SECRET must be at least 32 characters in production.');
    process.exit(1);
  }
  if (!process.env.MONGO_URI) {
    console.error('❌ FATAL: MONGO_URI must be configured in production.');
    process.exit(1);
  }
}

// ────────────────────────────────────────────────
// Initialize Express App
// ────────────────────────────────────────────────
const app = express();

// Trust first reverse proxy (Nginx, Render, Railway, Cloud Load Balancer)
if (isProd) {
  app.set('trust proxy', 1);
}

// ────────────────────────────────────────────────
// Connect to MongoDB (non-blocking at module load; awaited on cold-start API requests)
// ────────────────────────────────────────────────
connectDB().catch(() => {});

// ────────────────────────────────────────────────
// Security Middleware
// ────────────────────────────────────────────────
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

if (process.env.VERCEL_URL) {
  allowedOrigins.push(`https://${process.env.VERCEL_URL}`);
}
if (process.env.VERCEL) {
  allowedOrigins.push('https://dms-seven-green.vercel.app', 'https://dms-b7x3-sooty.vercel.app');
}

app.use(
  helmet({
    contentSecurityPolicy: isDev
      ? false
      : {
          directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com'],
            frameSrc: ["'self'", 'blob:'],
            objectSrc: ["'self'", 'blob:'],
            connectSrc: ["'self'", ...allowedOrigins],
          },
        },
    crossOriginEmbedderPolicy: false,
  })
);

// CORS - Allow only configured frontend origin(s)
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin / server-to-server requests (no Origin header)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

// Global rate limiter (relaxed for development and local testing)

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
app.get('/api/health', async (req, res) => {
  if (mongoose.connection.readyState !== 1) {
    try {
      await connectDB();
    } catch {}
  }
  const isDbConnected = mongoose.connection.readyState === 1;
  const statusCode = isProd && !isDbConnected ? 503 : 200;
  res.status(statusCode).json({
    success: !isProd || isDbConnected,
    message: isProd && !isDbConnected ? 'DMS API degraded: database disconnected.' : 'DMS API is running.',
    environment: process.env.NODE_ENV || 'development',
    database: isDbConnected ? 'connected' : 'connecting_or_disconnected',
    storage: isCloudinaryConfigured() ? 'cloudinary' : 'local',
    timestamp: new Date().toISOString(),
  });
});

// Ensure DB connection on serverless cold starts & fail closed in production if unavailable
app.use('/api', async (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    try {
      await connectDB();
    } catch {}
  }
  if (isProd && mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      message: 'Database connection unavailable. Please try again later.',
    });
  }
  next();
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

// ────────────────────────────────────────────────
// Serve Built Frontend in Production (if co-located) or API root info
// ────────────────────────────────────────────────
const frontendDistPath = path.join(__dirname, 'frontend', 'dist');
if (isProd && fs.existsSync(path.join(frontendDistPath, 'index.html'))) {
  app.use(express.static(frontendDistPath));
  app.get(/^(?!\/api).*/, (req, res) => {
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.json({
      success: true,
      message: 'DMS Backend API is running.',
      health: '/api/health',
    });
  });
}

// ────────────────────────────────────────────────
// Error Handling (must be last)
// ────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ────────────────────────────────────────────────
// Start Server (skip listen in Vercel serverless environment)
// ────────────────────────────────────────────────
if (!process.env.VERCEL) {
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
}

module.exports = app;

