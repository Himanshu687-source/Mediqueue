const express = require('express');
const http = require('http');
const cors = require('cors');
const { PORT, FRONTEND_URL } = require('./config/env');
const routes = require('./routes');
const errorHandler = require('./middleware/errorHandler');
const { initSocket } = require('./sockets/queue.socket');

const app = express();
const server = http.createServer(app);

// Initialize Socket.IO with HTTP server
initSocket(server, FRONTEND_URL);

// Middleware
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, server-to-server)
      if (!origin) return callback(null, true);
      // Allow FRONTEND_URL, any Vercel domain, and localhost
      if (
        origin === FRONTEND_URL ||
        origin.endsWith('.vercel.app') ||
        origin.includes('localhost') ||
        origin.includes('127.0.0.1')
      ) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root welcome & health endpoints (for browser & Render default health check)
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: '🏥 MediQueue Backend API is online and running!',
    healthCheck: '/api/health',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

// Request logger in dev
if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    console.log(`[HTTP] ${req.method} ${req.path}`);
    next();
  });
}

// API Routes
app.use('/api', routes);

// 404 Route Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: `API Route ${req.originalUrl} not found`,
  });
});

// Central Error Handler
app.use(errorHandler);

// Start Server
if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`===============================================`);
    console.log(`  MediQueue Backend Server Running`);
    console.log(`  Listening on 0.0.0.0:${PORT}`);
    console.log(`  Health Check: http://localhost:${PORT}/api/health`);
    console.log(`===============================================`);
  });
}

module.exports = { app, server };
