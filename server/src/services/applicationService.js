const mongoose = require('mongoose');
const Application = require('../models/Application');
const AppError = require('../utils/AppError');

// Stops users from injecting regex characters like ".*" into the search
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Every lookup includes `user`, so people can only reach their own records.
// A record that belongs to someone else returns 404, the same as one that
// doesn't exist, so its existence isn't revealed.
async function getOwned(userId, id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid application id', 400);
  }
  const application = await Application.findOne({ _id: id, user: userId });
  if (!application) throw new AppError('Application not found', 404);
  return application;
}

async function create(userId, data) {
  const status = data.status || 'applied';
  return Application.create({
    ...data,
    user: userId,
    status,
    statusHistory: [{ status }], // first history entry
  });
}

async function list(userId, { status, q, page, limit }) {
  const filter = { user: userId };
  if (status) filter.status = status;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ company: rx }, { role: rx }];
  }

  const [data, total] = await Promise.all([
    Application.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Application.countDocuments(filter),
  ]);

  return { data, page, limit, total, totalPages: Math.ceil(total / limit) };
}

async function update(userId, id, data) {
  const application = await getOwned(userId, id);
  Object.assign(application, data);
  await application.save(); // save() runs schema validators
  return application;
}

async function remove(userId, id) {
  const application = await getOwned(userId, id);
  await application.deleteOne();
}

async function changeStatus(userId, id, { status, note }) {
  const application = await getOwned(userId, id);
  // Design decision: re-setting the same status is rejected so the history
  // doesn't fill with meaningless entries.
  if (application.status === status) {
    throw new AppError(`Application is already "${status}"`, 400);
  }
  application.status = status;
  application.statusHistory.push({ status, note });
  await application.save();
  return application;
}

module.exports = { create, list, getOwned, update, remove, changeStatus };