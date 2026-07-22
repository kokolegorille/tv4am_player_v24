/**
 * CameraSelectorV24 - v24 lot C3.1
 *
 * Action-bar button that lets the user switch between camera angles of
 * the current event. Renders ONLY when the current element declares 2+
 * cameras. Otherwise returns null (no UI artifact).
 *
 * Dropdown opens UPWARD over the video stage (consistent with the language
 * dropdown and the Info popover), so the player-root overflow:hidden never
 * clips it.
 *
 * Behavior:
 *   - Click the trigger to open/close the dropdown
 *   - Click an option to switch (closes dropdown automatically)
 *   - Active camera marked with a ✓
 *   - Click outside or press Escape to close
 *
 * Accessibility:
 *   - role=listbox/option pattern
 *   - aria-expanded on the trigger
 *   - keyboard ESC closes
 */

import React, { useState, useEffect, useRef, useCallback } from "react"

let useTranslation
try { useTranslation = require("react-i18next").useTranslation } catch (_) { useTranslation = null }

import safeT from "../../services/safeT"
import { useCameraSwitch } from "../../hooks/useCameraSwitch"

/* SVG icon: small movie/cinema camera glyph. Inline so we don't need a
   separate icon component or font. */
const IconCamera = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polygon points="23 7 16 12 23 17 23 7" />
        <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
    </svg>
)

const CameraSelectorV24 = () => {
    const { cameras, activeCameraId, activeCamera, hasMulticam, switchCamera } = useCameraSwitch()

    let t = null
    if (useTranslation) {
        try { t = useTranslation().t } catch (_) {}
    }

    const [open, setOpen] = useState(false)
    const wrapRef = useRef(null)

    /* Close on click outside */
    useEffect(() => {
        if (!open) return
        const onDocClick = (e) => {
            if (wrapRef.current && !wrapRef.current.contains(e.target)) {
                setOpen(false)
            }
        }
        document.addEventListener("mousedown", onDocClick)
        return () => document.removeEventListener("mousedown", onDocClick)
    }, [open])

    /* Close on Escape */
    useEffect(() => {
        if (!open) return
        const onKey = (e) => { if (e.key === "Escape") setOpen(false) }
        document.addEventListener("keydown", onKey)
        return () => document.removeEventListener("keydown", onKey)
    }, [open])

    const handlePick = useCallback((id) => {
        switchCamera(id)
        setOpen(false)
    }, [switchCamera])

    /* Hide entirely if there's less than 2 cameras for this element. */
    if (!hasMulticam) return null

    const triggerLabel = activeCamera ? activeCamera.label : safeT(t, "Camera", "Caméra")

    return (
        <div className="tv4am-camera-selector" ref={wrapRef}>
            <button
                type="button"
                className="tv4am-camera-selector__trigger"
                onClick={() => setOpen(o => !o)}
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-label={safeT(t, "Switch camera", "Changer de caméra")}
                title={`${safeT(t, "Camera", "Caméra")}: ${triggerLabel}`}
            >
                <IconCamera />
                <span className="tv4am-camera-selector__current">{triggerLabel}</span>
                <svg className="tv4am-camera-selector__chevron"
                     viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                     aria-hidden="true">
                    <polyline points="6 9 12 15 18 9" />
                </svg>
            </button>

            <ul
                className="tv4am-camera-selector__menu"
                data-open={open ? "true" : "false"}
                role="listbox"
                aria-label={safeT(t, "Available cameras", "Caméras disponibles")}
            >
                {cameras.map(cam => {
                    const isActive = cam.id === activeCameraId
                    return (
                        <li key={cam.id} role="presentation">
                            <button
                                type="button"
                                role="option"
                                aria-selected={isActive}
                                className={`tv4am-camera-selector__option ${isActive ? "tv4am-camera-selector__option--active" : ""}`}
                                onClick={() => handlePick(cam.id)}
                            >
                                <span className="tv4am-camera-selector__option-label">{cam.label}</span>
                            </button>
                        </li>
                    )
                })}
            </ul>
        </div>
    )
}

export default CameraSelectorV24
