import React, { useEffect } from "react"

import { useTranscriptions } from "../hooks/useTranscriptions"
import { usePlaylist } from "../hooks/usePlaylist"
import { useScripts } from "../hooks/useScripts"

const LivePluginTranscripts = () => {
    const { state: transcriptionsState, actions: transcriptionsActions } = useTranscriptions()
    const { 
        transcriptions, 
        traductions,
        partialTranscription,
        partialTraduction
    } = transcriptionsState
    const { state: playlistState } = usePlaylist()
    const { currentLanguage } = playlistState
    const { state: scriptsState } = useScripts()
    const { livePlugin } = scriptsState

    // Push data to plugin if there are partial available
    useEffect(() => {
        // console.log("CURRENT LANGUAGE: ", currentLanguage)
        // console.log("LIVE PLUGIN: ", livePlugin)
        if (currentLanguage && livePlugin) {
            const activePartial = transcriptionsActions.getPartialForLang(currentLanguage)
            // console.log("===> ACTIVE PARTIAL: ", activePartial)
            if (activePartial) {
                livePlugin.sendMessage({type: "activePartial", payload: activePartial})
            }
        }
        
    }, [
        currentLanguage, 
        livePlugin,
        partialTranscription,
        partialTraduction
    ])

    // Reset partial when a new transcription or traduction arrives
    useEffect(() => {
        // if (currentLanguage && livePlugin && (transcriptions || traductions)) {
        if (currentLanguage && livePlugin) {
            const last = transcriptionsActions.getLastTranscriptionForLang(currentLanguage)
            console.log("LAST: ", last)
            if (last) {
                livePlugin.sendMessage({type: "pushLast", payload: last})
            } else {
                livePlugin.sendMessage({type: "clearPartial"})
            }
        }
        
    }, [
        currentLanguage,
        livePlugin,
        transcriptions, 
        traductions
    ])

    // This component does not render anything!
    // It is just sending messages to partial
    // when certain conditions are met
    return null
}

export default LivePluginTranscripts