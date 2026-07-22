/**
 * tv4am-player Web Component
 *
 * v24 ADDITIONS
 *   - Observed attribute: "version" (use "24" to enable the new layout)
 *   - Observed attribute: "theme" (light | dark | auto)
 *   - Observed attribute: "header-bar" (on | off)
 *   - Observed attribute: "panel-default" (closed | transcript | chapters | ...)
 *   - Observed attribute: "lang-ui" (force interface language)
 *
 * BACKWARD COMPATIBILITY
 *   All existing attributes (playlist, config, overlays, liveScript,
 *   multiScript) are unchanged. Existing embeds keep working.
 *
 *   When `version="24"` is set, App.js mounts the new PlayerLayout.
 *   When omitted or set to anything else, the legacy ExtendedPlayer
 *   is mounted as before.
 */

import React from "react"
import { createRoot } from "react-dom/client"
import { v4 as uuidv4 } from "uuid"

import App from "./App"

const OBSERVED_ATTRS = [
    // Legacy (v23)
    "playlist",
    "config",
    "overlays",
    "liveScript",
    "multiScript",
    // New (v24)
    "version",
    "theme",
    "accent",
    "header-bar",
    "panel-default",
    "playlist-mode",
    "analytics-id",
    "lang-ui",
    "data-event-id",
]

class Tv4amPlayer extends HTMLElement {
    static get observedAttributes() {
        return OBSERVED_ATTRS
    }

    attributeChangedCallback(name, oldvalue, newvalue) {
        if (oldvalue !== newvalue && OBSERVED_ATTRS.includes(name)) {
            this.render()
        }
    }

    connectedCallback() {
        this.mountPoint = document.createElement("span")

        // DO NOT use shadow DOM - JWPlayer is not compatible with it.
        // The .tv4am-player-root class on PlayerLayout provides the CSS
        // isolation barrier instead.
        this.appendChild(this.mountPoint)
        this.render()
    }

    render() {
        if (!this.mountPoint) return

        const id = uuidv4()

        // Collect every observed attribute as a prop
        const props = {}
        OBSERVED_ATTRS.forEach((attr) => {
            const value = this.getAttribute(attr)
            if (value !== null) {
                // Convert kebab-case to camelCase for v24 attrs
                const propName = attr.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
                props[propName] = value
            }
        })

        console.log(`Loading TV4AM player (version=${props.version || "23"})`)

        const root = createRoot(this.mountPoint)
        root.render(<App id={id} {...props} />)
    }
}

export default Tv4amPlayer
