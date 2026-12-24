import rateLimit from 'express-rate-limit';
import { errorBody } from './errorHandler.js';

// Rate limits beyond auth: payments and user-generated writes are the
// abuse-prone surfaces (spam, card testing, upload flooding). Limits are
// generous for real users and only bite scripted abuse. Same error shape
// as the rest of the API.
const make = (limit, windowMs = 15 * 60 * 1000) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: errorBody('Too many requests, please try again later.'),
  });

export const authLimiter = make(100);
export const paymentLimiter = make(30);
export const writeLimiter = make(120);
export const uploadLimiter = make(40);
export const chatLimiter = make(300, 5 * 60 * 1000);
