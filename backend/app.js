const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const { verifyToken } = require('./middleware/auth');
const authRouter      = require('./routes/auth');
const entitiesRouter  = require('./routes/entities');
const mandaysRouter   = require('./routes/mandays');
const rabRouter       = require('./routes/rab');
const activitiesRouter = require('./routes/activities');
const uploadRouter    = require('./routes/upload');

const app = express();
app.use(cors());
app.use(express.json());

// Auth route — tidak memerlukan token
app.use('/api/auth', authRouter);

// Semua route lain wajib login
app.use('/api', verifyToken);

app.use('/api/entities', entitiesRouter);
app.use('/api/mandays', mandaysRouter);
app.use('/api/rab', rabRouter);
app.use('/api/activities', activitiesRouter);
app.use('/api/upload', uploadRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'dash_rkp backend' });
});

// Global error handler — tangkap error yang lolos dari route handlers
app.use((err, req, res, next) => {
  console.error('[global error]', err.message);
  if (!res.headersSent) {
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

// Jangan crash karena unhandled rejection
process.on('unhandledRejection', (reason) => {
  console.error('[unhandledRejection]', reason);
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`Backend listening on http://localhost:${port}`);
});
