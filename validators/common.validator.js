import { z } from 'zod';

// Shared building blocks. Schemas are intentionally permissive about extra
// fields (form-data sends many), but strict about the fields that matter:
// types, lengths, and enums. Protected fields (role/status/isApproved…)
// are stripped in controllers, never trusted from the client.

export const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid identifier');

export const idParam = (name = 'id') => z.object({ [name]: objectId });

export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).max(10000).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

const text = (min, max, label) =>
  z.string().trim().min(min, `${label} is too short`).max(max, `${label} is too long`);

export const contentBody = (max = 5000) =>
  z.object({ content: text(1, max, 'Content') });

export const blogSchema = z.object({
  title: text(5, 200, 'Title'),
  content: text(1, 50000, 'Content'),
  excerpt: z.string().trim().max(500).optional(),
  category: z.string().trim().max(60).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
});

export const blogUpdateSchema = blogSchema.partial();

export const communitySchema = z.object({
  name: text(3, 100, 'Name'),
  description: text(1, 2000, 'Description'),
  category: z.string().trim().max(60).optional(),
  privacy: z.enum(['public', 'private']).optional(),
});

export const communityUpdateSchema = communitySchema.partial();

export const moderatorSchema = z.object({
  userId: objectId,
  action: z.enum(['add', 'remove']),
});

export const reactionSchema = z.object({
  emoji: z.string().trim().min(1).max(16),
});

export const markReadSchema = z.object({
  messageIds: z.array(objectId).max(500).optional(),
});

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Rating must be 1–5').max(5, 'Rating must be 1–5'),
  title: z.string().trim().max(120).optional(),
  comment: z.string().trim().max(2000).optional(),
});

export const refundRequestSchema = z.object({
  eventId: objectId.optional(),
  attendeeEntryId: z.string().trim().max(64).optional(),
  reason: text(1, 1000, 'Reason'),
});

export const organizerRequestSchema = z.object({
  organizationName: text(2, 150, 'Organization name'),
  organizationType: z.enum(['individual', 'company', 'nonprofit', 'government', 'educational']),
  description: text(50, 5000, 'Description'),
  previousExperience: text(1, 5000, 'Previous experience'),
  expectedEventsPerMonth: z.coerce.number().int().min(1).max(1000),
  website: z.string().trim().max(300).optional(),
});

export const roleSchema = z.object({
  role: z.enum(['user', 'organizer', 'admin']),
});

export const orderStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded']).optional(),
  trackingNumber: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const paymentMethodSchema = z.object({
  paymentMethod: z.enum(['esewa', 'khalti']).optional(),
});

export const eventPaymentSchema = paymentMethodSchema.extend({
  quantity: z.coerce.number().int().min(1).max(50).optional(),
  ticketType: z.string().trim().max(100).optional(),
});

export const orderPaymentSchema = paymentMethodSchema.extend({
  items: z.array(z.object({}).passthrough()).min(1, 'At least one item is required').max(100),
});

export const khaltiVerifySchema = z.object({
  pidx: z.string().trim().min(1).max(200),
  type: z.string().trim().max(40).optional(),
});

export const profileSchema = z.object({
  fullName: text(2, 80, 'Full name').optional(),
  phoneNumber: z.string().trim().regex(/^\+?[0-9]{7,15}$/, 'Please enter a valid phone number').optional(),
});
