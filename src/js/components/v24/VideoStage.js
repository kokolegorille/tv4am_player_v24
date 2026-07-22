/**
 * VideoStage - v24 lot C1.3
 *
 * CHANGE IN LOT C1.3
 *   - Captures the current visual quality from JWPlayer (events "visualQuality"
 *     and "levels") and feeds a human label ("1080p", "720p", ...) to the
 *     hover HeaderBar.
 *   - The quality label is derived from the active level height when available.
 *
 * Engine bootstrap and structural scaffold unchanged from C1.1/C1.2.
 */

import React, { useEffect, useRef, useState, useCallback } from "react"

import { useConfig } from "../../hooks/useConfig"
import { usePlaylist } from "../../hooks/usePlaylist"
import { usePlayer } from "../../hooks/usePlayer"
import { useExtendedPlayer } from "../../hooks/useExtendedPlayer"
import { usePhx } from "../../hooks/usePhx"
import { useOverlays } from "../../hooks/useOverlays"
import { useScripts } from "../../hooks/useScripts"

import playerVariable from "../../playerVariable"

import HeaderBar from "./HeaderBar"
import UpcomingPoster from "./UpcomingPoster"
import { resolveTitle } from "../../services/resolveLocalized"

let useTranslationVS
try {
    useTranslationVS = require("react-i18next").useTranslation
} catch (_) {
    useTranslationVS = null
}

const safeT = (t, key, fallback) => {
    if (typeof t === "function") {
        const v = t(key)
        if (v && v !== key) return v
    }
    return fallback
}

import Overlay from "../Overlay"
import Network from "../Network"
import IFrame from "../IFrame"
import LiveTranscripts from "../LiveTranscripts"
import LivePluginTranscripts from "../LivePluginTranscripts"

const HOVER_IDLE_TIMEOUT = 3000

/* Map a level (with height or label) to a clean quality label */
const labelForLevel = (level) => {
    if (!level) return ""
    if (typeof level.height === "number" && level.height > 0) {
        return `${level.height}p`
    }
    if (typeof level.label === "string" && level.label) {
        /* Some streams label as "1080" or "1080p" or "Auto" */
        const m = level.label.match(/(\d{3,4})/)
        if (m) return `${m[1]}p`
        if (/auto/i.test(level.label)) return ""   /* don't show "Auto" */
        return level.label
    }
    return ""
}

const VideoStage = (props) => {
    const { playerRef } = useExtendedPlayer()

    const { state: config, actions: configActions } = useConfig()
    const { state: playerState, actions: playerActions } = usePlayer()
    const { state: playlistState, actions: playlistActions } = usePlaylist()
    const { actions: overlaysActions } = useOverlays()
    const { actions: phxActions } = usePhx()
    const { actions: scriptsActions } = useScripts()

    const { currentElement, currentLanguage } = playlistState
    const { socketUrl } = config

    const playerId = props.id || "player"

    let t = null
    if (useTranslationVS) {
        try { t = useTranslationVS().t } catch (_) { t = null }
    }

    /* C7: when the upcoming countdown hits zero, reload the source so the
       player picks up the now-live stream. We reload the playlist from its
       URL if available (soft refresh); otherwise we fall back to a full
       page reload. A ref guards against multiple triggers. */
    const upcomingStartedRef = useRef(false)
    const upcomingRetryRef = useRef(null)
    const handleUpcomingStart = useCallback(() => {
        if (upcomingStartedRef.current) return
        upcomingStartedRef.current = true

        const playlistFile = config && (config.playlistFile || config.playlistUrl || config.playlist)

        const doReload = () => {
            try {
                if (playlistFile && playlistActions && typeof playlistActions.loadPlaylist === "function") {
                    /* Soft refresh: re-fetch the playlist. If the backend has
                       flipped the element status to "live", the player
                       switches automatically. */
                    playlistActions.loadPlaylist(playlistFile)
                    return true
                } else if (playlistFile && playlistActions && typeof playlistActions.loadPlaylistFromUrl === "function") {
                    playlistActions.loadPlaylistFromUrl(playlistFile)
                    return true
                }
            } catch (_) { /* fall through to hard reload */ }
            return false
        }

        /* C7.4: robust reload with retries. At T0 the backend may not have
           flipped the element to "live" yet (clock skew, CDN cache TTL on
           playlist.json, publish lag). So we re-fetch the playlist several
           times at increasing intervals. The countdown's onStart fires once;
           these retries keep polling until the live status appears or we give
           up. If no soft-reload action is available at all, fall back to a
           single full page reload.

           NOTE: the actual switch to live is driven by the playlist data:
           when loadPlaylist re-reads a playlist whose element is now
           status:"live", the player renders the live stream. These retries
           just make sure we eventually catch that flip even if it's late. */
        const RETRY_SCHEDULE_MS = [0, 5000, 10000, 20000, 30000, 60000]
        let attempt = 0

        const runAttempt = () => {
            const ok = doReload()
            if (!ok) {
                /* No soft-reload available -> hard reload once, then stop. */
                if (typeof window !== "undefined") window.location.reload()
                return
            }
            attempt++
            if (attempt < RETRY_SCHEDULE_MS.length) {
                upcomingRetryRef.current = setTimeout(runAttempt, RETRY_SCHEDULE_MS[attempt])
            }
            /* After the last scheduled attempt we stop retrying. If the event
               still hasn't gone live, the slide stays on "Le direct va
               commencer…" and the user can refresh manually. */
        }

        runAttempt()
    }, [config, playlistActions])

    /* Cleanup any pending retry on unmount. */
    useEffect(() => {
        return () => {
            if (upcomingRetryRef.current) clearTimeout(upcomingRetryRef.current)
        }
    }, [])

    /* C7.4: when the element is no longer "upcoming" (the reload caught the
       live flip, or we navigated away), stop the retry loop and re-arm the
       guard for any future upcoming element. */
    useEffect(() => {
        const rawStatus = (currentElement && currentElement.status) || ""
        const st = String(rawStatus).toLowerCase()
        if (st !== "upcoming" && st !== "waiting") {
            if (upcomingRetryRef.current) {
                clearTimeout(upcomingRetryRef.current)
                upcomingRetryRef.current = null
            }
            upcomingStartedRef.current = false
        }
    }, [currentElement])

    const stageRef = useRef(null)
    const idleTimerRef = useRef(null)
    const [hoverActive, setHoverActive] = useState(false)
    const [qualityLabel, setQualityLabel] = useState("")

    const showHover = useCallback(() => {
        setHoverActive(true)
        if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
        idleTimerRef.current = setTimeout(() => setHoverActive(false), HOVER_IDLE_TIMEOUT)
    }, [])

    const handleMouseMove = useCallback(() => showHover(), [showHover])
    const handleMouseLeave = useCallback(() => {
        if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
        setHoverActive(false)
    }, [])
    const handleFocusIn = useCallback(() => showHover(), [showHover])

    useEffect(() => {
        return () => { if (idleTimerRef.current) clearTimeout(idleTimerRef.current) }
    }, [])

    useEffect(() => {
        if (socketUrl) phxActions.setSocketUrl(socketUrl)
    }, [socketUrl])

    useEffect(() => {
        if (playerRef && playerRef.current) {
            playerActions.setRef(playerRef)
        }
    }, [playerRef && playerRef.current])

    useEffect(() => {
        const configFile = props.config ? props.config : playerVariable.configFile
        configActions.fetchConfig(configFile)
    }, [])

    useEffect(() => {
        const liveScript = props.liveScript ? props.liveScript : scriptsActions.defaultLiveScript()
        const multiScript = props.multiScript ? props.multiScript : scriptsActions.defaultMultiScript()
        scriptsActions.setLiveScript(liveScript)
        scriptsActions.setMultiScript(multiScript)
    }, [])

    useEffect(() => {
        const { overlays } = props
        if (overlays) overlaysActions.fetchOverlays(overlays)
    }, [])

    useEffect(() => {
        if (config) {
            if (config.availableLang) {
                playlistActions.setAvailableLanguages(config.availableLang)
            }
            const playlistFile = props.playlist || config.playlistFile
            if (playlistFile) {
                playlistActions.loadPlaylist(playlistFile)
            }
        }
    }, [config])

    /* ----- Quality tracking via JWPlayer events --------------------------- */
    useEffect(() => {
        if (props.headerBarFlags && props.headerBarFlags.quality === false) return
        const ref = playerRef && playerRef.current
        if (!ref) return

        let jw
        try {
            /* jwplayer() is global; the mount id is playerId */
            // eslint-disable-next-line no-undef
            jw = (typeof jwplayer === "function") ? jwplayer(playerId) : null
        } catch (_) {
            jw = null
        }
        if (!jw || typeof jw.on !== "function") return

        const updateFromQualityLevel = () => {
            try {
                const levels = jw.getQualityLevels ? jw.getQualityLevels() : []
                const idx = jw.getCurrentQuality ? jw.getCurrentQuality() : -1
                if (Array.isArray(levels) && idx >= 0 && levels[idx]) {
                    setQualityLabel(labelForLevel(levels[idx]))
                }
            } catch (_) { /* ignore */ }
        }

        const onVisualQuality = (e) => {
            if (e && e.level) {
                setQualityLabel(labelForLevel(e.level))
            } else {
                updateFromQualityLevel()
            }
        }
        const onLevels = () => updateFromQualityLevel()
        const onLevelsChanged = () => updateFromQualityLevel()

        jw.on("visualQuality", onVisualQuality)
        jw.on("levels", onLevels)
        jw.on("levelsChanged", onLevelsChanged)

        /* Initial attempt */
        updateFromQualityLevel()

        return () => {
            try {
                jw.off("visualQuality", onVisualQuality)
                jw.off("levels", onLevels)
                jw.off("levelsChanged", onLevelsChanged)
            } catch (_) { /* ignore */ }
        }
    }, [playerRef && playerRef.current, currentElement, playerId])

    /* ====================================================================
       RENDER
       ==================================================================== */

    const headerBarMode = props.headerBarMode || "hover"
    const showHoverHeader = headerBarMode === "hover" && props.headerBarEnabled !== false

    const statusForHeader = (() => {
        if (!currentElement) return "vod"
        const s = (currentElement.status || "").toLowerCase()
        if (s === "live") return "live"
        if (s === "waiting" || s === "upcoming") return "upcoming"
        return "vod"
    })()

    /* C7.9: transcription display mode, read from config (root or features).
       Values: "flow" (continuous + scroll), "window" (last 2, no scroll),
       "lines" (one per line, no scroll). Two independent settings:
       - transcript_display_mode        -> under the player
       - transcript_overlay_display_mode -> in-player overlay
       Defaults: under = "flow" (current behavior), in-player = "window"
       (most readable overlaid on video). */
    const readCfg = (key) =>
        (config && config[key]) ||
        (config && config.features && config.features[key]) ||
        null
    const transcriptModeUnder = readCfg("transcript_display_mode") || "flow"
    const transcriptModeInPlayer = readCfg("transcript_overlay_display_mode") || "window"

    /* C7.5 (point 2): brief grace window to hide the transient JWPlayer
       error flash during the upcoming -> live auto-transition. When status
       leaves "upcoming", we keep the upcoming slide visible ~1.6s while
       JWPlayer loads and stabilizes the new live source. Minimal and
       conservative: we don't touch the JWPlayer mechanics at all, we just
       delay hiding the slide that's already there. */
    const [upcomingGrace, setUpcomingGrace] = useState(false)
    const prevStatusRef = useRef(statusForHeader)
    useEffect(() => {
        const prev = prevStatusRef.current
        prevStatusRef.current = statusForHeader
        if (prev === "upcoming" && statusForHeader === "live") {
            setUpcomingGrace(true)
            const id = setTimeout(() => setUpcomingGrace(false), 1600)
            return () => clearTimeout(id)
        }
    }, [statusForHeader])

    const showUpcomingOverlay = statusForHeader === "upcoming" || upcomingGrace

    const titleForHeader = resolveTitle(currentElement, currentLanguage, config && config.defaultLang)

    return (
        <div
            ref={stageRef}
            className="tv4am-layout__stage"
            data-status={props.status || "vod"}
            data-hover-active={hoverActive ? "true" : "false"}
            onMouseMove={showHoverHeader ? handleMouseMove : undefined}
            onMouseLeave={showHoverHeader ? handleMouseLeave : undefined}
            onFocus={showHoverHeader ? handleFocusIn : undefined}
        >
            <div className="tv4am-layout__video" role="application" aria-label="Lecteur vidéo">
                <div id={playerId} ref={playerRef}></div>
                <Overlay id={playerId} />

                {/* C7: upcoming waiting screen with live countdown.
                    Shown over the video area when the element is upcoming.
                    When the countdown reaches zero, onStart reloads the
                    source so the player can pick up the now-live stream. */}
                {showUpcomingOverlay && (
                    <UpcomingPoster
                        element={currentElement}
                        title={titleForHeader}
                        labels={{
                            upcoming: safeT(t, "Upcoming", "À venir"),
                            starting: safeT(t, "Live starting", "Le direct va commencer…"),
                            startsIn: safeT(t, "Starts in", "débutera dans"),
                        }}
                        onStart={handleUpcomingStart}
                    />
                )}
            </div>

            <div className="tv4am-layout__overlays" />

            {showHoverHeader && (
                <HeaderBar
                    mode="hover"
                    title={titleForHeader}
                    status={statusForHeader}
                    date={currentElement ? currentElement.PL_Date : null}
                    time={currentElement ? currentElement.PL_Hour : null}
                    quality={qualityLabel}
                    showTitle={props.headerBarFlags?.title !== false}
                    showStatus={props.headerBarFlags?.status !== false}
                    showDate={props.headerBarFlags?.date !== false}
                    showQuality={props.headerBarFlags?.quality !== false}
                    isRtl={props.isRtl}
                />
            )}

            {config.enableNetwork && <Network />}
            <IFrame />
            {/* C8.1: l'instance <LiveTranscripts /> "sous le player" a été
                RETIRÉE d'ici. Rendue dans le stage, elle apparaissait en
                fait EN HAUT du player (doublon avec l'overlay bas). Le vrai
                affichage sous le player est l'onglet Transcription du
                ContextPanel, qui reçoit maintenant le displayMode. */}
            {
                /* In-player transcription overlay (bottom), gated by
                   show_transcript_overlay. */
                config.enableNetwork &&
                (config.show_transcript_overlay === true ||
                 (config.features && config.features.show_transcript_overlay === true)) &&
                currentElement &&
                currentElement.status === "live" &&
                currentElement.enableWebSocket &&
                <LiveTranscripts variant="in-player" displayMode={transcriptModeInPlayer} />
            }
        </div>
    )
}

export default VideoStage
