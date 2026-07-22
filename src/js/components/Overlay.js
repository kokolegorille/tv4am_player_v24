import React, { useEffect, useState } from "react"

import { usePlayer } from "../hooks/usePlayer"

import Synthes from "./Synthes"

// DOM helper to access overlay from player node
const getOverlay = id => {
    const playerDOM = document.getElementById(id)
    const collection = playerDOM.getElementsByClassName("jw-overlays jw-reset")
    return collection.item(0)
}

const Overlay = ({id}) => {
    const { state: playerState } = usePlayer()
    const { ready } = playerState
    const [overlay, setOverlay] = useState()

    // When player is ready, retrieve overlay by DOM manipulations
    useEffect(() => {
        if (ready) {
            // Pass the id of the player element
            const overlay = getOverlay(id)

            if(overlay) { setOverlay(overlay) }
        }
        return () => console.log("Clean up")
    }, [ready])    

    return (
        <>
        {
            overlay && <Synthes overlay={overlay}/>
        }
        </>
    )
}

export default Overlay