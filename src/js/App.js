/**
 * App.js - v24-aware entry point
 *
 * BACKWARDS COMPATIBLE
 *   When `version="24"` is set on the Web Component, the new PlayerLayout
 *   is rendered.
 *   Otherwise (default), the legacy ExtendedPlayer is rendered exactly as
 *   before. Existing v23 events are not affected by the v24 rollout.
 *
 * INTEGRATION
 *   Replace `src/js/App.js` in the player codebase with this file.
 *   Keep the existing providers (ConfigProvider, PlayerProvider, etc).
 */

import React from "react"

import "../css/app.scss"

// Initialize i18n translations
import "./services/i18n"

// Providers (unchanged from v23)
import ConfigProvider from "./hooks/useConfig"
import PlayerProvider from "./hooks/usePlayer"
import PlaylistProvider from "./hooks/usePlaylist"
import PhxProvider from "./hooks/usePhx"
import ThemeProvider from "./hooks/useTheme"
import OverlaysProvider from "./hooks/useOverlays"
import TranscriptionsProvider from "./hooks/useTranscriptions"
import ExtendedPlayerProvider from "./hooks/useExtendedPlayer"
import ScriptsProvider from "./hooks/useScripts"

// Error Boundary (unchanged)
import ErrorBoundary from "./components/ErrorBoundary"

// Legacy player (v23)
import ExtendedPlayer from "./components/ExtendedPlayer"

// New v24 layout
import PlayerLayout from "./components/v24/PlayerLayout"

const App = (props) => {
    const isV24 = props.version === "24" || props.version === 24

    return (
        <ErrorBoundary>
            <ConfigProvider>
                <PlaylistProvider>
                    <PhxProvider>
                        <PlayerProvider>
                            <ThemeProvider>
                                <OverlaysProvider>
                                    <TranscriptionsProvider>
                                        <ScriptsProvider>
                                            <ExtendedPlayerProvider>
                                                {isV24
                                                    ? <PlayerLayout {...props} />
                                                    : <ExtendedPlayer {...props} />
                                                }
                                            </ExtendedPlayerProvider>
                                        </ScriptsProvider>
                                    </TranscriptionsProvider>
                                </OverlaysProvider>
                            </ThemeProvider>
                        </PlayerProvider>
                    </PhxProvider>
                </PlaylistProvider>
            </ConfigProvider>
        </ErrorBoundary>
    )
}

export default App
