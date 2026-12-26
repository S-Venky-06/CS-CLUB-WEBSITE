import type { Request } from "express";
import rateLimit from "express-rate-limit";
import { verifyToken } from "../utils/index.js";

const tooMany = (message: string) => ({ success: false, message, data: null });

function signedInEmail(req: Request): string | null {
  const header = req.headers.authorization;
  return header?.startsWith("Bearer ") ? verifyToken(header.slice(7))?.email.toLowerCase() ?? null : null;
}

/**
 * A whole campus can share one public IP address, so signed-in people are counted by
 * account and the per-address limit only has to stop abuse.
 */
export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: (req) => (signedInEmail(req) ? 400 : 1000),
  keyGenerator: (req) => signedInEmail(req) ?? req.ip ?? "unknown",
  skip: (req) => {
    const path = req.path.toLowerCase();
    return path === "/api/v1/health" || path.startsWith("/api/v1/webhooks");
  },
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: tooMany("Too many requests. Please try again in a few minutes."),
});

/** Applies to signing in only. Checking an existing session must never lock anyone out. */
export const signInRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: tooMany("Too many sign-in attempts. Please try again in a minute."),
});
