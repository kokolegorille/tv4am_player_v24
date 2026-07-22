import React from "react"

import ErrorBoundary from "../shared/ErrorBoundary"
import PluginProvider from "../hooks/usePlugin"
import PluginPlayerProvider from "../hooks/usePluginPlayer"
import PluginElementsProvider from "../hooks/usePluginElements"
//
import PluginFacesProvider from "../hooks/usePluginFaces"
import PluginOverlaysProvider from "../hooks/usePluginOverlays"

import Plugin from "./Plugin"

const App = props => {
    return (
        <ErrorBoundary>
            <PluginPlayerProvider>
                <PluginProvider>
                    <PluginElementsProvider>
                        <PluginFacesProvider>
                            <PluginOverlaysProvider>
                                <Plugin {...props} />
                            </PluginOverlaysProvider>
                        </PluginFacesProvider>
                    </PluginElementsProvider>
                </PluginProvider>
            </PluginPlayerProvider>
        </ErrorBoundary>
    )
}

export default App