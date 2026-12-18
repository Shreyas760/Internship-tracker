// notFound middleware - creates a 404 AppError for unknown routes
const AppError = require('../utils/AppError');

const notFound = (req, res, next) => {
  const error = new AppError(`Not found - ${req.originalUrl}`, 404);
  next(error);
};

const errorHandler = (error, req, res, next) => {
  // Set default status code
  error.statusCode = error.statusCode || 500;
  error.status = error.statusCode >= 400 && error.statusCode < 500 ? 'fail' : 'error';

  // Hide internal error details in production for non-operational errors
  if (!error.isOperational && process.env.NODE_ENV === 'production') {
    error.message = 'Internal server error';
  }

  // Return 400 for malformed JSON bodies
  if (error.message === 'LIMIT_UNEXPECTED_FILE') {
    error.statusCode = 400;
    error.message = 'Malformed JSON body';
  }

  res.status(error.statusCode).json({
    success: false,
    message: error.message,
  });
};

module.exports = { notFound, errorHandler };