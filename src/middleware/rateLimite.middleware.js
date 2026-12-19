import { rateLimit } from "express-rate-limit";

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes

  limit: 5, // Maximum 10 requests

  message: {
    success: false,
    message: "Too many requests. Please try again after 15 minutes.",
  },

  standardHeaders: "draft-8",
  legacyHeaders: false,
});

export default authLimiter;
