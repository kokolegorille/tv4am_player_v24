import React from "react"

import { usePlaylist } from "../hooks/usePlaylist"
import { usePlayer } from "../hooks/usePlayer"

import msecToHhMmSs from "../services/msecToHhMmSs"

const Highlight = ({highlight, className}) => {
    const { actions: playerActions } = usePlayer()

    return (
        <div className={className}>
            <a 
                className="hms" 
                onClick={() => playerActions.seek(highlight.start_msec / 1000)}>
                {msecToHhMmSs(highlight.start_msec)}
            </a>
            <span onClick={() => playerActions.seek(highlight.start_msec / 1000)}>{highlight.text}</span>
        </div>
    )
}

const Highlights = () => {
    const { state: playlistState } = usePlaylist()
    const { highlights } = playlistState

    const { state: playerState } = usePlayer()
    const { time: { position } } = playerState

    const highlightClassName = highlight => {
        return (highlight.start_msec / 1000 < position) ? "highlight past": "highlight future" 
    }

    return (
        <div className="highlights-wrapper">
            <ul className="highlights">
                {
                    highlights && 
                    highlights.map(highlight => {
                        const key = `highlight_${highlight.text}`
                        return <Highlight key={key} highlight={highlight} className={highlightClassName(highlight)} />
                    })
                }
            </ul>
        </div>
    )
}

export default Highlights