const express = require('express');
const controller = require('../controllers/applicationController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createApplicationSchema,
  updateApplicationSchema,
  statusSchema,
  listQuerySchema,
} = require('../validators/applicationSchemas');

const router = express.Router();

// Every route below requires a valid token
router.use(protect);

router
  .route('/')
  .get(validate(listQuerySchema, 'query'), controller.list)
  .post(validate(createApplicationSchema), controller.create);

// NOTE: tomorrow's GET /stats route must be added ABOVE '/:id',
// otherwise Express treats "stats" as an id.

router
  .route('/:id')
  .get(controller.getOne)
  .put(validate(updateApplicationSchema), controller.update)
  .delete(controller.remove);

router.patch('/:id/status', validate(statusSchema), controller.changeStatus);

module.exports = router;