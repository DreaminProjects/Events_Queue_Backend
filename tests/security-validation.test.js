import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { describeError, errorBody } from '../middleware/errorHandler.js';
import { validate } from '../middleware/validate.js';
import { blogSchema, reviewSchema, organizerRequestSchema, idParam } from '../validators/common.validator.js';
import { createEventSchema } from '../validators/event.validator.js';

const runValidate = (schema, body, source = 'body') =>
  new Promise((resolve) => {
    const req = { [source]: body };
    const res = {
      statusCode: 200,
      status(c) { this.statusCode = c; return this; },
      json(b) { resolve({ req, status: this.statusCode, body: b }); },
    };
    validate(schema, source)(req, res, () => resolve({ req, status: 200, body: null }));
  });

test('error shape is consistent and never leaks internals', () => {
  assert.deepEqual(errorBody('Nope'), { success: false, message: 'Nope' });
  const mongo = describeError(Object.assign(new Error('connect mongodb+srv://user:pass@host failed'), { name: 'MongoServerError' }));
  assert.equal(mongo.status, 500);
  assert.equal(mongo.message, 'Internal server error');
  const dup = describeError({ code: 11000, keyPattern: { email: 1 }, keyValue: { email: 'a@b.c' } });
  assert.equal(dup.status, 409);
  assert.match(dup.message, /email/);
  assert.doesNotMatch(dup.message, /a@b\.c/);
  const cast = describeError({ name: 'CastError', path: '_id' });
  assert.deepEqual(cast, { status: 400, message: 'Invalid _id' });
  const jwt = describeError({ name: 'TokenExpiredError', message: 'jwt expired at ...' });
  assert.equal(jwt.status, 401);
});

test('validate returns field errors in the shared shape', async () => {
  const bad = await runValidate(blogSchema, { title: 'x', content: '' });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.success, false);
  assert.ok(bad.body.errors.some((e) => e.field === 'title'));
  const good = await runValidate(blogSchema, { title: 'Hello world', content: 'Body', extra: 'kept' });
  assert.equal(good.status, 200);
  assert.equal(good.req.body.extra, 'kept'); // form-data extras pass through
});

test('id params and ratings are validated/coerced', async () => {
  assert.equal((await runValidate(idParam(), { id: 'not-an-id' }, 'params')).status, 400);
  assert.equal((await runValidate(idParam(), { id: '507f1f77bcf86cd799439011' }, 'params')).status, 200);
  const review = await runValidate(reviewSchema, { rating: '5' });
  assert.equal(review.status, 200);
  assert.equal(review.req.body.rating, 5);
  assert.equal((await runValidate(reviewSchema, { rating: 9 })).status, 400);
});

test('event schema matches real form fields', async () => {
  const ok = await runValidate(createEventSchema, {
    title: 'Kathmandu Tech Meetup', description: 'A meetup for builders in Kathmandu.',
    category: 'Technology', startDate: '2027-01-10', startTime: '10:00',
    venueType: 'physical', venueName: 'Hall', totalCapacity: '100',
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.req.body.totalCapacity, 100);
  assert.equal((await runValidate(createEventSchema, { title: 'x' })).status, 400);
});

test('organizer schema rejects short descriptions and bad types', async () => {
  const bad = await runValidate(organizerRequestSchema, {
    organizationName: 'Acme', organizationType: 'company', description: 'short',
    previousExperience: 'x', expectedEventsPerMonth: 2,
  });
  assert.equal(bad.status, 400);
});

test('no secret/signature/token/password logging anywhere in source', () => {
  const dirs = ['controller', 'utils', 'routes', 'config', 'middleware'];
  const files = dirs.flatMap((d) => readdirSync(new URL(`../${d}`, import.meta.url)).map((f) => `${d}/${f}`));
  files.push('server.js');
  for (const f of files) {
    const src = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    for (const line of src.split('\n')) {
      if (/console\.(log|error|warn|info)/.test(line)) {
        // Env-var *names* (GOOGLE_CLIENT_SECRET missing) are fine; values are not.
        const scrubbed = line.replace(/[A-Z][A-Z0-9_]*(_SECRET|_KEY|_TOKEN|_PASSWORD)\b/g, 'ENV_NAME');
        assert.doesNotMatch(scrubbed, /secret|signature|password|token|payload|req\.body|req\.query/i, `${f}: ${line.trim()}`);
      }
    }
    assert.doesNotMatch(src, /error: error\.message/, `${f} leaks error.message`);
  }
});

test('blog/community uploads use their own Cloudinary folders', () => {
  const cloudinary = readFileSync(new URL('../config/cloudinary.js', import.meta.url), 'utf8');
  for (const folder of ['events', 'products', 'venues', 'avatars', 'blogs', 'community']) {
    assert.match(cloudinary, new RegExp(`eventqueue/${folder}`));
  }
  const blogRoutes = readFileSync(new URL('../routes/blogRoutes.js', import.meta.url), 'utf8');
  assert.match(blogRoutes, /uploadBlogImage/);
  assert.doesNotMatch(blogRoutes, /uploadEventImage/);
  const communityRoutes = readFileSync(new URL('../routes/communityRoutes.js', import.meta.url), 'utf8');
  assert.match(communityRoutes, /uploadCommunityImage/);
  assert.doesNotMatch(communityRoutes, /uploadEventImage/);
});

test('specific routes are registered before param routes', () => {
  const product = readFileSync(new URL('../routes/productRoutes.js', import.meta.url), 'utf8');
  assert.ok(product.indexOf("'/admin/all'") < product.indexOf("router.get('/:id'"));
  const venue = readFileSync(new URL('../routes/venueRoutes.js', import.meta.url), 'utf8');
  assert.ok(venue.indexOf("'/admin/all'") < venue.indexOf("router.get('/:id'"));
  const blog = readFileSync(new URL('../routes/blogRoutes.js', import.meta.url), 'utf8');
  assert.ok(blog.indexOf("'/my/blogs'") < blog.indexOf("router.get('/:slug'"));
});
