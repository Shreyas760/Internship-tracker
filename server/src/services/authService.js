const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');

const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

async function register({ name, email, password }) {
  const existing = await User.findOne({ email });
  if (existing) throw new AppError('Email is already registered', 409);

  const passwordHash = await bcrypt.hash(password, 12); // 12 = cost factor
  const user = await User.create({ name, email, passwordHash });
  return { user, token: signToken(user._id) };
}

async function login({ email, password }) {
  // +passwordHash overrides select:false, only here where we need it
  const user = await User.findOne({ email }).select('+passwordHash');
  const valid = user && (await bcrypt.compare(password, user.passwordHash));

  // Same message for "no such email" and "wrong password" so attackers
  // can't discover which emails are registered
  if (!valid) throw new AppError('Invalid email or password', 401);

  return { user, token: signToken(user._id) };
}

module.exports = { register, login };