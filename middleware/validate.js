import { errorBody } from './errorHandler.js';

// Generic Zod validation middleware (Zod 4: error.issues).
// Usage: validate(schema) for body, validate(schema, 'params'|'query').
// Parsed/coerced values replace the raw input so controllers get clean types
// (Postel's law: accept form-data strings, hand controllers real types).
export const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source] ?? {});
  if (!result.success) {
    const errors = result.error.issues.map((i) => ({
      field: i.path.join('.'),
      message: i.message,
    }));
    return res.status(400).json(errorBody('Validation failed', errors));
  }
  // req.query is a getter in Express 5; assign parsed values key-by-key there.
  if (source === 'query') {
    for (const [key, value] of Object.entries(result.data)) req.query[key] = value;
  } else {
    req[source] = { ...req[source], ...result.data };
  }
  return next();
};

export default validate;
