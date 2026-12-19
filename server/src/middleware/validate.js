const AppError = require('../utils/AppError');

// validate(schema)           -> checks req.body
// validate(schema, 'query')  -> checks req.query
module.exports = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const message = result.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    return next(new AppError(message, 400));
  }
  if (source === 'body') {
    req.body = result.data; // cleaned data
  }
  // Express 5 makes req.query read-only, so cleaned values go on req.validated
  req.validated = { ...req.validated, [source]: result.data };
  next();
};