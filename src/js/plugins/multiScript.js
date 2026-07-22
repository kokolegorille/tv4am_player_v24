import React from "react"
import { createRoot } from "react-dom/client"

import App from "./multi/App"

function initPlugin(player, config, div) {
    console.log("Start Multi plugin...")

    let reactAppRef = null

    function setup(evt) {
        // console.log("Setup plugin")
        // console.log("config: ", config)
        // console.log("evt: ", evt)

        // Set the div styles
        div.style.width = "100%"
        // div.style.height = "100%"

        // Mount point
        let mountPoint = document.createElement("div")
        mountPoint.setAttribute("id", `bg_${player.id}`)
        mountPoint.setAttribute("class", "plugin-mountpoint")
        mountPoint.style.width = "100%"
        mountPoint.style.height = "100%"
        mountPoint.style.visibility = "visible"

        div.appendChild(mountPoint)

        // Render plugin
        const root = createRoot(mountPoint)
        root.render(
            <App player={player} 
                config={config} 
                div={div}
                setRef={ref => reactAppRef = ref} />
        )

        // Expose a public method on the plugin instance
        player.getPlugin("multiScript").sendMessage = (msg) => {
            if (reactAppRef?.receiveMessage) {
                reactAppRef.receiveMessage(msg)
            } else {
                console.warn("Multi plugin not ready to receive message")
            }
        }
    }

    // Events
    player.on("ready", setup)
}

const registerPluginGenericScript = window.jwplayerPluginJsonp || window.jwplayer().registerPlugin

registerPluginGenericScript("multiScript", "8.0", initPlugin)