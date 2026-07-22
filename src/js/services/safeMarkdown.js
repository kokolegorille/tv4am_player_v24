/**
 * safeMarkdown - v24 lot C8 (security hardening)
 *
 * Centralized, XSS-safe replacement for the scattered
 *   dangerouslySetInnerHTML={{ __html: marked.parse(content) }}
 * calls across the codebase.
 *
 * THE PROBLEM
 *   marked >= v5 no longer sanitizes output (the `sanitize` option was
 *   removed). The project uses marked v16. Every place that did
 *   marked.parse(userContent) and injected it via dangerouslySetInnerHTML
 *   was a potential stored/blind XSS vector - especially for content that
 *   can originate from outside (live overlays pushed by the régie,
 *   transcription text over WebSocket, speaker bios from JSON).
 *
 * THE FIX
 *   Parse markdown, then sanitize the resulting HTML before it ever
 *   reaches the DOM. We use DOMPurify when available (recommended, add it
 *   to package.json: `npm i dompurify`). If DOMPurify is not present, we
 *   fall back to a conservative built-in sanitizer that strips script,
 *   event handlers, javascript: URIs, and dangerous tags. The fallback is
 *   intentionally strict (better to under-render than to allow injection).
 *
 * USAGE
 *   import { renderMarkdown } from "../services/safeMarkdown"
 *   <div dangerouslySetInnerHTML={renderMarkdown(content)} />
 *
 *   // renderMarkdown returns { __html: "<sanitized html>" } directly, so
 *   // it slots into dangerouslySetInnerHTML with no extra wrapping.
 */

import { marked } from "marked"

/* Try to load DOMPurify if it's installed. Wrapped so the bundle doesn't
   break if it's absent. */
let DOMPurify = null
try {
    // eslint-disable-next-line global-require
    DOMPurify = require("dompurify")
    /* Some bundlers wrap the default export. */
    if (DOMPurify && DOMPurify.default) DOMPurify = DOMPurify.default
} catch (_) {
    DOMPurify = null
}

/* Configure marked once: GFM, no mangling, no header IDs (not needed and
   reduces surface). */
let markedConfigured = false
const configureMarked = () => {
    if (markedConfigured) return
    try {
        marked.setOptions({
            gfm: true,
            breaks: true,
            headerIds: false,
            mangle: false,
        })
    } catch (_) { /* older/newer marked may not accept all opts */ }
    markedConfigured = true
}

/**
 * Conservative fallback sanitizer used only when DOMPurify is unavailable.
 * Operates on an HTML string. Not as battle-tested as DOMPurify, but
 * removes the main XSS vectors.
 */
const fallbackSanitize = (html) => {
    if (typeof html !== "string" || !html) return ""

    let out = html

    /* Remove script/style/iframe/object/embed/link/meta blocks entirely. */
    out = out.replace(/<\s*(script|style|iframe|object|embed|link|meta|base|form)[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    /* Remove self-closing / unclosed dangerous tags. */
    out = out.replace(/<\s*(script|style|iframe|object|embed|link|meta|base|form)\b[^>]*>/gi, "")

    /* Strip inline event handlers: onclick=, onerror=, onload=, etc. */
    out = out.replace(/\son\w+\s*=\s*"[^"]*"/gi, "")
    out = out.replace(/\son\w+\s*=\s*'[^']*'/gi, "")
    out = out.replace(/\son\w+\s*=\s*[^\s>]+/gi, "")

    /* Neutralize javascript: and data: URIs in href/src. */
    out = out.replace(/\s(href|src)\s*=\s*"(\s*javascript:|\s*data:(?!image\/))[^"]*"/gi, ' $1="#"')
    out = out.replace(/\s(href|src)\s*=\s*'(\s*javascript:|\s*data:(?!image\/))[^']*'/gi, " $1='#'")

    /* Remove style attributes (can carry expression()/url() vectors). */
    out = out.replace(/\sstyle\s*=\s*"[^"]*"/gi, "")
    out = out.replace(/\sstyle\s*=\s*'[^']*'/gi, "")

    return out
}

const sanitize = (html) => {
    if (DOMPurify && typeof DOMPurify.sanitize === "function") {
        return DOMPurify.sanitize(html, {
            USE_PROFILES: { html: true },
            ADD_ATTR: ["target", "rel"],
        })
    }
    return fallbackSanitize(html)
}

/**
 * Parse markdown and sanitize. Returns a string of safe HTML.
 */
export const markdownToSafeHtml = (content) => {
    if (content == null) return ""
    configureMarked()
    let raw
    try {
        raw = marked.parse(String(content))
    } catch (_) {
        /* If markdown parsing fails, escape the content as plain text. */
        raw = String(content)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
    }
    return sanitize(raw)
}

/**
 * Convenience helper that returns the object shape expected by
 * dangerouslySetInnerHTML directly.
 */
export const renderMarkdown = (content) => ({ __html: markdownToSafeHtml(content) })

/**
 * Sanitize already-HTML content (no markdown parsing). For cases where the
 * input is HTML, e.g. i18n strings containing markup.
 */
export const sanitizeHtml = (html) => sanitize(typeof html === "string" ? html : "")

export const renderHtml = (html) => ({ __html: sanitizeHtml(html) })

export default { markdownToSafeHtml, renderMarkdown, sanitizeHtml, renderHtml }
