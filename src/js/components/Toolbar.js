import React from "react"
// Icons
import { 
    MdOutlineLightMode, 
    MdOutlineModeNight,
    //
    MdOutlineFullscreenExit,
    MdOutlineFullscreen,
    //
    // MdSkipNext,
    // MdSkipPrevious,
    // MdRepeat
} from "react-icons/md"

import {
    TbPlugConnected,
     TbPlugConnectedX
} from "react-icons/tb"

import { usePlayer } from "../hooks/usePlayer"
import { useTheme } from "../hooks/useTheme"
import { useConfig } from "../hooks/useConfig"
import { usePhx } from "../hooks/usePhx"
import { usePlaylist } from "../hooks/usePlaylist"

import Languages from "./Languages"

const Toolbar = () => {
    const { state: playerState, actions: playerActions } = usePlayer()
    // const { mode, status } = playerState
    const { mode } = playerState
    const { state: config } = useConfig()
    const { theme, setTheme } = useTheme()
    const { state: phxState } = usePhx()
    const { isConnected } = phxState

    const { state: playlistState } = usePlaylist()
    const { currentLanguage } = playlistState

    const isRtl = currentLanguage && (config.rtlLang || []).includes(currentLanguage)

    return (
        <nav className={isRtl ? "toolbar d-flex rtl" : "toolbar d-flex"}>
            <div>
                {
                    config.enableLanguages && <Languages />
                }
            </div>
            <div className="tools">
                {
                    mode == "normal" &&
                    <a onClick={() => playerActions.setMode("cinema")} className="disableMode" title="mode cinema">
                        <MdOutlineFullscreen />
                    </a>
                }
                {
                    mode == "cinema" &&
                    <a onClick={() => playerActions.setMode("normal")} className="disableMode" title="default display">
                        <MdOutlineFullscreenExit />
                    </a>
                }
                {

					config.enableNetwork && isConnected && <TbPlugConnected className="disableMode" />
                }
                {
                    config.enableNetwork && !isConnected && <TbPlugConnectedX className="disableMode" />
                }
                <a onClick={() => setTheme(theme==="light" ? "dark" : "light")} className="disableDark" title="switch display mode">
                    {
                        theme == "dark" && <MdOutlineModeNight />
                    }
                    {
                        theme == "light" && <MdOutlineLightMode />
                    }
                </a>
            </div>
        </nav>
    )
}

export default Toolbar
