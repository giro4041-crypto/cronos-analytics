const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const proxyRoutes = require('./routes/proxy');
const signalsRoutes = require('./routes/signals');
const plansRoutes = require('./routes/plans');
const paymentsRoutes = require('./routes/payments');

const app = express();
app.set('trust proxy', 1);

// Security
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: '*' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { error: 'Muitas requisições. Tente novamente em breve.' },
});
app.use('/api/auth', limiter);

// Body parsing
app.use(express.json());

// Static files
app.use(express.static(path.join(__dirname, '../../public')));

// Health check (before proxy to avoid wildcard catch)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/plans', plansRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api', proxyRoutes);
app.use('/api/signals', signalsRoutes);

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../../public/index.html'));
});

module.exports = app;
