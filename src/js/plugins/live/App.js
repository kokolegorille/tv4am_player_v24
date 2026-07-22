import React from "react"

import ErrorBoundary from "../shared/ErrorBoundary"
import PluginProvider from "../hooks/usePlugin"
import PluginPlayerProvider from "../hooks/usePluginPlayer"
import PluginElementsProvider from "../hooks/usePluginElements"
import Plugin from "./Plugin"

import PhxProvider from "../../hooks/usePhx"
import PluginLiveOverlaysProvider from "../hooks/usePluginLiveOverlays"
import PluginLivePollsProvider from "../hooks/usePluginLivePolls"
//
import PluginFacesProvider from "../hooks/usePluginFaces"
//
import PluginLiveTranscriptsProvider from "../hooks/usePluginLiveTranscripts"

const App = props => {
    return (
        <ErrorBoundary>
            <PhxProvider>
                <PluginPlayerProvider>
                    <PluginProvider>
                        <PluginLiveOverlaysProvider>
                            <PluginLivePollsProvider>
                                <PluginFacesProvider>
                                    <PluginElementsProvider>
                                        <PluginLiveTranscriptsProvider>
                                            <Plugin {...props} />
                                        </PluginLiveTranscriptsProvider>
                                    </PluginElementsProvider>
                                </PluginFacesProvider>
                            </PluginLivePollsProvider>
                        </PluginLiveOverlaysProvider>
                    </PluginProvider>
                </PluginPlayerProvider>
            </PhxProvider>
        </ErrorBoundary>
    )
}

export default App