/**
 * ContextPanel - v24 lot C2.1
 *
 * CHANGES IN LOT C2.1
 *   - 4 new v24 components wired in: TranscriptV24, ChaptersV24, SpeakersV24,
 *     IndexV24 (Countries + Functions unified).
 *   - New unified "Index" tab via flag `tab_index`. When active, the legacy
 *     `tab_countries` and `tab_functions` are auto-hidden (unless forced
 *     explicitly to `true` in config). This avoids duplicate tabs.
 *   - `panel_open_default` flag: if true, the panel opens automatically on
 *     its status-aware default tab.
 *   - Legacy components (Documents, Summary, Highlights, Intro) are still
 *     used; they will be migrated in C2.2.
 *
 * CHANGE IN LOT C1.4 (preserved)
 *   - SessionIntroWrapper passes key={src} to the legacy <Intro> for remount
 *     on language change.
 */

import React, { useMemo, useEffect } from "react"

import ErrorBoundary from "./ErrorBoundary"

let useTranslation
try {
    useTranslation = require("react-i18next").useTranslation
} catch (_) {
    useTranslation = null
}

import safeT from "../../services/safeT"
import { useConfig } from "../../hooks/useConfig"
import { usePlaylist } from "../../hooks/usePlaylist"
import { resolveSessionIntroFile } from "../../services/resolveLocalized"

import TabsOverflow from "./TabsOverflow"

/* v24 components (C2.1) */
import TranscriptV24 from "./TranscriptV24"
import ChaptersV24 from "./ChaptersV24"
import SpeakersV24 from "./SpeakersV24"
import IndexV24 from "./IndexV24"
import DocumentsV24 from "./DocumentsV24"

/* Legacy components - still used in C2.1, will be migrated in C2.2 */
import LiveTranscripts from "../LiveTranscripts"
import Countries from "../Countries"        /* fallback if tab_index disabled */
import Intro from "../Intro"
import Summary from "../Summary"
import Highlights from "../Highlights"

/* safeT is centralized in services/safeT.js (C2.1.3 fix for EN bug) */

const resolveFlag = (flag, hasData, isDeclared) => {
    if (flag === false) return false
    if (flag === true) return true
    if (flag === "declared") return Boolean(isDeclared)
    return Boolean(hasData)
}

const isFieldNonEmpty = (element, fieldName) => {
    if (!element) return false
    const v = element[fieldName]
    return typeof v === "string" && v.length > 0
}

const hasSessionIntro = (element) => {
    if (!element) return false
    return Object.keys(element).some(k => /^intro_file_/.test(k) && isFieldNonEmpty(element, k))
        || isFieldNonEmpty(element, "intro_file")
}

const buildVisibleTabs = (features, status, playlist, config, t) => {
    const {
        captions = [],
        chapters = [],
        documents = [],
        faces = [],
        countries = [],
        summaryFile,
        highlights = [],
        currentElement,
    } = playlist

    /* C8.0: en live, l'onglet Transcription ne s'affiche que si L'ÉLÉMENT
       déclare enableWebSocket: true. Avant, le flag GLOBAL
       enablePluginLiveTranscripts forçait l'onglet (vide) sur tous les
       éléments live, même ceux sans transcription déclarée. */
    const transcriptHasData =
        captions.length > 0 ||
        (status === "live" &&
            currentElement && currentElement.enableWebSocket === true)

    const transcriptDeclared = isFieldNonEmpty(currentElement, "transcript") ||
        (currentElement && Array.isArray(currentElement.tracks) &&
            currentElement.tracks.some(t => t.kind === "captions"))

    const chaptersDeclared = currentElement && Array.isArray(currentElement.tracks) &&
        currentElement.tracks.some(t => t.kind === "chapters")

    const facesDeclared = isFieldNonEmpty(currentElement, "faces")
    const countriesDeclared = isFieldNonEmpty(currentElement, "countries")
    const functionsHasData = countries.some(c => c && c.type !== "country")
    const introSessionAvailable = hasSessionIntro(currentElement)

    const tabs = []

    if (resolveFlag(features.tab_intro, introSessionAvailable, introSessionAvailable)) {
        tabs.push({ key: "intro", label: safeT(t, "Intro", "Intro") })
    }

    if (resolveFlag(features.tab_transcript, transcriptHasData, transcriptDeclared)) {
        tabs.push({ key: "transcript", label: safeT(t, "Transcript", "Transcription") })
    }

    if (resolveFlag(features.tab_chapters, chapters.length > 0, chaptersDeclared)) {
        tabs.push({ key: "chapters", label: safeT(t, "Chapters", "Chapitres"), count: chapters.length || null })
    }

    /* C2.1.4: documents can be declared at playlist root (legacy, shared) or
       per-element (currentElement.documents). The tab is shown when either
       source has at least one entry. DocumentsV24 itself uses the same priority
       order at render time. */
    const elementDocuments = (currentElement && Array.isArray(currentElement.documents))
        ? currentElement.documents : []
    const totalDocuments = elementDocuments.length > 0 ? elementDocuments.length : documents.length
    if (resolveFlag(features.tab_documents, totalDocuments > 0, totalDocuments > 0)) {
        tabs.push({ key: "documents", label: safeT(t, "Documents", "Documents"), count: totalDocuments || null })
    }

    if (resolveFlag(features.tab_speakers, faces.length > 0, facesDeclared)) {
        tabs.push({ key: "speakers", label: safeT(t, "Speakers", "Intervenants"), count: faces.length || null })
    }

    /* ----- C2.1: Unified Index (Countries + Functions) ----- */
    /* Decide whether to show the unified Index, OR the legacy split tabs. */
    const indexHasData = countries.length > 0
    const indexResolved = resolveFlag(features.tab_index, indexHasData, countriesDeclared)

    /* When the unified index is active (auto-on or explicitly on), the legacy
       split tabs are suppressed - UNLESS they have been explicitly forced to
       `true` in config (in which case the user wants both, weird but allowed). */
    const indexSuppressesLegacy = indexResolved
        && features.tab_countries !== true
        && features.tab_functions !== true

    if (indexResolved) {
        tabs.push({
            key: "index",
            label: safeT(t, "Index", "Index"),
            count: countries.length || null,
        })
    }

    if (!indexSuppressesLegacy
        && resolveFlag(features.tab_countries, countries.length > 0, countriesDeclared)) {
        const c = countries.filter(x => x && x.type === "country").length
        tabs.push({ key: "countries", label: safeT(t, "Countries", "Pays"), count: c || null })
    }

    if (!indexSuppressesLegacy
        && resolveFlag(features.tab_functions, functionsHasData, countriesDeclared)) {
        const f = countries.filter(x => x && x.type !== "country").length
        tabs.push({ key: "functions", label: safeT(t, "Functions", "Fonctions"), count: f || null })
    }

    if (status === "vod") {
        if (resolveFlag(features.tab_summary, Boolean(summaryFile), Boolean(summaryFile))) {
            tabs.push({ key: "summary", label: safeT(t, "Summary", "Résumé") })
        }
        if (resolveFlag(features.tab_highlights, highlights.length > 0, highlights.length > 0)) {
            tabs.push({ key: "highlights", label: safeT(t, "Highlights", "Temps forts"), count: highlights.length || null })
        }
    }

    return tabs
}

const pickAutoDefaultTab = (status, visibleTabs) => {
    /* C7.2: simply pick the FIRST visible tab in menu order. visibleTabs is
       already built in display order by buildVisibleTabs (intro, transcript,
       chapters, documents, speakers, index, ...). So the first available
       metadata in reading order wins. If the element has no metadata at all,
       visibleTabs is empty and we return null (panel stays closed).

       This replaces the previous fixed-priority logic (summary -> transcript
       -> chapters...) which didn't follow the menu order and could pick a
       non-first tab. */
    if (!visibleTabs.length) return null
    return visibleTabs[0].key
}

/* Wrapper that resolves the SESSION intro file from the current element.
   C1.4: key={src} forces remount of <Intro> when the language/file changes. */
const SessionIntroWrapper = () => {
    const { state: config } = useConfig()
    const { state: playlist } = usePlaylist()
    const lang = playlist.currentLanguage || (config && config.defaultLang)
    const defaultLang = config && config.defaultLang
    const src = resolveSessionIntroFile(playlist.currentElement, lang, defaultLang)
    if (!src) return null
    return <Intro key={src} src={src} />
}

const renderTabContent = (tab, status, transcriptMode) => {
    switch (tab) {
        case "intro":      return <SessionIntroWrapper />
        /* C2.1: TranscriptV24 for VOD; LiveTranscripts unchanged for live */
        case "transcript": return status === "live" ? <LiveTranscripts displayMode={transcriptMode} /> : <TranscriptV24 />
        case "chapters":   return <ChaptersV24 />
        case "documents":  return <DocumentsV24 />
        case "speakers":   return <SpeakersV24 />
        /* C2.1: unified Pays + Fonctions */
        case "index":      return <IndexV24 />
        /* Legacy fallbacks - only used if user forced tab_countries / tab_functions
           to true (and consequently disabled tab_index unification). */
        case "countries":  return <Countries mode="countries" />
        case "functions":  return <Countries mode="positions" />
        case "summary":    return <Summary />
        case "highlights": return <Highlights />
        default:           return null
    }
}

const ContextPanel = ({ activeTab, onChangeTab, onClose, features, status, onAutoDefaultTabPicked }) => {
    const { state: config } = useConfig()
    const { state: playlist } = usePlaylist()

    let t = null
    if (useTranslation) {
        try { t = useTranslation().t } catch (_) {}
    }

    const visibleTabs = useMemo(
        () => buildVisibleTabs(features, status, playlist, config, t),
        [features, status, playlist, config, t]
    )

    useEffect(() => {
        /* C8.15: en mode auto, on signale le PREMIER onglet de la liste a
           CHAQUE evolution de visibleTabs (pas seulement quand activeTab est
           undefined). Raison: en live, l'onglet transcript depend de donnees
           asynchrones (WebSocket/captions). Au 1er render il peut etre absent
           alors que Speakers (donnees synchrones) est deja la -> l'ancienne
           garde `activeTab === undefined` figeait Speakers. Desormais quand
           transcript arrive et repasse en tete de visibleTabs, on le
           re-signale. PlayerLayout ignore ce signal si l'utilisateur a
           choisi manuellement (userPickedRef) — donc aucun risque d'ecraser
           un clic. */
        if (typeof onAutoDefaultTabPicked === "function" &&
            features.context_panel_default === "auto") {
            const picked = pickAutoDefaultTab(status, visibleTabs)
            onAutoDefaultTabPicked(picked)
        }
    }, [features.context_panel_default, status, visibleTabs, onAutoDefaultTabPicked])

    if (visibleTabs.length === 0) return null
    if (features.context_panel_visible === false) return null

    const isOpen = activeTab !== null && visibleTabs.some(t => t.key === activeTab)

    return (
        <section
            className="tv4am-context-panel"
            data-open={isOpen ? "true" : "false"}
            aria-label="Contenus contextuels"
        >
            <TabsOverflow
                tabs={visibleTabs}
                activeTab={activeTab}
                onChangeTab={onChangeTab}
            />

            <div className="tv4am-context-panel__body">
                {isOpen && (
                    <div
                        className="tv4am-context-panel__content"
                        id={`tv4am-tab-panel-${activeTab}`}
                        role="tabpanel"
                    >
                        {/* C4.2: each tab content rendered inside an
                            ErrorBoundary so a crash in (e.g.) IndexV24
                            on malformed playlist data doesn't take down
                            the whole panel. Other tabs remain usable. */}
                        <ErrorBoundary label={`Onglet ${activeTab || ""}`}>
                            {renderTabContent(activeTab, status, (config && (config.transcript_display_mode || (config.features && config.features.transcript_display_mode))) || "flow")}
                        </ErrorBoundary>
                    </div>
                )}
            </div>
        </section>
    )
}

export default ContextPanel
