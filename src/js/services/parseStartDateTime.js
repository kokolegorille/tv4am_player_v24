/**
 * parseStartDateTime - v24 lot C7 (timezone support added in C7.4)
 *
 * Parses an element's start date/time into an ABSOLUTE timestamp (ms since
 * epoch) usable for the upcoming countdown. The countdown then naturally
 * shows the correct remaining time on every viewer's clock, anywhere in
 * the world, because a timestamp is an absolute instant.
 *
 * Priority cascade (first match wins):
 *
 *   1. element.start_at  (ISO 8601, RECOMMENDED for worldwide events)
 *        "2026-06-20T14:00:00+02:00"   -> absolute instant, timezone-safe
 *        "2026-06-20T14:00:00Z"        -> UTC
 *      JavaScript's Date parser handles the offset, so the countdown ends
 *      at the same real-world moment for everyone.
 *
 *   2. PL_Date + PL_Hour + PL_Timezone
 *        PL_Date:     "20/06/2026"
 *        PL_Hour:     "14:00-16:00"   (start time before the dash)
 *        PL_Timezone: "+02:00"        (offset of the EVENT's location)
 *      We build an ISO string from these and parse it as an absolute instant.
 *      Use this when you keep the existing PL_ fields but need worldwide
 *      correctness. PL_Timezone is the offset where the event takes place
 *      (e.g. "+02:00" for Geneva in summer, "+02:00" for Cairo, "-05:00"
 *      for New York in winter, "+00:00"/"Z" for UTC).
 *
 *   3. PL_Date + PL_Hour  (NO timezone)
 *        Interpreted in the VIEWER's local timezone (legacy behavior).
 *        Fine for single-timezone audiences; for worldwide events prefer
 *        option 1 or 2 so everyone counts down to the same instant.
 *
 * Returns a timestamp in ms, or null if nothing parseable.
 */

/** Parse "HH:MM" / "HHhMM" / "HH:MM-HH:MM" -> {h, min} of the START time. */
const parseHour = (plHour) => {
    if (!plHour || typeof plHour !== "string") return { h: 0, min: 0 }
    const startPart = plHour.split("-")[0].trim()
    const m = startPart.match(/^(\d{1,2})[:hH](\d{1,2})/)
    if (!m) {
        const hOnly = startPart.match(/^(\d{1,2})$/)
        if (hOnly) return { h: parseInt(hOnly[1], 10), min: 0 }
        return { h: 0, min: 0 }
    }
    return { h: parseInt(m[1], 10), min: parseInt(m[2], 10) }
}

/** Parse "DD/MM/YYYY" (also tolerates "DD-MM-YYYY" and "YYYY-MM-DD"). */
const parseDate = (plDate) => {
    if (!plDate || typeof plDate !== "string") return null
    const s = plDate.trim()
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
    if (m) return { y: +m[1], mo: +m[2], d: +m[3] }
    m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
    if (m) return { y: +m[3], mo: +m[2], d: +m[1] }
    return null
}

/**
 * Normalize a timezone string into an ISO offset suffix.
 * Accepts:
 *   "+02:00", "-05:00"          -> returned as-is
 *   "+0200", "-0500"            -> "+02:00" / "-05:00"
 *   "+2", "2"                   -> "+02:00"
 *   "Z", "UTC", "GMT", "+00:00" -> "Z"
 *   ""/null/garbage             -> null (means: no usable tz)
 */
const normalizeTimezone = (tz) => {
    if (tz == null) return null
    const s = String(tz).trim()
    if (s === "") return null

    if (/^(Z|UTC|GMT)$/i.test(s)) return "Z"

    /* +HH:MM or -HH:MM */
    let m = s.match(/^([+-])(\d{2}):(\d{2})$/)
    if (m) {
        if (m[2] === "00" && m[3] === "00") return "Z"
        return `${m[1]}${m[2]}:${m[3]}`
    }
    /* +HHMM or -HHMM */
    m = s.match(/^([+-])(\d{2})(\d{2})$/)
    if (m) {
        if (m[2] === "00" && m[3] === "00") return "Z"
        return `${m[1]}${m[2]}:${m[3]}`
    }
    /* +H or +HH or bare number (assume hours) */
    m = s.match(/^([+-]?)(\d{1,2})$/)
    if (m) {
        const sign = m[1] === "-" ? "-" : "+"
        const hh = String(parseInt(m[2], 10)).padStart(2, "0")
        if (hh === "00") return "Z"
        return `${sign}${hh}:00`
    }
    return null
}

/** Build an ISO 8601 string from parts + offset, e.g. 2026-06-20T14:00:00+02:00 */
const buildIso = (date, h, min, offset) => {
    const p = (n) => String(n).padStart(2, "0")
    const base = `${date.y}-${p(date.mo)}-${p(date.d)}T${p(h)}:${p(min)}:00`
    return offset === "Z" ? `${base}Z` : `${base}${offset}`
}

/**
 * Main export. Returns absolute timestamp (ms) or null.
 */
export const parseStartDateTime = (element) => {
    if (!element || typeof element !== "object") return null

    /* 1. Explicit ISO start_at (already absolute - timezone-safe). */
    if (typeof element.start_at === "string" && element.start_at.trim()) {
        const t = new Date(element.start_at).getTime()
        if (!Number.isNaN(t)) return t
    }

    const date = parseDate(element.PL_Date)
    if (!date) return null
    const { h, min } = parseHour(element.PL_Hour)

    /* 2. PL_Date + PL_Hour + PL_Timezone -> absolute instant. */
    const tz = normalizeTimezone(element.PL_Timezone)
    if (tz) {
        const iso = buildIso(date, h, min, tz)
        const t = new Date(iso).getTime()
        if (!Number.isNaN(t)) return t
    }

    /* 3. No timezone -> interpret in the VIEWER's local time (legacy). */
    const ts = new Date(date.y, date.mo - 1, date.d, h, min, 0, 0).getTime()
    return Number.isNaN(ts) ? null : ts
}

export default parseStartDateTime
