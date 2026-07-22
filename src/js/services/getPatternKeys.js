/**
 * getPatternKeys - v24 lot C2.1.4
 *
 * Iterates JSON keys matching a prefix pattern (e.g. "intro_") and returns
 * an object mapping the language code to the value.
 *
 * CHANGES IN C2.1.4 (fix for disclaimer language bug)
 *   The previous implementation took the last segment after split("_") as
 *   the "code". That worked for keys like "intro_fr" (code "fr") but broke
 *   for keys like "intro_fr.md" (code "fr.md"), and for any uppercase
 *   variants. Both shapes are now normalized:
 *     "intro_fr"      -> "fr"
 *     "intro_fr.md"   -> "fr"
 *     "intro_FR"      -> "fr"
 *     "intro_zh-tw"   -> "zh-tw"
 *
 *   The normalization:
 *     - Take last segment after "_"
 *     - Strip any file extension (everything after the last dot)
 *     - Lowercase
 */
const getPatternKeys = (pattern, json) => {
    if (json === undefined || json === null) return {}
    const obj = {}
    for (const key of Object.keys(json)) {
        if (!key.startsWith(pattern)) continue
        let code = key.split("_").slice(-1)[0]
        /* Strip file extension if present (e.g. "fr.md" -> "fr") */
        const dotIdx = code.lastIndexOf(".")
        if (dotIdx > 0) code = code.slice(0, dotIdx)
        /* Lowercase for case-insensitive lookup */
        code = code.toLowerCase()
        if (code) obj[code] = json[key]
    }
    return obj
}

export default getPatternKeys
