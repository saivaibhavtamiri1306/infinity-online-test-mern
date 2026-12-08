require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { ensureSeeded } = require('./utils/seedData');
const {
  securityHeaders,
  requestTelemetry,
  createRateLimiter,
} = require('./middleware/hardening');

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const attemptRoutes = require('./routes/attempts');

const app = express();
app.set('trust proxy', 1);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(securityHeaders);
app.use(requestTelemetry);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes(cleanOrigin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
    exposedHeaders: ['X-Response-Time'],
  })
);
app.use(express.json({ limit: '1mb' }));

let initPromise = null;
let seeded = false;

async function ensureInitialized() {
  if (!initPromise) {
    initPromise = (async () => {
      await connectDB();
      if (!seeded && process.env.AUTO_SEED !== 'false') {
        await ensureSeeded();
        seeded = true;
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

app.use(async (req, res, next) => {
  try {
    await ensureInitialized();
    next();
  } catch (err) {
    next(err);
  }
});

app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Infinity Classes API is running' });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    dbState: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', createRateLimiter({ max: 40 }), authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/attempts', attemptRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
  });
});

if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  let server;

  ensureInitialized()
    .then(() => {
      server = app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });

  async function shutdown(signal) {
    console.log(`${signal} received - shutting down gracefully`);
    if (server) server.close();
    await mongoose.disconnect();
    process.exit(0);
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

module.exports = app;
