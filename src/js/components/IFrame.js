import React from "react"
import { useConfig } from "../hooks/useConfig";
import { usePlaylist } from "../hooks/usePlaylist"
import getPatternKeys from "../services/getPatternKeys"

const IFrame = () => {
    const { state: config } = useConfig()
    const { state: playlistState } = usePlaylist()
    const { currentElement, currentLanguage } = playlistState
    const srcs = getPatternKeys("iframe_src", currentElement)
    const src = srcs[currentLanguage] || srcs[config.defaultLang] || srcs["en"]

    if (!src) {return null}
    return (
        <iframe className="iframe-text" src={src}></iframe>
    )
}

export default IFrame