const AppError = require('../utils/AppError');

// Runs when no route matched the request
const notFound = (req, res, next) => {
  next(new AppError(`Not found - ${req.originalUrl}`, 404));
};

// Express recognises an error handler by its 4 parameters.
// Keep all four (including `next`), even though `next` is unused.
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Something went wrong';
  let isOperational = err.isOperational === true;

  // express.json(): malformed JSON body
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON in request body';
    isOperational = true;
  }
  // express.json(): body over the size limit
  if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body too large';
    isOperational = true;
  }
  // Mongoose: schema validation failed
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors).map((e) => e.message).join('; ');
    isOperational = true;
  }
  // Mongoose: invalid ObjectId (e.g. /applications/abc)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}`;
    isOperational = true;
  }
  // MongoDB: unique index violated
  if (err.code === 11000) {
    statusCode = 409;
    message = 'Duplicate value';
    isOperational = true;
  }

  // Unexpected errors are real bugs: log them, and hide details in production
  // Unexpected server errors are bugs: log them, never show details to clients
  if (!isOperational && statusCode >= 500) {
    console.error(err);
    message = 'Internal server error';
  }

  res.status(statusCode).json({ success: false, message });
};

module.exports = { notFound, errorHandler };