/**
 * useCameraSwitch - v24 lot C3.1.2
 *
 * Centralizes camera switching logic. Refactored from C3.1.1 to fix bugs:
 *
 *   - C3.1.2 BUG FIX: activeCameraId is now read from usePlaylist's
 *     shared state (not from local useState). The previous version had
 *     each consumer of the hook (CameraSelectorV24 in the action bar,
 *     CameraIndicator on the player) creating its OWN local state, so
 *     clicking in the selector updated only the selector's state - the
 *     indicator's label stayed on the default camera. Now both share
 *     the same global state via usePlaylist.actions.setActiveCamera.
 *
 *   - C3.1.2 IMPLICIT MAIN: if the element has a root file/file_<lang>
 *     declared AND a cameras[] array WITHOUT any `default: true`, the
 *     root file becomes an implicit "main" camera automatically prepended
 *     to the list. This means you can keep your event flux declared as
 *     before, and just add secondary angles in cameras[] without
 *     duplication. If cameras[] DOES have a default: true entry, the
 *     root is NOT added (the explicit default takes precedence).
 *
 *   - C3.1.2 AUTOPLAY: after a successful switch, play() is always
 *     called regardless of previous play state. Switching cameras is a
 *     deliberate user action; they expect immediate playback resumption.
 *     Mirrors the behavior of NBA League Pass, BBC iPlayer multi-cam.
 *
 * Returned API (unchanged from C3.1.1):
 *   cameras, activeCameraId, activeCamera, hasMulticam, switchCamera(id),
 *   switchStatus, switchError
 */

import { useEffect, useCallback, useState, useRef, useMemo } from "react"

import { usePlaylist } from "./usePlaylist"
import { usePlayer } from "./usePlayer"
import { useConfig } from "./useConfig"
import { pickCameraFile } from "../services/resolveLocalized"

/* i18n-light: the implicit main camera label. We don't need full i18n
   here because the indicator/selector receive a label from this hook;
   localizing the implicit one requires i18next which would add the
   useTranslation hook to this otherwise pure-logic file. Instead we
   accept the small inconsistency: the label is in French (the project's
   working default). If the user wants to localize, they can declare
   their cameras[] explicitly with translated labels per event. */
const IMPLICIT_MAIN_LABEL = "Principal"

/**
 * Normalize one raw camera entry from playlist JSON. C3.1.1 logic kept.
 * Tolerant to both shapes (file or file_<lang>).
 * Returns null if no usable URL is present.
 */
const normalizeCamera = (raw, idx) => {
    if (!raw || typeof raw !== "object") return null
    const hasFile = typeof raw.file === "string" && raw.file.trim() !== ""
    const hasFileLang = Object.keys(raw).some(
        k => k.startsWith("file_") && typeof raw[k] === "string" && raw[k].trim() !== ""
    )
    if (!hasFile && !hasFileLang) return null

    const id = typeof raw.id === "string" && raw.id.trim()
        ? raw.id.trim()
        : `cam-${idx}`
    const label = typeof raw.label === "string" && raw.label.trim()
        ? raw.label.trim()
        : `Caméra ${idx + 1}`
    return {
        id,
        label,
        isDefault: raw.default === true,
        raw,
    }
}

/**
 * Build the effective cameras list for an element. If the element declares
 * cameras[] but NONE of them has default:true AND the element has a root
 * file/file_<lang>, prepend an implicit "main" camera built from the root.
 */
const buildEffectiveCameras = (element) => {
    if (!element) return []
    const declared = (Array.isArray(element.cameras) ? element.cameras : [])
        .map(normalizeCamera)
        .filter(Boolean)

    /* No cameras[] declared at all -> mono-cam mode, return empty. */
    if (declared.length === 0) return []

    /* If any declared camera is the explicit default, the root file is
       ignored (it's redundant). */
    const hasExplicitDefault = declared.some(c => c.isDefault)
    if (hasExplicitDefault) return declared

    /* No explicit default - check if the root element has a playable file.
       If yes, prepend an implicit "main" camera referencing the root
       (via the element itself, since pickCameraFile knows how to read
       file/file_<lang> from any object). */
    const rootHasFile = typeof element.file === "string" && element.file.trim()
    const rootHasFileLang = Object.keys(element).some(
        k => k.startsWith("file_") && typeof element[k] === "string" && element[k].trim() !== ""
    )
    if (rootHasFile || rootHasFileLang) {
        /* The implicit main camera "is" the element itself for resolution
           purposes. We mark it as default and as a special _implicit flag
           for documentation; the rest of the system treats it like any
           other camera. */
        const implicit = {
            id: "main",
            label: IMPLICIT_MAIN_LABEL,
            isDefault: true,
            _implicit: true,
            /* raw points to the element so pickCameraFile finds file/file_*. */
            raw: element,
        }
        return [implicit, ...declared]
    }

    /* No root file either - fall back to making the first declared camera
       the default. */
    return declared.map((c, i) => i === 0 ? { ...c, isDefault: true } : c)
}

/**
 * Find an audio track index matching the requested language.
 * Returns -1 if no match (caller decides what to do).
 */
const findAudioTrackForLanguage = (tracks, language) => {
    if (!Array.isArray(tracks) || !language) return -1
    const lower = String(language).toLowerCase()
    for (let i = 0; i < tracks.length; i++) {
        const t = tracks[i]
        if (t && typeof t.language === "string" && t.language.toLowerCase() === lower) {
            return i
        }
    }
    return -1
}

const useCameraSwitch = () => {
    const { state: playlistState, actions: playlistActions } = usePlaylist()
    const { state: playerState, actions: playerActions } = usePlayer()
    const config = useConfig()
    const defaultLang = (config && config.defaultLang) || "fr"

    const currentElement = playlistState.currentElement
    const currentLanguage = playlistState.currentLanguage

    /* Effective cameras (declared + implicit main if applicable). Memoized
       so the array reference is stable across renders of the same element. */
    const cameras = useMemo(
        () => buildEffectiveCameras(currentElement),
        [currentElement]
    )

    const hasMulticam = cameras.length >= 2

    /* C3.1.2: read activeCameraId from the SHARED playlist state.
       Multiple components calling useCameraSwitch see the same active id. */
    const activeCameraIdFromState = playlistState.activeCameraId

    /* If no active id is set in state, derive the default from the cameras
       list. We DON'T dispatch this to the state (to keep state minimal):
       activeCameraId stays null until the user explicitly switches. The
       hook just resolves it lazily. */
    const effectiveActiveId = (() => {
        if (activeCameraIdFromState) {
            /* Verify the id still exists in the current cameras array
               (defensive: if element changed and the id is stale, fall
               back to default). */
            if (cameras.some(c => c.id === activeCameraIdFromState)) {
                return activeCameraIdFromState
            }
        }
        const def = cameras.find(c => c.isDefault) || cameras[0]
        return def ? def.id : null
    })()

    const activeCamera = cameras.find(c => c.id === effectiveActiveId) || null

    const [switchStatus, setSwitchStatus] = useState("idle")
    const [switchError, setSwitchError] = useState(null)
    const previousCameraIdRef = useRef(null)

    /* C3.1.2: when the element changes, the playlist reducer already
       resets activeCameraId to null. Just clear local error state. */
    useEffect(() => {
        setSwitchStatus("idle")
        setSwitchError(null)
        previousCameraIdRef.current = null
    }, [currentElement && currentElement.id]) // eslint-disable-line react-hooks/exhaustive-deps

    const switchCamera = useCallback((targetId) => {
        if (!targetId || targetId === effectiveActiveId) return
        const target = cameras.find(c => c.id === targetId)
        if (!target) {
            setSwitchError(`Camera "${targetId}" not found`)
            setSwitchStatus("error")
            return
        }
        if (!playerActions || typeof playerActions.load !== "function") {
            setSwitchError("Player not ready")
            setSwitchStatus("error")
            return
        }

        /* Snapshot the playback state BEFORE the load. */
        const isLive = playerState && playerState.live === true
        let position = 0
        try {
            if (typeof playerActions.getPosition === "function") {
                position = playerActions.getPosition() || 0
            }
        } catch (_) { /* JWPlayer may not be ready, ignore */ }

        const langSnapshot = currentLanguage || null

        previousCameraIdRef.current = effectiveActiveId
        setSwitchStatus("switching")
        setSwitchError(null)
        /* C3.1.2: update SHARED state (not local) so the indicator and
           selector both reflect the change. */
        playlistActions.setActiveCamera(targetId)

        /* Resolve the target file lazily based on current language. */
        const targetFile = pickCameraFile(target, currentLanguage, defaultLang)
        if (!targetFile) {
            playlistActions.setActiveCamera(previousCameraIdRef.current)
            setSwitchError(`No playable file for camera "${targetId}"`)
            setSwitchStatus("error")
            return
        }

        try {
            playerActions.load([{
                file: targetFile,
                /* Preserve existing tracks (captions, thumbnails) from the
                   current element - they're shared between cameras per spec. */
                tracks: (currentElement && Array.isArray(currentElement.tracks))
                    ? currentElement.tracks : undefined,
            }])
        } catch (err) {
            playlistActions.setActiveCamera(previousCameraIdRef.current)
            setSwitchError(String(err && err.message || err))
            setSwitchStatus("error")
            return
        }

        /* Resync on the next tick. JWPlayer needs a few hundred ms before
           the new manifest is parsed and audio tracks enumerated. We retry
           up to ~5s for slower live manifests. */
        let attempts = 0
        const MAX_ATTEMPTS = 25
        const RETRY_DELAY = 200
        const tryResync = () => {
            attempts++

            /* Position resync - VOD only. In live, JWPlayer lands at the
               live edge naturally; seeking would just rewind unhelpfully. */
            if (!isLive && position > 0) {
                try { playerActions.seek(position) } catch (_) { /* ignore */ }
            }

            /* Audio language resync - find the same language code on the
               new flux. */
            if (langSnapshot && typeof playerActions.getAudioTracks === "function") {
                try {
                    const tracks = playerActions.getAudioTracks() || []
                    if (tracks.length === 0 && attempts < MAX_ATTEMPTS) {
                        setTimeout(tryResync, RETRY_DELAY)
                        return
                    }
                    const idx = findAudioTrackForLanguage(tracks, langSnapshot)
                    if (idx >= 0 && typeof playerActions.setCurrentAudioTrack === "function") {
                        playerActions.setCurrentAudioTrack(idx)
                    }
                    /* If language not on the new camera, we silently keep
                       whatever default the player picked. The user's
                       preference remains in playlist state for any future
                       switch that DOES have it. */
                } catch (_) { /* ignore */ }
            }

            /* C3.1.2: ALWAYS call play() after a switch. The user clicked
               to switch; they expect playback to continue. Even if the
               player was paused before, the explicit camera action
               implies "show me this view, now". */
            try {
                if (typeof playerActions.play === "function") {
                    playerActions.play()
                }
            } catch (_) { /* ignore */ }

            setSwitchStatus("idle")
            /* Matomo analytics on success. */
            if (typeof window !== "undefined" && typeof window._paq !== "undefined") {
                try {
                    const elId = currentElement && currentElement.id || null
                    window._paq.push(["trackEvent", "CameraSwitch", targetId, elId])
                } catch (_) { /* ignore */ }
            }
        }

        /* Initial attempt scheduled slightly after load() returns. */
        setTimeout(tryResync, 100)
    }, [
        effectiveActiveId,
        cameras,
        playerActions,
        playerState && playerState.live,
        currentLanguage,
        currentElement,
        defaultLang,
        playlistActions,
    ])

    return {
        cameras,
        activeCameraId: effectiveActiveId,
        activeCamera,
        hasMulticam,
        switchCamera,
        switchStatus,
        switchError,
    }
}

export { useCameraSwitch }
export default useCameraSwitch
