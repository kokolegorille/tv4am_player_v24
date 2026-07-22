/**
 * SpeakersV24 - v24 lot C2.1
 *
 * Grid of speaker cards. Clicking a card opens an inline timeline drawer
 * below the grid showing all the speaker's intervention periods on a
 * horizontal timeline, with seek-to-period interactions and a position
 * marker tracking the current playback.
 *
 * DATA
 *   playlist.faces is an array of:
 *     { name, periods: [{start_msec, end_msec}], avatar?, href?, is_known? }
 *
 * BEHAVIORS
 *   - Click a card: that card becomes active, drawer opens with its timeline.
 *   - Click again on the active card OR the drawer close button: drawer closes.
 *   - Click on a period on the timeline: seek to that period start.
 *   - Hover a period: tooltip with "start – end · duration".
 *   - The white dot marker tracks the current playback position.
 *
 * I18N
 *   Speakers, Interventions, "Total speaking time", "First intervention",
 *   "Previous period", "Next period", "intervention(s)"
 */

import React, { useState, useMemo, useCallback } from "react"

let useTranslation
try { useTranslation = require("react-i18next").useTranslation } catch (_) { useTranslation = null }

import safeT from "../../services/safeT"

import { usePlayer } from "../../hooks/usePlayer"
import { usePlaylist } from "../../hooks/usePlaylist"
import { formatTimecode, formatDuration, formatPeriodLabel } from "../../services/timeFormat"

/* safeT is centralized in services/safeT.js (C2.1.3 fix for EN bug) */

/* Initials from a name: "Marie Dupont" -> "MD", "Plinio" -> "P", "" -> "?" */
const initials = (name) => {
    if (!name || typeof name !== "string") return "?"
    const parts = name.trim().split(/\s+/).filter(Boolean)
    if (parts.length === 0) return "?"
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

/* Sort faces alphabetically. */
const sortFaces = (faces) =>
    [...(faces || [])].sort((a, b) => (a.name || "").localeCompare(b.name || ""))

const SpeakersV24 = () => {
    const { state: playlist } = usePlaylist()
    const { state: playerState, actions: playerActions } = usePlayer()

    let t = null
    if (useTranslation) {
        try { t = useTranslation().t } catch (_) {}
    }

    const faces = useMemo(() => sortFaces(playlist.faces), [playlist.faces])
    const duration = (playerState && playerState.time && playerState.time.duration)
        ? playerState.time.duration * 1000 : 0
    const position = (playerState && playerState.time && playerState.time.position)
        ? playerState.time.position * 1000 : 0

    /* Selected face name (the drawer key). null = no drawer. */
    const [selectedName, setSelectedName] = useState(null)

    const selectedFace = useMemo(
        () => faces.find(f => f.name === selectedName) || null,
        [faces, selectedName]
    )

    const handleCardClick = useCallback((face) => {
        if (selectedName === face.name) {
            setSelectedName(null)
        } else {
            setSelectedName(face.name)
        }
    }, [selectedName])

    const handleClose = useCallback(() => setSelectedName(null), [])

    const seekTo = useCallback((msec) => {
        if (playerActions && typeof playerActions.seek === "function") {
            playerActions.seek(msec / 1000)
        }
    }, [playerActions])

    if (!faces || faces.length === 0) {
        return (
            <div className="tv4am-speakers tv4am-speakers--empty">
                <p>{safeT(t, "No content", "Aucun intervenant disponible")}</p>
            </div>
        )
    }

    return (
        <div className="tv4am-speakers">

            {/* Grid of speaker cards */}
            <div className="tv4am-speakers__grid">
                {faces.map((face, i) => {
                    const count = Array.isArray(face.periods) ? face.periods.length : 0
                    const isActive = face.name === selectedName
                    return (
                        <button
                            key={`${face.name}-${i}`}
                            type="button"
                            className={`tv4am-speakers__card ${isActive ? "is-active" : ""}`}
                            onClick={() => handleCardClick(face)}
                            aria-pressed={isActive}
                        >
                            <div className="tv4am-speakers__avatar">
                                {face.avatar
                                    ? <img src={face.avatar} alt="" />
                                    : <span>{initials(face.name)}</span>}
                            </div>
                            <div className="tv4am-speakers__name">{face.name}</div>
                            {count > 0 && (
                                <div className="tv4am-speakers__count">
                                    {count} {count > 1
                                        ? safeT(t, "interventions", "interventions")
                                        : safeT(t, "intervention", "intervention")}
                                </div>
                            )}
                        </button>
                    )
                })}
            </div>

            {/* Timeline drawer for the selected speaker */}
            {selectedFace && (
                <SpeakerTimeline
                    face={selectedFace}
                    duration={duration}
                    position={position}
                    onSeek={seekTo}
                    onClose={handleClose}
                    t={t}
                />
            )}
        </div>
    )
}

/* ============================================================================ */
/* SpeakerTimeline drawer                                                        */
/* ============================================================================ */
const SpeakerTimeline = ({ face, duration, position, onSeek, onClose, t }) => {
    const periods = useMemo(
        () => [...(face.periods || [])].sort((a, b) => a.start_msec - b.start_msec),
        [face.periods]
    )

    if (periods.length === 0) {
        return (
            <div className="tv4am-speakers__drawer">
                <div className="tv4am-speakers__drawer-head">
                    <div className="tv4am-speakers__drawer-title">
                        <span className="who">{face.name}</span>
                    </div>
                    <button
                        type="button"
                        className="tv4am-speakers__drawer-close"
                        onClick={onClose}
                        aria-label="Fermer"
                    >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>
                <p className="tv4am-speakers__drawer-empty">
                    {safeT(t, "No intervention recorded", "Aucune intervention enregistrée")}
                </p>
            </div>
        )
    }

    const totalSpoken = periods.reduce((sum, p) => sum + (p.end_msec - p.start_msec), 0)
    const firstStart = periods[0].start_msec

    /* Axis ticks: 5 evenly-spaced ticks 0%, 25%, 50%, 75%, 100% */
    const ticks = useMemo(() => {
        if (!duration || duration <= 0) return []
        return [0, 0.25, 0.5, 0.75, 1].map(r => Math.round(duration * r))
    }, [duration])

    const nowPct = (duration > 0)
        ? Math.max(0, Math.min(100, (position / duration) * 100))
        : null

    return (
        <div className="tv4am-speakers__drawer">
            <div className="tv4am-speakers__drawer-head">
                <div className="tv4am-speakers__drawer-title">
                    {safeT(t, "Interventions of", "Interventions de")} <span className="who">{face.name}</span>
                </div>
                <button
                    type="button"
                    className="tv4am-speakers__drawer-close"
                    onClick={onClose}
                    aria-label="Fermer"
                    title="Fermer"
                >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                </button>
            </div>

            <div className="tv4am-speakers__tl">
                <div className="tv4am-speakers__tl-rail" />
                {periods.map((p, i) => {
                    if (!duration || duration <= 0) return null
                    const left = (p.start_msec / duration) * 100
                    const width = Math.max(0.4, ((p.end_msec - p.start_msec) / duration) * 100)
                    return (
                        <button
                            key={i}
                            type="button"
                            className="tv4am-speakers__tl-period"
                            style={{ left: `${left}%`, width: `${width}%` }}
                            data-label={formatPeriodLabel(p.start_msec, p.end_msec)}
                            onClick={() => onSeek(p.start_msec)}
                            aria-label={formatPeriodLabel(p.start_msec, p.end_msec)}
                        />
                    )
                })}
                {nowPct !== null && (
                    <div className="tv4am-speakers__tl-now" style={{ left: `${nowPct}%` }} />
                )}
            </div>

            {ticks.length > 0 && (
                <div className="tv4am-speakers__tl-axis">
                    {ticks.map((tick, i) => (
                        <span key={i}>{formatTimecode(tick)}</span>
                    ))}
                </div>
            )}

            <div className="tv4am-speakers__tl-stats">
                <div className="tv4am-speakers__tl-stat">
                    <strong>{periods.length}</strong> {periods.length > 1
                        ? safeT(t, "interventions", "interventions")
                        : safeT(t, "intervention", "intervention")}
                </div>
                <div className="tv4am-speakers__tl-stat">
                    {safeT(t, "Total speaking time", "Temps de parole total")} :
                    <strong> {formatDuration(totalSpoken)}</strong>
                </div>
                <div className="tv4am-speakers__tl-stat">
                    {safeT(t, "First intervention", "Première intervention")} :
                    <strong> {formatTimecode(firstStart)}</strong>
                </div>
            </div>
        </div>
    )
}

export default SpeakersV24
