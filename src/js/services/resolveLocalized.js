/**
 * resolveLocalized - v24 lot C1.3
 *
 * CHANGES IN LOT C1.3 (Interpretation B - validated)
 *   Two STRICTLY SEPARATE intro sources, never cascading into each other:
 *
 *   1. resolveIntroFile(introsRoot, lang, defaultLang)
 *        Generic event disclaimer. Reads ONLY from the playlist-root
 *        intros object (built from intro_<lang> keys at playlist root).
 *        Displayed in the DisclaimerBar (action bar).
 *        Does NOT look at currentElement.
 *
 *   2. resolveSessionIntroFile(currentElement, lang, defaultLang)
 *        Session-specific intro. Reads ONLY from currentElement.intro_file_<lang>.
 *        Displayed as a panel tab ("Intro").
 *        Does NOT look at the playlist root.
 *
 *   This separation means an event can have BOTH a permanent disclaimer
 *   (root) AND per-session intros (element) shown in different places,
 *   without one masking the other.
 *
 * Title/subtitle resolvers unchanged from C1.2 (strict, no cross-fallback).
 */

const STR = (v) => (typeof v === "string" ? v : "")

const findAnyLocalizedKey = (element, prefix) => {
    if (!element || typeof element !== "object") return ""
    const keys = Object.keys(element)
    const re = new RegExp(`^${prefix}_(.+)$`)
    for (const key of keys) {
        if (re.test(key)) {
            const v = element[key]
            if (typeof v === "string" && v.length > 0) return v
        }
    }
    return ""
}

export const resolveTitle = (element, lang, defaultLang) => {
    if (!element) return ""
    return STR(element[`title_${lang}`])
        || STR(element[`title_${defaultLang}`])
        || STR(element[`title_undefined`])
        || STR(element.title)
        || findAnyLocalizedKey(element, "title")
        || ""
}

export const resolveSubtitle = (element, lang, defaultLang) => {
    if (!element) return ""
    return STR(element[`PL_Desc_${lang}`])
        || STR(element[`PL_Desc_${defaultLang}`])
        || findAnyLocalizedKey(element, "PL_Desc")
        || ""
}

export const resolveLocalizedField = (element, prefix, lang, defaultLang) => {
    if (!element) return ""
    return STR(element[`${prefix}_${lang}`])
        || STR(element[`${prefix}_${defaultLang}`])
        || STR(element[prefix])
        || findAnyLocalizedKey(element, prefix)
        || ""
}

export const resolveImage = (element, lang, defaultLang) => {
    if (!element) return ""
    return STR(element[`image_${lang}`])
        || STR(element[`image_${defaultLang}`])
        || STR(element.image)
        || findAnyLocalizedKey(element, "image")
        || ""
}

/**
 * GENERIC EVENT DISCLAIMER (DisclaimerBar in action bar).
 * Strictly reads from the playlist-root intros object.
 * introsRoot is the object built by getPatternKeys("intro_", playlistJson):
 *   { fr: "metadata/disclaimer-fr.md", en: "metadata/disclaimer-en.md", ... }
 *
 * Cascade: lang -> defaultLang -> any available -> "".
 * NEVER looks at currentElement.
 */
export const resolveIntroFile = (introsRoot, lang, defaultLang) => {
    if (!introsRoot || typeof introsRoot !== "object") return ""
    /* C2.1.3: normalize case. The user's module_variable may have
       defaultLang as "FR" (uppercase) while intro_* keys are lowercase.
       Without this normalization, defaultLang lookup misses and we fall
       back to the first available key, which can be the wrong language
       (e.g. IT switching to AR because intro_ar is declared first). */
    const lowerLang = (typeof lang === "string") ? lang.toLowerCase() : ""
    const lowerDefault = (typeof defaultLang === "string") ? defaultLang.toLowerCase() : ""

    if (lowerLang && STR(introsRoot[lowerLang])) return introsRoot[lowerLang]
    if (lowerDefault && STR(introsRoot[lowerDefault])) return introsRoot[lowerDefault]
    /* C2.1.3: explicit hard fallback to "fr" before random first-key, since
       most events in the platform are FR-first. Avoids surprising
       "switch to IT loads intro_ar.md" behavior. */
    if (STR(introsRoot["fr"])) return introsRoot["fr"]
    if (STR(introsRoot["en"])) return introsRoot["en"]
    /* any available language as last resort */
    const keys = Object.keys(introsRoot)
    for (const k of keys) {
        if (STR(introsRoot[k])) return introsRoot[k]
    }
    return ""
}

/**
 * SESSION-SPECIFIC INTRO (panel "Intro" tab).
 * Strictly reads from currentElement.intro_file_<lang>.
 *
 * Cascade: intro_file_<lang> -> intro_file_<defaultLang> -> intro_file (flat) -> "".
 * NEVER looks at the playlist root intros.
 */
export const resolveSessionIntroFile = (currentElement, lang, defaultLang) => {
    if (!currentElement) return ""
    return STR(currentElement[`intro_file_${lang}`])
        || STR(currentElement[`intro_file_${defaultLang}`])
        || STR(currentElement.intro_file)
        || ""
}

/* ========================================================================
   C3.1.1 — Camera file resolution
   ========================================================================
   Resolves the playable URL for a camera entry, with tolerance for both
   formats:
     - { "file": "..." }                              (recommended, single)
     - { "file_en": "...", "file_fr": "...", ... }    (multi-lang, like
       elements; useful when the user copy-pasted from element patterns
       even though one file is usually enough since the HLS manifest
       contains all audio tracks).

   Lookup order:
     1. camera.file (single, language-agnostic)
     2. camera.file_<currentLang>
     3. camera.file_<defaultLang>
     4. first available camera.file_* key
     5. "" (caller should treat as invalid)
   ======================================================================== */
export const pickCameraFile = (camera, language, defaultLang) => {
    if (!camera || typeof camera !== "object") return ""
    /* Accept both the raw object and a normalized one carrying .raw. */
    const raw = (camera.raw && typeof camera.raw === "object") ? camera.raw : camera

    if (STR(raw.file)) return raw.file

    const lowerLang = (typeof language === "string") ? language.toLowerCase() : ""
    if (lowerLang) {
        const v = raw[`file_${lowerLang}`]
        if (STR(v)) return v
    }

    const lowerDef = (typeof defaultLang === "string") ? defaultLang.toLowerCase() : ""
    if (lowerDef && lowerDef !== lowerLang) {
        const v = raw[`file_${lowerDef}`]
        if (STR(v)) return v
    }

    /* Last resort: first file_* found. */
    for (const k of Object.keys(raw)) {
        if (k.startsWith("file_") && STR(raw[k])) return raw[k]
    }
    return ""
}

export default {
    resolveTitle,
    resolveSubtitle,
    resolveLocalizedField,
    resolveImage,
    resolveIntroFile,
    resolveSessionIntroFile,
    pickCameraFile,
}
