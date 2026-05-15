const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { authMiddleware } = require('./middleware/auth');
const eventsRouter = require('./routes/events');

const app = express();
const PORT = process.env.PORT || 3001;

// ─── Middleware ────────────────────────────────────────────────────────────────

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'X-User-Email', 'X-User-Role'],
}));

app.use(express.json());
app.use(morgan('dev'));

// ─── Health check ─────────────────────────────────────────────────────────────

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── Protected routes ─────────────────────────────────────────────────────────

app.use('/api/events', authMiddleware, eventsRouter);

// ─── 404 handler ──────────────────────────────────────────────────────────────

app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` });
});

// ─── Error handler ────────────────────────────────────────────────────────────

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error.', detail: err.message });
});

// ─── Start ────────────────────────────────────────────────────────────────────

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 CoreGuard API running on http://localhost:${PORT}`);
  });
}

module.exports = app;
