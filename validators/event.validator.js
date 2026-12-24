import { z } from 'zod';

// Matches the real Event model / CreateEvent form fields (title, startDate,
// startTime, venueType...). The previous schema validated date/time/location/
// price/capacity - fields the API does not use - and was never applied.
// Extra form-data fields pass through; protected fields (isApproved,
// isFeatured, organizer, attendees...) are stripped in the controller.

const optionalText = (max) => z.string().trim().max(max).optional();

export const createEventSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(200),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(10000),
  shortDescription: optionalText(500),
  category: z.string().trim().min(1, 'Category is required').max(80),
  startDate: z.string().refine((d) => !Number.isNaN(Date.parse(d)), 'Please enter a valid start date'),
  endDate: z.string().refine((d) => d === '' || !Number.isNaN(Date.parse(d)), 'Please enter a valid end date').optional(),
  startTime: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter a valid time (HH:MM)'),
  endTime: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter a valid time (HH:MM)').optional().or(z.literal('')),
  venueType: z.enum(['physical', 'online', 'hybrid']).optional(),
  venueName: optionalText(200),
  onlineLink: optionalText(500),
  totalCapacity: z.coerce.number().int().min(1).max(1000000).optional(),
  ageRestriction: optionalText(50),
  refundPolicy: optionalText(2000),
  contactEmail: z.string().trim().email('Please enter a valid contact email').optional().or(z.literal('')),
  contactPhone: optionalText(30),
});

export const updateEventSchema = createEventSchema.partial();
