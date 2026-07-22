import { useEffect, useState, useRef } from "react"
import { marked } from "marked"
import { renderMarkdown } from "../services/safeMarkdown"

import { usePlayer } from "../hooks/usePlayer"
import { usePlaylist } from "../hooks/usePlaylist"
import { arraysEqual } from "../services/compareObjects"

// Presists some state in ref
const usePrevious = value => {
    const ref = useRef()
    useEffect(() => {
        ref.current = value
    }, [value])
    return ref.current
}

// Request is to use inline markdown text from VTT file,
// Because it is a Html string, use innerHtml instead of creating nodes.
const appendSynthe = (element, text) => {
    const synthe = document.createElement("div")
    synthe.classList.add("synthe");

    // TEXT
    // synthe.appendChild(document.createTextNode(text))

    // MARKDOWN TEXT
    /* C8.11 (audit): sanitization obligatoire - marked.parse brut permettait
       l injection HTML depuis les fichiers synthes (VTT). On passe par le
       sanitizer central (DOMPurify + fallback strict). */
    synthe.innerHTML = renderMarkdown(text).__html

    element.appendChild(synthe)
}

// DOM helper to remove synthes
const removeSynthe = element => {
    const elements = element.getElementsByClassName("synthe");
    while(elements.length > 0){
        elements[0].parentNode.removeChild(elements[0]);
    }
}

const Synthes = ({overlay}) => {
    const { state: playerState } = usePlayer()
    const { state: playlistState } = usePlaylist()

    const { time: { position }} = playerState
    const { synthes } = playlistState
    
    const [filteredSynthes, setFilteredSynthes] = useState()
    // Allow synthes's comparaison as previous value
    const previous = usePrevious(filteredSynthes)
    const [change, setChange] = useState()

    useEffect(() => {
        if (filteredSynthes && filteredSynthes.length > 0) {
            removeSynthe(overlay)
            filteredSynthes.forEach(synthe => appendSynthe(overlay, synthe.text))
        } else {
            removeSynthe(overlay)
        }
    }, [change])

    useEffect(() => {
        if (position) {
            const filtered = synthes.filter(synthe => synthe.begin / 1000 <= position && synthe.end / 1000 > position)

            setFilteredSynthes(filtered)

            // Do not change if filtered is equal to previous 
            // This allow debouncing synthes changes
            if (filtered && previous && ! arraysEqual(filtered, previous)) {
                setChange(!change)
            }   
        }
    }, [position])

    return null
}

export default Synthes

