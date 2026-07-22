/**
 * timeFormat - v24 lot C2.1
 *
 * Time formatting helpers. Distinct from the legacy msecToHhMmSs because
 * we want format variations (short / long / duration) and a single import
 * point for v24 components.
 */

/**
 * Format msec as MM:SS or HH:MM:SS (auto-detected).
 * Used for timecode display in lists.
 */
export const formatTimecode = (msec) => {
    if (typeof msec !== "number" || !isFinite(msec) || msec < 0) return "00:00"
    const totalSec = Math.floor(msec / 1000)
    const h = Math.floor(totalSec / 3600)
    const m = Math.floor((totalSec % 3600) / 60)
    const s = totalSec % 60
    const pad = (n) => n.toString().padStart(2, "0")
    if (h > 0) return `${pad(h)}:${pad(m)}:${pad(s)}`
    return `${pad(m)}:${pad(s)}`
}

/**
 * Format a duration in msec as "X min YY" or "X min" or "YYs".
 * Used for chapter duration, speaker total speaking time, etc.
 */
export const formatDuration = (msec) => {
    if (typeof msec !== "number" || !isFinite(msec) || msec < 0) return ""
    const totalSec = Math.round(msec / 1000)
    if (totalSec < 60) return `${totalSec}s`
    const m = Math.floor(totalSec / 60)
    const s = totalSec % 60
    if (s === 0) return `${m} min`
    return `${m} min ${s.toString().padStart(2, "0")}`
}

/**
 * Format a range "MM:SS – MM:SS · X min YY" for tooltips on timeline periods.
 */
export const formatPeriodLabel = (startMsec, endMsec) => {
    const start = formatTimecode(startMsec)
    const end = formatTimecode(endMsec)
    const dur = formatDuration(endMsec - startMsec)
    return dur ? `${start} – ${end} · ${dur}` : `${start} – ${end}`
}

export default {
    formatTimecode,
    formatDuration,
    formatPeriodLabel,
}
