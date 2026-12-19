// Express application setup
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const errorHandler = require('./middleware/errorHandler');


const app = express();

// Security headers
app.use(helmet());

// CORS configuration using CLIENT_ORIGIN environment variable
const corsOptions = {
  origin: process.env.CLIENT_ORIGIN,
};
app.use(cors(corsOptions));

// Body parsing with 10KB limit
app.use(express.json({ limit: '10kb' }));

// Morgan logging (exclude in test environment)
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Health check route
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'OK' });
});

app.use('/api/auth', require('./routes/authRoutes'));

app.use('/api/applications', require('./routes/applicationRoutes'));

// 404 handler - creates NotFound error
app.use(errorHandler.notFound);

// Central error handling middleware
app.use(errorHandler.errorHandler);

module.exports = app;