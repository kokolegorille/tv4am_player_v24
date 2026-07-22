import React, { useState, useEffect } from "react"
import { renderMarkdown } from "../services/safeMarkdown"

import { usePlaylist } from "../hooks/usePlaylist"

const Summary = () => {
    const { state: playlistState } = usePlaylist()
    const { summaryFile } = playlistState

    const [content, setContent ] = useState()
    useEffect(() => {
        if (summaryFile) {
            fetch(summaryFile)
                .then(response => {
                    if (response.ok) { return response.text() }
                    throw new Error("Something went wrong")
                })
                .then(text => setContent(text))
                .catch(() => console.log("Fetch error"))
        }
        return () => console.log("Clean up")
    }, [summaryFile])

    return (
        <div className="markdown-body summary">
            {
                content &&
                <div dangerouslySetInnerHTML={renderMarkdown(content)} />
            }
        </div>
    )
}

export default Summary