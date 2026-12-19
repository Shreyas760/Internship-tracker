// Express application setup
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const errorHandler = require('./middleware/errorHandler');
const { rateLimit } = require('express-rate-limit');

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { success: false, message: 'Too many requests, try again later' },
});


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

if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.use('/api', apiLimiter);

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