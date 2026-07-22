/**
 * safeT - v24 lot C2.1.3
 *
 * Translation helper that returns a sensible fallback when the i18n key is
 * missing, BUT correctly returns the translation when it equals the key
 * (which is the normal case for English entries like t("Transcript") = "Transcript").
 *
 * The previous implementation compared `v !== key` to detect "missing
 * translation". That was wrong: in English, many translations are
 * intentionally equal to their key. The comparison made safeT fall back
 * to the FRENCH fallback for every such English label, which caused
 * "switch to EN leaves the tabs in French" - the bug reported in C2.1.2.
 *
 * Correct approach: let i18next handle the missing-key case via its
 * `defaultValue` option, which is the documented way.
 *
 * Usage:
 *   import safeT from "../../services/safeT"
 *   ...
 *   const label = safeT(t, "Transcript", "Transcription")
 *
 * Behavior:
 *   - If t is not a function (i18n not ready), returns `fallback`.
 *   - If the key is found in the active language bundle, returns the
 *     translation (even if it equals the key, e.g. "Transcript" in EN).
 *   - If the key is missing in all bundles, returns `fallback`.
 */

const safeT = (t, key, fallback) => {
    if (typeof t !== "function") return fallback
    /* defaultValue is i18next's official mechanism for "use this if the
       key is missing in the active language and all fallbacks". It does
       NOT mask a translation that happens to equal the key. */
    return t(key, { defaultValue: fallback })
}

export default safeT
