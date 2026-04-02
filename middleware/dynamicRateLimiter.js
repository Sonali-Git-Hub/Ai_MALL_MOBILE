import Settings from "../models/Settings.js";
import logger from "../utils/logger.js";

const WINDOW_SIZE_IN_SECONDS = 60;
const MAX_WINDOW_REQUEST_COUNT = 1000; // Fallback default
const SYNC_INTERVAL_MS = 60000; // 1 minute

// Local Cache
let requestCount = 0;
let lastReset = Date.now();
let cachedLimit = MAX_WINDOW_REQUEST_COUNT;
let isFirstSync = true;

// Background sync to fetch limit from DB without blocking requests
const syncSettings = async () => {
    try {
        const settings = await Settings.findOne();
        if (settings && settings.globalRateLimit) {
            const oldLimit = cachedLimit;
            cachedLimit = settings.globalRateLimit;
            
            if (isFirstSync || oldLimit !== cachedLimit) {
                logger.info(`[RateLimiter] Limit synchronized: ${cachedLimit} req/min`);
                isFirstSync = false;
            }
        }
    } catch (err) {
        if (isFirstSync) {
            logger.warn(`[RateLimiter] Database unreachable for initial sync, using default: ${cachedLimit}`);
            isFirstSync = false;
        }
    }
};

// Start background sync immediately and then periodically
syncSettings();
setInterval(syncSettings, SYNC_INTERVAL_MS);

export const dynamicRateLimiter = (req, res, next) => {
    const now = Date.now();

    // Reset window if needed
    if (now - lastReset > WINDOW_SIZE_IN_SECONDS * 1000) {
        requestCount = 0;
        lastReset = now;
        // Optimization: Background sync already handles the limit update,
        // no need to await it here and block traffic.
    }

    if (requestCount >= cachedLimit) {
        logger.warn(`[RateLimiter] Global limit reached: ${cachedLimit}. Blocking request from ${req.ip}`);
        return res.status(429).json({
            error: "Too Many Requests",
            message: `Global rate limit exceeded. Please try again later. Limit: ${cachedLimit} req/min`
        });
    }

    requestCount++;

    // Add headers so client knows
    res.setHeader('X-RateLimit-Limit', cachedLimit);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, cachedLimit - requestCount));

    next();
};

export const updateRateLimit = (newLimit) => {
    cachedLimit = newLimit;
};

