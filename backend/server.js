const path = require('path');
const express = require('express');
const cors = require('cors');
const fs = require('fs');
require('dotenv').config();

const taskRoutes = require('./routes/taskRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const errorHandler = require('./middlewares/errorHandler');

const app = express();
const PORT = process.env.PORT || 3000;

const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin tidak diizinkan oleh CORS'));
    }
  })
);

app.use(express.json());
const candidateFrontendDirs = [
  path.join(__dirname, 'public'),
  path.join(__dirname, '..', 'frontend')
];

const frontendDir =
  candidateFrontendDirs.find((dir) => fs.existsSync(path.join(dir, 'index.html'))) ||
  candidateFrontendDirs[0];

app.use(express.static(frontendDir));

app.use('/api/tasks', taskRoutes);
app.use('/api/categories', categoryRoutes);

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(frontendDir, 'index.html'));
});

app.use(errorHandler);

app.get('/api', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'API running',
    service: 'Work On Time Backend REST API',
    endpoints: {
      tasks: '/api/tasks',
      taskById: '/api/tasks/:id'
    }
  });
});

app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
