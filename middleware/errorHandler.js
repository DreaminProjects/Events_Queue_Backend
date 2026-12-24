// Central error handling: one response shape everywhere, no stack traces,
// driver messages, or secret-bearing error objects leaked to clients or logs.
// Shape: { success: false, message: string, errors?: [{ field, message }] }

export const errorBody = (message, errors) => ({
  success: false,
  message,
  ...(errors && errors.length ? { errors } : {}),
});

export const notFound = (req, res) => {
  res.status(404).json(errorBody('Route not found'));
};

// Map known error kinds to safe, consistent responses. Returns
// { status, message, errors? } — never the raw error message for 5xx.
export const describeError = (err) => {
  if (!err) return { status: 500, message: 'Internal server error' };

  // Zod validation (v4: .issues, v3: .errors)
  const issues = err.issues || err.errors;
  if (err.name === 'ZodError' && Array.isArray(issues)) {
    return {
      status: 400,
      message: 'Validation failed',
      errors: issues.map((i) => ({
        field: Array.isArray(i.path) ? i.path.join('.') : '',
        message: i.message,
      })),
    };
  }

  // Mongoose schema validation: field messages are authored in our models,
  // so they are safe and useful to return.
  if (err.name === 'ValidationError' && err.errors) {
    return {
      status: 400,
      message: 'Validation failed',
      errors: Object.values(err.errors).map((e) => ({
        field: e.path || '',
        message: e.message,
      })),
    };
  }

  // Bad ObjectId etc.
  if (err.name === 'CastError') {
    return { status: 400, message: `Invalid ${err.path || 'identifier'}` };
  }

  // Duplicate unique key (e.g. email, slug) — name the field, not the value.
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0];
    return {
      status: 409,
      message: field ? `A record with this ${field} already exists` : 'Record already exists',
    };
  }

  if (err.name === 'MulterError') {
    return {
      status: 400,
      message: err.code === 'LIMIT_FILE_SIZE' ? 'File is too large' : 'File upload failed',
    };
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return { status: 401, message: 'Not authorized, token invalid' };
  }

  // Malformed JSON body from express.json()
  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && 'body' in err)) {
    return { status: 400, message: 'Request body is not valid JSON' };
  }
  if (err.type === 'entity.too.large') {
    return { status: 413, message: 'Request body is too large' };
  }

  const status = Number(err.status || err.statusCode) || 500;
  if (status < 500) {
    // Client errors we raised deliberately carry a safe message.
    return { status, message: err.expose === false ? 'Request failed' : (err.message || 'Request failed') };
  }
  return { status: 500, message: 'Internal server error' };
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  const { status, message, errors } = describeError(err);
  // Log only the error class + route: error objects can embed credentials
  // (fetch/nodemailer config), tokens, or customer payloads.
  console.error(`[error] ${req.method} ${req.path} -> ${status} (${err?.name || 'Error'})`);
  if (res.headersSent) return;
  res.status(status).json(errorBody(message, errors));
};

// Small helper for controllers that still catch locally.
export const sendError = (res, err, fallbackMessage = 'Internal server error') => {
  const described = describeError(err);
  const message = described.status >= 500 && fallbackMessage ? fallbackMessage : described.message;
  return res.status(described.status).json(errorBody(message, described.errors));
};
