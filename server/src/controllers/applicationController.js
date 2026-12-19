const catchAsync = require('../utils/catchAsync');
const service = require('../services/applicationService');

exports.create = catchAsync(async (req, res) => {
  const application = await service.create(req.user._id, req.body);
  res.status(201).json({ success: true, data: { application } });
});

exports.list = catchAsync(async (req, res) => {
  const result = await service.list(req.user._id, req.validated.query);
  res.status(200).json({ success: true, ...result });
});

exports.getOne = catchAsync(async (req, res) => {
  const application = await service.getOwned(req.user._id, req.params.id);
  res.status(200).json({ success: true, data: { application } });
});

exports.update = catchAsync(async (req, res) => {
  const application = await service.update(req.user._id, req.params.id, req.body);
  res.status(200).json({ success: true, data: { application } });
});

exports.remove = catchAsync(async (req, res) => {
  await service.remove(req.user._id, req.params.id);
  res.status(204).send();
});

exports.changeStatus = catchAsync(async (req, res) => {
  const application = await service.changeStatus(req.user._id, req.params.id, req.body);
  res.status(200).json({ success: true, data: { application } });
});

exports.stats = catchAsync(async (req, res) => {
  const stats = await service.stats(req.user._id);
  res.status(200).json({ success: true, data: stats });
});