/**
 * useFeatures - Centralized feature-flag accessor for v24 (lot C1.3)
 *
 * CHANGES IN LOT C1.3
 *   - tab_intro RE-INTRODUCED but now controls the SESSION intro tab
 *     (currentElement.intro_file_<lang>), not the event disclaimer.
 *   - tab_functions kept.
 */

import { useMemo } from "react"
import { useConfig } from "./useConfig"

const FEATURES_DEBUG = false

const DEFAULTS = {
    /* ----- Header bar ---------------------------------------------------- */
    header_bar:        false,
    header_bar_mode:   "hover",
    header_bar_title:  true,
    header_bar_status: true,
    header_bar_date:   true,
    header_bar_quality: true,        /* NEW C1.3 - show current quality (1080/720...) */

    /* ----- Action bar ---------------------------------------------------- */
    action_bar_layout:      "split",
    action_bar_language:    true,
    action_bar_theme:       true,
    action_bar_playlist:    "auto",
    action_bar_cinema:      true,
    action_bar_connection:  true,
    action_bar_share:       false,

    /* ----- Playlist ------------------------------------------------------ */
    playlist_default_open:  false,

    /* ----- Context panel ------------------------------------------------- */
    context_panel:           true,
    context_panel_visible:   true,
    context_panel_default:   "auto",
    panel_open_default:      false,       /* C2.1: panel opens automatically on its auto-default tab */

    tab_intro:              "auto",       /* C1.3: session intro (intro_file_<lang>) */
    tab_transcript:         "auto",
    tab_chapters:           "auto",
    tab_documents:          "auto",
    tab_speakers:           "auto",
    tab_index:              "auto",       /* C2.1: unified Countries + Functions */
    tab_countries:          "auto",       /* legacy: kept for back-compat */
    tab_functions:          "auto",       /* legacy: kept for back-compat */
    tab_summary:            "auto",
    tab_highlights:         "auto",

    /* C2.1: when true, IndexV24 opens with the full alphabetical list expanded
       (otherwise: only the search bar is shown, "Voir tout" to expand). */
    /* C2.1.3: default flipped to true per UX feedback - the full list is
       now readable enough (multi-column) that showing it directly is more
       useful than hiding it behind a "Voir la liste complète" toggle. */
    index_open_by_default:  true,

    /* ----- Overlays ------------------------------------------------------ */
    overlays:               true,
    overlay_speaker:        true,
    overlay_status:         true,
    overlay_chapter:        true,
    overlay_actions:        true,
}

const V24_KEYS = Object.keys(DEFAULTS)

const LEGACY_MAP = {
    enableLanguages:   "action_bar_language",
    enableNetwork:     "action_bar_connection",
    enableTranscript:  "tab_transcript",
    enableFaces:       "tab_speakers",
    enableHighlights:  "tab_highlights",
    enableSummary:     "tab_summary",
    enableSynthes:     "overlay_actions",
    enableCountries:   "tab_countries",
    enableIntro:       "tab_intro",
    enablePlaylist:    "action_bar_playlist",
    enableShare:       "action_bar_share",
}

export const useFeatures = () => {
    const { state: config } = useConfig()
    const configKey = JSON.stringify(config || {})

    return useMemo(() => {
        const features = { ...DEFAULTS }

        Object.entries(LEGACY_MAP).forEach(([legacyKey, v24Key]) => {
            if (config && typeof config[legacyKey] !== "undefined") {
                features[v24Key] = config[legacyKey]
            }
        })

        if (config && typeof config === "object") {
            V24_KEYS.forEach((key) => {
                if (typeof config[key] !== "undefined") {
                    features[key] = config[key]
                }
            })
        }

        if (config && config.features && typeof config.features === "object") {
            Object.entries(config.features).forEach(([key, value]) => {
                features[key] = value
            })
        }

        /* C2.1: panel_open_default is a convenient alias for context_panel_default.
           If the user sets panel_open_default explicitly (boolean), we map it to
           the underlying context_panel_default value ONLY when context_panel_default
           is still at its default. This way:
              - panel_open_default: true   -> context_panel_default: "auto"   (open on default tab)
              - panel_open_default: false  -> context_panel_default: "closed" (closed)
           An explicit context_panel_default in config always wins. */
        const hadExplicitContextDefault =
            (config && typeof config.context_panel_default !== "undefined") ||
            (config && config.features && typeof config.features.context_panel_default !== "undefined")
        if (!hadExplicitContextDefault) {
            if (features.panel_open_default === true) {
                features.context_panel_default = "auto"
            } else if (features.panel_open_default === false) {
                features.context_panel_default = "closed"
            }
        }

        if (FEATURES_DEBUG) {
            console.log("[useFeatures] resolved:", {
                config_loaded: Boolean(config && Object.keys(config).length),
                has_features_block: Boolean(config && config.features),
                resolved: features,
            })
        }

        return features
    }, [configKey])
}

export default useFeatures
