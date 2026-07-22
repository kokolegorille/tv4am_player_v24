/**
 * logger - v24 lot C8
 *
 * Lightweight logging wrapper so production builds don't spam the console
 * (169 raw console.* calls were present across the codebase). Logs are
 * gated behind a debug flag.
 *
 * Enabling debug (any of):
 *   - window.__TV4AM_DEBUG__ = true   (runtime toggle, handy in prod to
 *                                      diagnose a live incident)
 *   - localStorage "tv4am:debug" = "1"
 *   - build-time: process.env.NODE_ENV !== "production" (dev shows logs)
 *
 * Usage:
 *   import logger from "../services/logger"
 *   logger.log("camera switch", id)
 *   logger.warn("missing track")
 *   logger.error("socket failed", err)   // errors ALWAYS shown
 *
 * Rationale: warnings/errors that matter for ops stay visible; the noisy
 * info logs disappear unless explicitly enabled.
 */

const isDebugEnabled = () => {
    try {
        if (typeof window !== "undefined") {
            if (window.__TV4AM_DEBUG__ === true) return true
            if (typeof window.localStorage !== "undefined") {
                if (window.localStorage.getItem("tv4am:debug") === "1") return true
            }
        }
    } catch (_) { /* localStorage may throw in some embed sandboxes */ }

    try {
        if (typeof process !== "undefined" &&
            process.env &&
            process.env.NODE_ENV !== "production") {
            return true
        }
    } catch (_) { /* no process in browser */ }

    return false
}

const logger = {
    log: (...args) => {
        if (isDebugEnabled()) {
            // eslint-disable-next-line no-console
            console.log("[tv4am]", ...args)
        }
    },
    info: (...args) => {
        if (isDebugEnabled()) {
            // eslint-disable-next-line no-console
            console.info("[tv4am]", ...args)
        }
    },
    warn: (...args) => {
        /* Warnings shown only in debug to avoid noise, but kept distinct. */
        if (isDebugEnabled()) {
            // eslint-disable-next-line no-console
            console.warn("[tv4am]", ...args)
        }
    },
    /* Errors are ALWAYS shown - they matter for production diagnostics. */
    error: (...args) => {
        // eslint-disable-next-line no-console
        console.error("[tv4am]", ...args)
    },
}

export default logger
export { logger, isDebugEnabled }
