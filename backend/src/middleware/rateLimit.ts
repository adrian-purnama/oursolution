import { rateLimit } from "express-rate-limit";
import { ApiResponseDto } from "../dto/apiResponse.dto";

const WINDOW_MS = 15 * 60 * 1000;

function limiter(limit: number) {
  return rateLimit({
    windowMs: WINDOW_MS,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        message: "Too many requests, please try again later",
        data: null,
      } satisfies ApiResponseDto);
    },
  });
}

// Per-IP, in memory. Multi-instance deployments need a shared store (e.g. Redis).

/** Sends email, so it is the tightest. */
export const otpRateLimit = limiter(5);
/** Login, register and reset-password attempts. */
export const credentialRateLimit = limiter(20);
/**
 * Changes to a deployment. The real limits are per customer and stored
 * (deployment.rules.ts); this only keeps a script from hammering the route.
 */
export const deploymentRateLimit = limiter(60);
/**
 * Checking website addresses while typing, each of which may ask
 * Cloudflare. Its own count, so typing never uses up changes.
 */
export const addressCheckRateLimit = limiter(150);
/** Searching domain names, each of which may ask Hostinger (90 a minute). */
export const domainSearchRateLimit = limiter(60);
/** Changes to email and mailboxes, each of which asks Faivelo. */
export const emailRateLimit = limiter(60);
/** Making a quotation's PDF, or answering one, from its public link. */
export const quotationRateLimit = limiter(60);
/** Redeeming codes: low, so codes cannot be found by trying many. */
export const redeemRateLimit = limiter(10);
