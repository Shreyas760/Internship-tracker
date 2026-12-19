const { z } = require('zod');
const { STATUSES } = require('../constants/statuses');

const createApplicationSchema = z.object({
  company: z.string().trim().min(1).max(100),
  role: z.string().trim().min(1).max(100),
  link: z.string().trim().url().max(500).optional().or(z.literal('')),
  status: z.enum(STATUSES).optional(),
  deadline: z.coerce.date().nullable().optional(),
  notes: z.string().trim().max(2000).optional(),
});

// PUT: same fields but all optional, and `status` is excluded on purpose.
// Status changes only go through PATCH /:id/status so the history stays correct.
const updateApplicationSchema = createApplicationSchema
  .omit({ status: true })
  .partial()
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'Provide at least one field to update',
  });

const statusSchema = z.object({
  status: z.enum(STATUSES),
  note: z.string().trim().max(300).optional(),
});

const listQuerySchema = z.object({
  status: z.enum(STATUSES).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

module.exports = {
  createApplicationSchema,
  updateApplicationSchema,
  statusSchema,
  listQuerySchema,
};