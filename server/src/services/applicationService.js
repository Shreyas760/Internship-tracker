const mongoose = require('mongoose');
const Application = require('../models/Application');
const AppError = require('../utils/AppError');
const { STATUSES } = require('../constants/statuses');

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

// Aggregation pipeline for user stats (single db round‑trip via $facet)
async function stats(userId) {
  const objectId = new mongoose.Types.ObjectId(userId);
  const activeStatuses = ['applied', 'oa', 'interview'];
  const sevenDaysFromNow = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const pipeline = [
    { $match: { user: objectId } },
    {
      $facet: {
        // Total count of all applications for this user
        total: [{ $count: 'total' }],

        // Count of applications per status (fill in 0 for missing later)
        byStatus: [
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ],

        // Upcoming: active status + deadline in [now, now+7], soonest first, max 5
        upcoming: [
          {
            $match: {
              status: { $in: activeStatuses },
              deadline: { $gte: new Date(), $lte: sevenDaysFromNow },
            },
          },
          { $sort: { deadline: 1 } },
          { $limit: 5 },
          {
            $project: { company: 1, role: 1, status: 1, deadline: 1, _id: 0 },
          },
        ],

        // Overdue: active status + deadline before now, most overdue first, max 5
        overdue: [
          {
            $match: {
              status: { $in: activeStatuses },
              deadline: { $lt: new Date() },
            },
          },
          { $sort: { deadline: 1 } }, // most overdue (earliest deadline) first
          { $limit: 5 },
          {
            $project: { company: 1, role: 1, status: 1, deadline: 1, _id: 0 },
          },
        ],
      },
    },
  ];

  const result = await Application.aggregate(pipeline);

  // Format byStatus to include every status from STATUSES (0 when none)
  const byStatusMap = {};
  result[0].byStatus.forEach((item) => (byStatusMap[item._id] = item.count));
  const byStatus = STATUSES.map((status) => ({
    status,
    count: byStatusMap[status] || 0,
  }));

  // Safely unwrap total
  const total = result[0].total.length > 0 ? result[0].total[0].total : 0;

  return {
    total,
    byStatus,
    upcoming: result[0].upcoming.length > 0 ? result[0].upcoming : [],
    overdue: result[0].overdue.length > 0 ? result[0].overdue : [],
  };
}

module.exports = { create, list, getOwned, update, remove, changeStatus, stats };