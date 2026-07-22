import React, { useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
// import { flushSync } from "react-dom"

import { usePlayer } from "../hooks/usePlayer"
import { usePlaylist } from "../hooks/usePlaylist"

// DOM helper to access overlay from player node
const getOverlay = id => {
    const playerDOM = document.getElementById(id)
    const collection = playerDOM.getElementsByClassName("jw-overlays jw-reset")
    return collection.item(0)
}

const Content = ({text}) => <div onClick={() => console.log(text)}>{text}</div>

// const appendMenu = (element, text) => {
//     const container = document.createElement("div")
//     container.classList.add("jw-plugin-related");

//     // TEXT
//     // container.appendChild(document.createTextNode(text))
//     container.innerHTML = text
//     // container.appendChild(text)

//     // MARKDOWN TEXT
//     // container.innerHTML = marked.parse(text)

//     element.appendChild(container)
// }

const appendMenu = (element, text) => {
    const container = document.createElement("div")
    // container.classList.add("jw-plugin-related")
    container.classList.add("custom-menu")
    // container.classList.add("jw-plugin-related")

    // TEXT
    // container.appendChild(document.createTextNode(text))
    // container.innerHTML = text
    // container.appendChild(text)

    // MARKDOWN TEXT
    // container.innerHTML = marked.parse(text)

    const root = createRoot(container)

    // react-dom.development.js:86 Warning: flushSync was called from inside a lifecycle method. 
    // React cannot flush when React is already rendering. 
    // Consider moving this call to a scheduler task or micro task.
    // flushSync(() => {
    //     root.render(<Content text={text} />)
    // })

    queueMicrotask(() => {
        root.render(<Content text={text} />)
    })

    // root.render(<Content text={text} />)

    element.appendChild(container)
}

const removeMenu = element => {
    const elements = element.getElementsByClassName("custom-menu");
    while(elements.length > 0){
        elements[0].parentNode.removeChild(elements[0]);
    }

}

const Menus = ({overlay}) => {
    const { state: playlistState } = usePlaylist()
    const { currentCustomMenu } = playlistState

    useEffect(() => {
        if(currentCustomMenu) {
            // console.log(currentCustomMenu)

            removeMenu(overlay)
            appendMenu(overlay, currentCustomMenu)
        } else {
            // console.log("NO MENU")
            removeMenu(overlay)
        }
    }, [currentCustomMenu])

    return null
}

const CustomMenus = ({id}) => {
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
            overlay && <Menus overlay={overlay}/>
        }
        </>
    )
}

export default CustomMenus