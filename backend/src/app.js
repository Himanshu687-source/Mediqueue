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
    origin: [FRONTEND_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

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
  server.listen(PORT, () => {
    console.log(`===============================================`);
    console.log(`  MediQueue Backend Server Running`);
    console.log(`  Listening on port: ${PORT}`);
    console.log(`  Health Check: http://localhost:${PORT}/api/health`);
    console.log(`===============================================`);
  });
}

module.exports = { app, server };
