require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const promClient = require('prom-client');

const { connectRedis } = require('./config/redis');
const requestId = require('./middleware/requestId');
const auth = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const taskRoutes = require('./routes/tasks');

const requiredEnv = ['MONGODB_URI', 'JWT_SECRET', 'FRONTEND_URL', 'REDIS_URL'];
requiredEnv.forEach((key) => { if (!process.env[key]) throw new Error(`Missing required env: ${key}`); });

const register = new promClient.Registry();
promClient.collectDefaultMetrics({ register });
const httpRequestsTotal = new promClient.Counter({ name: 'http_requests_total', help: 'Total HTTP requests', labelNames: ['method', 'route', 'status'], registers: [register] });
const taskCreatedTotal = new promClient.Counter({ name: 'task_created_total', help: 'Tasks created', registers: [register] });
const taskSuccessTotal = new promClient.Counter({ name: 'task_success_total', help: 'Tasks success', registers: [register] });
const taskFailedTotal = new promClient.Counter({ name: 'task_failed_total', help: 'Tasks failed', registers: [register] });

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL }));
app.use(express.json({ limit: '1mb' }));
app.use(requestId);
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));
app.use('/api/v1/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 20 }));
app.use((req, res, next) => {
  res.on('finish', () => {
    httpRequestsTotal.inc({ method: req.method, route: req.path, status: String(res.statusCode) });
  });
  next();
});

app.get('/api/v1/health', (req, res) => res.status(200).json({ status: 'ok' }));
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.send(await register.metrics());
});

app.use('/api/v1', authRoutes);
app.use('/api/v1/tasks', auth, (req, res, next) => { req.metrics = { taskCreatedTotal, taskSuccessTotal, taskFailedTotal }; next(); }, taskRoutes);

app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => res.status(500).json({ error: 'Internal server error' }));

const PORT = Number(process.env.PORT || 5000);
let server;
const start = async () => {
  await mongoose.connect(process.env.MONGODB_URI, { maxPoolSize: 20 });
  await connectRedis();
  server = app.listen(PORT, '0.0.0.0');
};

const gracefulShutdown = async () => {
  if (server) {
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000);
  }
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

start().catch(() => process.exit(1));
