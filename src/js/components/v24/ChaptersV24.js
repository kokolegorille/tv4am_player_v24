/**
 * ChaptersV24 - v24 lot C2.1
 *
 * Chapter list with sprite thumbnails. Approach:
 *   1. Find the thumbnails track on the current element (kind="thumbnails").
 *   2. Fetch + parse the VTT to get cues { begin, end, spriteUrl, x, y, w, h }.
 *   3. Preload the sprite image to get its natural dimensions.
 *   4. For each chapter, find the cue at chapter.begin and render a thumbnail
 *      box scaled to THUMB_W x THUMB_H using background-size/position.
 *
 * GRACEFUL FALLBACK
 *   If no thumbnails track, no cues, or sprite fails to load -> render chapters
 *   without thumbs (number + timecode + title + duration). Active chapter shows
 *   a progress bar.
 *
 * DATA
 *   playlist.chapters = [{ begin, end, text }] in msec
 *   playlist.currentElement.tracks = [{ file, kind: "thumbnails" }]
 */

import React, { useState, useEffect, useMemo, useCallback } from "react"

let useTranslation
try { useTranslation = require("react-i18next").useTranslation } catch (_) { useTranslation = null }

import safeT from "../../services/safeT"

import { usePlayer } from "../../hooks/usePlayer"
import { usePlaylist } from "../../hooks/usePlaylist"
import { formatTimecode, formatDuration } from "../../services/timeFormat"
import {
    fetchThumbnailsVtt,
    findThumbnailAt,
    findThumbnailsTrack,
} from "../../services/parseThumbnailsVtt"

/* safeT is centralized in services/safeT.js (C2.1.3 fix for EN bug) */

const THUMB_W = 96
const THUMB_H = 54

const loadImageDimensions = (url) => new Promise((resolve, reject) => {
    if (!url) return reject(new Error("no url"))
    const img = new Image()
    img.onload = () => resolve({ naturalW: img.naturalWidth, naturalH: img.naturalHeight })
    img.onerror = () => reject(new Error("image load failed"))
    img.src = url
})

/**
 * Build inline style to display a sprite slice scaled to THUMB_W x THUMB_H.
 * Scale factor = THUMB_W / cue.w (cues share the same tile size in our case).
 */
const buildThumbStyle = (cue, naturalW, naturalH) => {
    if (!cue || !cue.spriteUrl || !naturalW || !naturalH) return null
    const scale = THUMB_W / cue.w
    return {
        backgroundImage: `url("${cue.spriteUrl}")`,
        backgroundRepeat: "no-repeat",
        backgroundSize: `${naturalW * scale}px ${naturalH * scale}px`,
        backgroundPosition: `${-cue.x * scale}px ${-cue.y * scale}px`,
    }
}

const ChaptersV24 = () => {
    const { state: playlist } = usePlaylist()
    const { state: playerState, actions: playerActions } = usePlayer()

    let t = null
    if (useTranslation) {
        try { t = useTranslation().t } catch (_) {}
    }

    const chapters = playlist.chapters || []
    const currentElement = playlist.currentElement
    const positionMs = (playerState && playerState.time && playerState.time.position)
        ? playerState.time.position * 1000 : 0

    const [vttCues, setVttCues] = useState([])
    const [spriteDims, setSpriteDims] = useState(null)

    useEffect(() => {
        let cancelled = false
        setVttCues([])
        setSpriteDims(null)

        const tracks = currentElement && currentElement.tracks
        const track = findThumbnailsTrack(tracks)
        if (!track || !track.file) return

        fetchThumbnailsVtt(track.file).then(cues => {
            if (cancelled) return
            setVttCues(cues)
            const first = cues.find(c => c.spriteUrl)
            if (!first) return
            loadImageDimensions(first.spriteUrl)
                .then(dims => { if (!cancelled) setSpriteDims(dims) })
                .catch(err => console.warn("[ChaptersV24] sprite preload failed:", err))
        })

        return () => { cancelled = true }
    }, [currentElement])

    const currentIdx = useMemo(() => {
        for (let i = 0; i < chapters.length; i++) {
            const c = chapters[i]
            if (positionMs >= c.begin && positionMs < c.end) return i
        }
        return -1
    }, [chapters, positionMs])

    const currentProgress = useMemo(() => {
        if (currentIdx < 0) return 0
        const c = chapters[currentIdx]
        const span = Math.max(1, c.end - c.begin)
        return Math.max(0, Math.min(1, (positionMs - c.begin) / span))
    }, [chapters, currentIdx, positionMs])

    const handleClick = useCallback((chapter) => {
        if (playerActions && typeof playerActions.seek === "function") {
            playerActions.seek(chapter.begin / 1000)
        }
    }, [playerActions])

    if (!chapters || chapters.length === 0) {
        return (
            <div className="tv4am-chapters tv4am-chapters--empty">
                <p>{safeT(t, "No content", "Aucun chapitre disponible")}</p>
            </div>
        )
    }

    const canShowThumbs = vttCues.length > 0 && spriteDims !== null

    return (
        <div className="tv4am-chapters">
            {chapters.map((chapter, idx) => {
                const isActive = idx === currentIdx
                const isPast = currentIdx >= 0 && idx < currentIdx
                const duration = chapter.end - chapter.begin
                const cue = canShowThumbs ? findThumbnailAt(vttCues, chapter.begin) : null
                const thumbStyle = cue && spriteDims
                    ? buildThumbStyle(cue, spriteDims.naturalW, spriteDims.naturalH)
                    : null

                return (
                    <button
                        key={idx}
                        type="button"
                        className={`tv4am-chapters__item ${isActive ? "is-active" : ""} ${isPast ? "is-past" : ""}`}
                        onClick={() => handleClick(chapter)}
                        aria-current={isActive ? "true" : undefined}
                    >
                        <span className="tv4am-chapters__num">{idx + 1}</span>

                        {thumbStyle ? (
                            <span className="tv4am-chapters__thumb" style={thumbStyle}>
                                <span className="tv4am-chapters__thumb-time">
                                    {formatTimecode(chapter.begin)}
                                </span>
                            </span>
                        ) : (
                            <span className="tv4am-chapters__time">
                                {formatTimecode(chapter.begin)}
                            </span>
                        )}

                        <span className="tv4am-chapters__body">
                            <span className="tv4am-chapters__title">{chapter.text}</span>
                            <span className="tv4am-chapters__meta">
                                {formatDuration(duration)}
                                {isActive && (
                                    <span className="tv4am-chapters__meta-now">
                                        {" · "}{safeT(t, "in progress", "en cours")}
                                    </span>
                                )}
                            </span>
                            {isActive && (
                                <span className="tv4am-chapters__bar">
                                    <span style={{ width: `${currentProgress * 100}%` }} />
                                </span>
                            )}
                        </span>
                    </button>
                )
            })}
        </div>
    )
}

export default ChaptersV24
