/**
 * fetchJsonSafe - v24 lot C4.2
 *
 * Wrapper around fetch() that returns a parsed JSON object or null on
 * any failure (network error, non-2xx response, malformed JSON, timeout).
 * Never throws.
 *
 * Designed for the many places in the player that load JSON resources
 * (playlist.json, countries.json, faces.json, intros, etc.) and that
 * currently use bare fetch().then(r => r.json()) - which throws on
 * non-2xx responses and on malformed JSON, often without proper handling.
 *
 * Options:
 *   - timeoutMs (default 8000): aborts the request after this delay
 *   - retries (default 0): number of retry attempts on network errors
 *   - retryDelayMs (default 500): delay between retries
 *   - label: identifier used in console warnings (e.g. "playlist.json")
 *
 * Returns:
 *   - the parsed JSON value on success
 *   - null on any failure (and console.warn with context)
 *
 * Usage:
 *   const json = await fetchJsonSafe(url, { label: "playlist", retries: 1 })
 *   if (!json) {
 *       // fallback UI, no crash
 *       return
 *   }
 */

const DEFAULT_TIMEOUT_MS = 8000

const fetchJsonSafe = async (url, opts = {}) => {
    if (!url || typeof url !== "string") {
        if (opts.label) console.warn(`[fetchJsonSafe] no URL provided for "${opts.label}"`)
        return null
    }

    const {
        timeoutMs = DEFAULT_TIMEOUT_MS,
        retries = 0,
        retryDelayMs = 500,
        label = url,
        signal: externalSignal,
    } = opts

    let lastError = null
    let attempt = 0
    const maxAttempts = retries + 1

    while (attempt < maxAttempts) {
        attempt++

        /* Build an AbortController for the timeout. If the caller provided
           a signal, abort our internal one when theirs aborts. */
        const ctrl = new AbortController()
        const timeoutId = setTimeout(() => ctrl.abort(), timeoutMs)
        let externalListener = null
        if (externalSignal) {
            externalListener = () => ctrl.abort()
            externalSignal.addEventListener("abort", externalListener)
        }

        try {
            const response = await fetch(url, { signal: ctrl.signal })
            clearTimeout(timeoutId)
            if (externalListener) externalSignal.removeEventListener("abort", externalListener)

            if (!response.ok) {
                lastError = new Error(`HTTP ${response.status} ${response.statusText}`)
                /* 4xx errors won't be fixed by retrying. 5xx might. */
                if (response.status >= 400 && response.status < 500) break
            } else {
                const text = await response.text()
                if (!text || text.trim() === "") {
                    /* Empty body: treat as null, not as error. */
                    return null
                }
                try {
                    return JSON.parse(text)
                } catch (parseErr) {
                    lastError = new Error(`Malformed JSON: ${parseErr.message}`)
                    /* Don't retry on malformed JSON, the server isn't going
                       to suddenly return valid JSON next time. */
                    break
                }
            }
        } catch (err) {
            clearTimeout(timeoutId)
            if (externalListener) externalSignal.removeEventListener("abort", externalListener)
            lastError = err
            if (err.name === "AbortError" && externalSignal && externalSignal.aborted) {
                /* The external caller aborted us; don't retry. */
                break
            }
        }

        if (attempt < maxAttempts) {
            await new Promise(r => setTimeout(r, retryDelayMs))
        }
    }

    console.warn(`[fetchJsonSafe] Failed to load "${label}" (${url}) after ${attempt} attempt(s):`, lastError && lastError.message || lastError)
    return null
}

export default fetchJsonSafe
export { fetchJsonSafe }
