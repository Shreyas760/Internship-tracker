// auth middleware - protects routes with a JWT bearer token
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

const protect = catchAsync(async (req, res, next) => {
  // 1. Read "Authorization: Bearer <token>", reject if missing/malformed
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Missing or malformed Authorization header', 401);
  }
  const token = authHeader.slice('Bearer '.length).trim();

  // 2. Verify token; any verify failure -> 401, never 500
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new AppError('Invalid or expired token', 401);
  }

  // 3. Load user from token payload; 401 if gone
  const user = await User.findById(decoded.id);
  if (!user) throw new AppError('User no longer exists', 401);

  // 4. Attach user and continue
  req.user = user;
  next();
});

module.exports = { protect };