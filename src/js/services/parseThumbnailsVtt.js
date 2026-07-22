/**
 * parseThumbnailsVtt - v24 lot C2.1
 *
 * Parse a WebVTT thumbnails sprite file and return a list of cues with:
 *   - begin (ms), end (ms)
 *   - spriteUrl (absolute, resolved against the VTT URL)
 *   - x, y, w, h (sprite coordinates)
 *
 * Example VTT cue:
 *   00:00:20.000 --> 00:00:40.000
 *   BOM_2024_1080.jpg#xywh=160,0,160,90
 *
 * Output entry:
 *   { begin: 20000, end: 40000,
 *     spriteUrl: "https://.../BOM_2024_1080.jpg",
 *     x: 160, y: 0, w: 160, h: 90 }
 *
 * Implementation note:
 *   We don't depend on the webvtt-parser package here because the format is
 *   minimal and well-defined; a tiny line parser is enough and lets us keep
 *   the access to the cue payload (the sprite URL + xywh).
 */

const TIME_RE = /^(\d{2}):(\d{2}):(\d{2})\.(\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2})\.(\d{3})/
const XYWH_RE = /^([^#]+)#xywh=(\d+),(\d+),(\d+),(\d+)\s*$/

const hmsToMsec = (h, m, s, ms) =>
    (parseInt(h, 10) * 3600 + parseInt(m, 10) * 60 + parseInt(s, 10)) * 1000 + parseInt(ms, 10)

/**
 * Resolve a relative URL against a base.
 * Examples:
 *   resolveUrl("https://x.com/dir/a.vtt", "image.jpg") -> "https://x.com/dir/image.jpg"
 *   resolveUrl("https://x.com/dir/a.vtt", "/abs/b.jpg") -> "https://x.com/abs/b.jpg"
 *   resolveUrl("https://x.com/dir/a.vtt", "https://y/c.jpg") -> "https://y/c.jpg"
 */
const resolveUrl = (baseUrl, relative) => {
    try {
        return new URL(relative, baseUrl).toString()
    } catch (_) {
        return relative
    }
}

/**
 * Parse the VTT text into an array of thumbnail cues.
 */
const parseVttText = (text, baseUrl) => {
    const cues = []
    const lines = text.replace(/\r/g, "").split("\n")

    let i = 0
    /* skip WEBVTT header and any styling/region blocks until first time cue */
    while (i < lines.length && !TIME_RE.test(lines[i])) i++

    while (i < lines.length) {
        const m = lines[i].match(TIME_RE)
        if (!m) { i++; continue }
        const begin = hmsToMsec(m[1], m[2], m[3], m[4])
        const end   = hmsToMsec(m[5], m[6], m[7], m[8])
        i++
        /* Payload is the next non-empty line */
        let payload = ""
        while (i < lines.length && lines[i] !== "") {
            payload = (payload ? payload + " " : "") + lines[i].trim()
            i++
        }
        const xm = payload.match(XYWH_RE)
        if (xm) {
            cues.push({
                begin,
                end,
                spriteUrl: resolveUrl(baseUrl, xm[1].trim()),
                x: parseInt(xm[2], 10),
                y: parseInt(xm[3], 10),
                w: parseInt(xm[4], 10),
                h: parseInt(xm[5], 10),
            })
        }
        /* skip blank line(s) */
        while (i < lines.length && lines[i] === "") i++
    }

    return cues
}

/**
 * Fetch and parse a VTT thumbnails file from its URL.
 * Returns a Promise<Array<cue>> or [] on any error.
 */
export const fetchThumbnailsVtt = (vttUrl) => {
    if (!vttUrl) return Promise.resolve([])
    return fetch(vttUrl)
        .then(r => r.ok ? r.text() : Promise.reject(new Error("VTT fetch failed")))
        .then(text => parseVttText(text, vttUrl))
        .catch(err => {
            console.warn("[parseThumbnailsVtt] fetch/parse failed:", err)
            return []
        })
}

/**
 * Find the thumbnail cue that contains the given timecode (in ms).
 * Returns the cue or undefined if none found.
 */
export const findThumbnailAt = (cues, timeMs) => {
    if (!Array.isArray(cues) || cues.length === 0) return undefined
    /* Linear scan is fine for typical track sizes (~hundreds of cues).
       Cues are usually sorted; we don't enforce it. */
    for (const cue of cues) {
        if (timeMs >= cue.begin && timeMs < cue.end) return cue
    }
    /* If timeMs is past the last cue's end, return the last cue (graceful) */
    const last = cues[cues.length - 1]
    if (last && timeMs >= last.begin) return last
    /* If timeMs is before the first cue, return the first cue */
    return cues[0]
}

/**
 * Pick the thumbnails track from an element's tracks array.
 * JWPlayer convention: kind === "thumbnails".
 * We also accept the absence of `kind` if the URL looks like a sprite VTT
 * (heuristic: filename contains "sprite" or "thumb").
 */
export const findThumbnailsTrack = (tracks) => {
    if (!Array.isArray(tracks)) return null
    /* First, prefer an explicit thumbnails track */
    const explicit = tracks.find(t => t && t.kind === "thumbnails" && t.file)
    if (explicit) return explicit
    /* Heuristic fallback */
    const guess = tracks.find(t => t && t.file && /sprite|thumb/i.test(t.file))
    return guess || null
}

export default {
    fetchThumbnailsVtt,
    findThumbnailAt,
    findThumbnailsTrack,
}
