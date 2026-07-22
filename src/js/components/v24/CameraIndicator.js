/**
 * CameraIndicator - v24 lot C3.1
 *
 * Discreet badge anchored at the bottom-left of the video stage that shows
 * the active camera label. Visible only on hover of the stage area, and
 * ONLY when the current element has 2+ cameras (multi-cam mode).
 *
 * Pure CSS hover via :hover on a parent ancestor. The component itself
 * just renders the markup; the .tv4am-camera-indicator__visible-on-hover
 * styling lives in _camera-indicator.scss.
 *
 * Per spec validation: NO auto-hide timer needed; the badge sticks while
 * the user's cursor is over the player, fades when they leave.
 */

import React from "react"

import { useCameraSwitch } from "../../hooks/useCameraSwitch"

const IconCamera = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polygon points="23 7 16 12 23 17 23 7" />
        <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
    </svg>
)

const CameraIndicator = () => {
    const { activeCamera, hasMulticam } = useCameraSwitch()

    /* Hidden when not in multi-cam mode (no badge, no DOM noise). */
    if (!hasMulticam || !activeCamera) return null

    return (
        <div
            className="tv4am-camera-indicator"
            aria-hidden="true"
            title={activeCamera.label}
        >
            <IconCamera />
            <span className="tv4am-camera-indicator__label">{activeCamera.label}</span>
        </div>
    )
}

export default CameraIndicator
