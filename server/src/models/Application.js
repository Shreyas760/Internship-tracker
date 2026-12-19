const mongoose = require('mongoose');
const { STATUSES } = require('../constants/statuses');

// One entry per status change. _id:false because entries don't need ids.
const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    changedAt: { type: Date, default: Date.now },
    note: { type: String, trim: true, maxlength: 300 },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    company: { type: String, required: true, trim: true, maxlength: 100 },
    role: { type: String, required: true, trim: true, maxlength: 100 },
    link: { type: String, trim: true, maxlength: 500 },
    status: { type: String, enum: STATUSES, default: 'applied' },
    deadline: { type: Date },
    notes: { type: String, trim: true, maxlength: 2000 },
    statusHistory: [historySchema],
  },
  { timestamps: true }
);

// Compound indexes: each starts with `user`, because every query is scoped to
// one user. They serve the list filter and the deadline queries in the dashboard.
applicationSchema.index({ user: 1, status: 1 });
applicationSchema.index({ user: 1, deadline: 1 });

module.exports = mongoose.model('Application', applicationSchema);