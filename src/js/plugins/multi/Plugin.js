import React, { useEffect, useState, useRef } from "react"
import { renderMarkdown } from "../../services/safeMarkdown"
import { marked } from "marked"

// Hooks
import { usePlugin } from "../hooks/usePlugin"
import { usePluginPlayer  } from "../hooks/usePluginPlayer"
import { usePluginElements } from "../hooks/usePluginElements"

// Custom Hooks
import { usePluginFaces } from "../hooks/usePluginFaces"
import { usePluginOverlays } from "../hooks/usePluginOverlays"

// Services
import buildDict from "../../services/buildDict"
import { arraysEqual } from "../../services/compareObjects"

// Components
import FaceWidget from "../components/FaceWidget"
import OverlayWidget from "../components/OverlayWidget"
import SyntheContent from "../components/SyntheContent"

// Use only first n periods from faces to show synthes
const MAX_SYNTHES = 2
// the duration of the synthe appearance in miliseconds
const SYNTHE_DURATION = 5000

// The player status when considered playing
const RUNNING_STATUSES = ["play", "audioTrackChanged", "firstFrame", "buffer"]

// Presists some state in ref
const usePrevious = (value) => {
    const ref = useRef()
    useEffect(() => { ref.current = value })
    return ref.current
}

const Plugin = (props) => {
    const { player, config, div, setRef } = props

    const { state: pluginState, actions: pluginActions } = usePlugin()
    const { config: pluginConfig } = pluginState
    const { state: pluginPlayerState, actions: pluginPlayerActions } = usePluginPlayer()
    const { status, time: { position } } = pluginPlayerState
    const { state: pluginElementsState, actions: pluginElementsActions } = usePluginElements()
    const { currentId, fileDict } = pluginElementsState
    // Local state
    const [currentElement, setCurrentElement] = useState()
    const [runFirstFrameCallback, setRunFirstFrameCallback] = useState()
    const [safeRegion, setSafeRegion] = useState()
    const [activeWidget, setActiveWidget] = useState()

    // Faces
    const { state: pluginFacesState, actions: pluginFacesActions } = usePluginFaces()
    const { faces, filteredFaces } = pluginFacesState
    const previousFaces = usePrevious(filteredFaces)

    // Overlays
    const { state: pluginOverlaysState, actions: pluginOverlaysActions } = usePluginOverlays()
    const { overlays, currentOverlays, filteredOverlays } = pluginOverlaysState
    const previousOverlays = usePrevious(filteredOverlays)

    // Handlers
    const [runCallback, setRunCallback] = useState()

    // The bridge function called from main application
    const api = {
        receiveMessage(msg) {
            console.log("Multi plugin received message:", msg)
            // handle msg
        }
    }

    // When the plugin is fully mounted, send a custom event to main application
    useEffect(() => {
        // console.log("MULTI PLUGIN IS READY WITH: ", props.config)
        if (setRef) { setRef(api) }
        player.trigger("multiScriptReady")
    }, [])

    useEffect(() => {
        if(runCallback) {
            console.log(`RUN CALLBACK ${JSON.stringify(runCallback)}`)
            pluginConfig?.callback?.(runCallback)
            // Clear callback
            setRunCallback()
        }
    }, [runCallback, pluginConfig])

    // Callback
    // When first frame event is triggered, retrieve the filename,
    // Then get id, and set current overlays
    useEffect(() => {
        if(runFirstFrameCallback) { 
            console.log("RUN FIRST FRAME CALLBACK")

            pluginPlayerActions.setStatus("firstFrame")
            // Retrieve the file
            const file = player.getPlaylistItem().file
            // console.log("DEBUG CURRENT FILE : ", file)
            // console.log("DEBUG CURRENT DICT : ", fileDict)
            // Retrieve id from the file
            const id = fileDict[file]
            // console.log("DEBUG ID : ", id)
            if (id) { 
                pluginElementsActions.setCurrentId(id) 
            }

            setRunFirstFrameCallback(false)
         }
    }, [runFirstFrameCallback])

    // Set overlays when currentId changes
    useEffect(() => {
        if(currentId) { 
            // console.log("DEBUG ID : ", currentId)
            const currentOverlays = pluginOverlaysActions.findById(overlays, currentId)

            // console.log("DEBUG CURRENT OVERLAYS : ", currentOverlays)
            // Reset if current overlays are not found
            currentOverlays && currentOverlays.overlays ?
                pluginOverlaysActions.setCurrentOverlays(currentOverlays.overlays) :
                pluginOverlaysActions.setCurrentOverlays([]) 
         } else {
            pluginOverlaysActions.setCurrentOverlays([]) 
         }
    }, [currentId])

    // Load faces when current id changes
    // Load from bios attribute
    useEffect(() => {
        if(currentId) { 
            const currentElement = pluginElementsActions.getCurrentElement()
            currentElement && currentElement.bios && ! currentElement.disableFaces ?
                pluginFacesActions.fetchFaces(currentElement.bios) :
                pluginFacesActions.setFaces([])
         } else {
            pluginFacesActions.setFaces([])
         }
    }, [currentId])

    // Filter faces
    useEffect(() => {
        if (RUNNING_STATUSES.includes(status) && position) {
            const compare = (a, b) => {
                if (a.start_msec < b.start_msec) return -1
                if (a.start_msec > b.start_msec) return 1
                return 0
            }
            const filtered = faces.filter(
                face => (
                    // CHECK ALL PERIODS
                    // face.periods.some(
                    //     p => (position >= (p.start_msec / 1000)) && 
                    //         (position < (p.end_msec / 1000))
                    // )

                    // NEW REQUEST: Take only first 2 periods to show the synthes
                    // Check only firsts n synthes, for a given duration
                    face.periods
                        .sort(compare)
                        .slice(0, MAX_SYNTHES - 1)
                        .some(
                        p => (position >= (p.start_msec / 1000)) && 
                            (position < ((p.start_msec + SYNTHE_DURATION)/ 1000))
                    )
                )
            )
            
            if (filtered && previousFaces && ! arraysEqual(filtered, previousFaces)) {
                pluginFacesActions.setFilteredFaces(filtered)
            } 
        } else {
            position ?
                console.log("Non running status : ", status) :
                console.log("Position not set for status : ", status)
        }
    }, [status, position])

    // Filter overlays
    useEffect(() => {
        if (RUNNING_STATUSES.includes(status) && position) {
            const filtered = currentOverlays.filter(
                overlay => overlay.mode == "play" && 
                (
                    ! overlay.hasOwnProperty("start_msec") ||
                    position >= (overlay.start_msec / 1000)
                ) && 
                (
                    ! overlay.hasOwnProperty("end_msec") ||
                    position < (overlay.end_msec / 1000)
                )
            )
            if (filtered && previousOverlays && ! arraysEqual(filtered, previousOverlays)) {
                pluginOverlaysActions.setFilteredOverlays(filtered)
            }
        } else {
            position ?
                console.log("Non running status : ", status) :
                console.log("Position not set for status : ", status)
        }
    }, [status, position])

    // When current overlays change, check if it contains data
    useEffect(() => {
        if (currentOverlays.length == 0) {
            pluginOverlaysActions.setFilteredOverlays([])
        }
    }, [currentOverlays])

    // Clear links when in pause, or complete
    useEffect(() => {
        if (status == "pause" || status == "complete") {
            pluginFacesActions.setFilteredFaces([])
            pluginOverlaysActions.setFilteredOverlays([])
        }
    }, [status])

    // Load from props
    useEffect(() => {
        if(config) { pluginActions.setConfig(config) }
    }, [config])

    // Load from props
    useEffect(() => {
        if(div) { 
            pluginActions.setDiv(div) 
        }
    }, [div])

    // Load safe region from player
    useEffect(() => {
        if(player) { setSafeRegion(player.getSafeRegion())}
    }, [player])

    // Load environment from player
    useEffect(() => {
        if(player) { 
            const environment = player.getEnvironment()
            pluginPlayerActions.setEnvironment(environment) 
        }
    }, [player])

    // On resize
    useEffect(() => {
        if(div && safeRegion) { 
            div.style.top = 0
            div.style.left = 0

            div.style.minWidth = safeRegion.width
            div.style.maxWidth = "100%"
            div.style.width = "100%"
            div.style.height = safeRegion.height
            // div.style.height = "calc(100% - 55px)"
        }
    }, [div, safeRegion])

    // In case there is nothing to show... reduce the width to 0
    useEffect(() => {
        if (div) {
            if(
                RUNNING_STATUSES.includes(status) && 
                !activeWidget &&
                filteredFaces.length == 0 
                && filteredOverlays.length == 0) 
            {
                div.style.width = "0px"
                div.style.display = "none"
                div.style.visibility = "hidden"
            } else { 
                div.style.width = "100%"
                div.style.display = "block"
                div.style.visibility = "visible"
            }
        }
    }, [div, status, activeWidget, filteredFaces, filteredOverlays])

    // useEffect(() => {
    //     const element = pluginElementsActions.getCurrentElement()
    //     console.log("ELEMENT: ", element)
    //     setCurrentElement(element)
    // }, [currentId])

    useEffect(() => {
        if (currentId) {
            const element = pluginElementsActions.getCurrentElement()
            console.log("ELEMENT: ", element)
            setCurrentElement(element)
        } else {
            setCurrentElement(null)
        }
    }, [currentId])

    // Load from props
    useEffect(() => {
        // const cb = evt => {
        //     console.log("EVT: ", evt)
        // }

        // You need fileDict to be available to set callbacks
        if(player && fileDict) { 
            // Callbacks
            player
                // .on("all", cb)
                .on("time", e => pluginPlayerActions.setTime(e))
                .on("seek", () => pluginPlayerActions.setStatus("seek"))
                .on("playAttemptFailed", () => pluginPlayerActions.setStatus("playAttemptFailed"))
                .on("buffer", () => pluginPlayerActions.setStatus("buffer"))
                .on("idle", () => pluginPlayerActions.setStatus("idle"))
                .on("error", () => pluginPlayerActions.setStatus("error"))
                .on("warning", () => pluginPlayerActions.setStatus("warning"))
                .on("audioTrackChanged", () => pluginPlayerActions.setStatus("audioTrackChanged"))
                .on("beforePlay", () => {
                    // Cleanup previous faces before play
                    pluginFacesActions.setFilteredFaces([])
                    // Cleanup previous overlays before play
                    pluginOverlaysActions.setFilteredOverlays([])
                    pluginPlayerActions.setStatus("beforePlay")
                })
                //
                .on("play", () => {
                    pluginPlayerActions.setStatus("play")
                })
                .on("pause", () => pluginPlayerActions.setStatus("pause"))
                .on("complete", () => pluginPlayerActions.setStatus("complete"))
                //
                .on("firstFrame", () => setRunFirstFrameCallback(true))
                //
                .on("resize", () => { setSafeRegion(player.getSafeRegion())})

            pluginPlayerActions.setPlayer(player) 
        }
    }, [player, fileDict])

    // When pluginConfig has loaded, process elements
    useEffect(() => {
        if(pluginConfig && pluginConfig.elements) { 
            const elements = JSON.parse(pluginConfig.elements)
            pluginElementsActions.setElements(elements)
            pluginElementsActions.setFileDict(buildDict(elements))
        }
    }, [pluginConfig])

    // When pluginConfig has loaded, process overlays
    useEffect(() => {
        if(pluginConfig && pluginConfig.overlays) { 
            pluginOverlaysActions.setOverlays(JSON.parse(pluginConfig.overlays)) 
        }
    }, [pluginConfig])

    // Handlers
    const handleFaceClick = widget => {
        // console.log(`ACTION WIDGET ${JSON.stringify(widget)}`)
        setRunCallback({
            "type": "trackEvent",
            "args": ["trackEvent", "FaceClick", currentId, widget.props?.face?.name]
        })
        setActiveWidget(widget)
    }

    const handleMobileOverlayClick = overlay => {
        // console.log(`ACTION MOBILE FACE ${JSON.stringify(overlay)}`)
        setRunCallback({
            "type": "trackEvent",
            "args": ["trackEvent", "OverlayClick", currentId, overlay.src]
        })
        return (
            <div key={overlay.id} 
                className="overlay-link"  
                onClick={()=> window.open(overlay.src, "_blank", "noopener,noreferrer")}
                dangerouslySetInnerHTML={renderMarkdown(overlay.content)} />
        )
    }

    const handleOverlayClick = widget => {
        // console.log(`ACTION WIDGET ${JSON.stringify(widget)}`)
        setRunCallback({
            "type": "trackEvent",
            "args": ["trackEvent", "OverlayClick", currentId, widget.props?.overlay?.src]
        })
        setActiveWidget(widget)
    }

    // Ensure the event is VOD
    if (
        currentElement && 
        currentElement.status && 
        currentElement.status.toLowerCase() !== "vod"
    ) {
        return null
    }

    if (status == "pause") { 
        return (
            <div className="widget-wrapper">
                <FaceWidget faces={faces} /> 
            </div>
        )
    }
    
    if (status == "complete") { 
        return (
            <div className="widget-wrapper">
                <FaceWidget faces={faces} />
            </div>
        ) 
    }

    if (activeWidget) {
        return (
            <div className="widget-wrapper">
                {activeWidget}
            </div>
        )
    }

    if (filteredFaces.length == 0 && filteredOverlays.length == 0) {
        return null
    }

    // status => buffer, audioTrackChanged, play...
    // return (
    //     <div className="widget-wrapper">
    //         <div className="widget-links">
    //             {
    //                 filteredFaces.length > 0 && (
    //                     <div className="face-links">
    //                         {
    //                             filteredFaces.map(face => (
    //                                 <div key={face.name} 
    //                                     className="face-link" 
    //                                     onClick={() => setActiveWidget(
    //                                         <FaceWidget 
    //                                             face={face} 
    //                                             faces={faces} 
    //                                             onCloseCallback={setActiveWidget} />
    //                                     )}>
    //                                     <div className="name">{face.name}</div>
    //                                     <div className="role">{face.role}</div>
    //                                 </div>
    //                             ))
    //                         }
    //                     </div>
    //                 )
    //             }
    //             {
    //                 filteredOverlays.length > 0 && 
    //                     !pluginPlayerActions.isIphone() && 
    //                     !pluginPlayerActions.isIpad() && (
    //                     <div className="overlay-links">
    //                         {
    //                             filteredOverlays.map(overlay => (
    //                                 <div key={overlay.id} 
    //                                     className="overlay-link"  
    //                                     onClick={() => setActiveWidget(
    //                                         <OverlayWidget 
    //                                             overlay={overlay}
    //                                             onCloseCallback={setActiveWidget} />
    //                                     )}
    //                                     dangerouslySetInnerHTML = {{__html: marked.parse(overlay.content)}} />
    //                             ))
    //                         }
    //                     </div>
    //                 )
    //             }
    //             {
    //                 filteredOverlays.length > 0 && (
    //                     pluginPlayerActions.isIphone() || pluginPlayerActions.isIpad()
    //                 ) && (
    //                     <div className="overlay-links">
    //                         {
    //                             filteredOverlays.map(overlay => (
    //                                 <div key={overlay.id} 
    //                                     className="overlay-link"  
    //                                     onClick={()=> window.open(overlay.src, "_blank", "noopener,noreferrer")}
    //                                     dangerouslySetInnerHTML = {{__html: marked.parse(overlay.content)}} />
    //                             ))
    //                         }
    //                     </div>
    //                 )
    //             }
    //         </div>
    //     </div>
    // )

    /* C8.12: support du type "synthe" en VOD (aligné sur le live).
       Les overlays type "synthe" sont rendus en LOWER THIRD (comme la
       régie en live), les autres restent des overlay-links génériques.
       Avant: le type était ignoré en VOD, tout partait en overlay-link. */
    const syntheOverlays = filteredOverlays.filter(o => o.type === "synthe")
    const linkOverlays = filteredOverlays.filter(o => o.type !== "synthe")

    const handleSyntheClick = (overlay) => {
        if (!overlay.src) return
        setRunCallback({
            "type": "trackEvent",
            "args": ["trackEvent", "FaceClick", currentId, overlay.src]
        })
        if (pluginPlayerActions.isIphone() || pluginPlayerActions.isIpad()) {
            window.open(overlay.src, "_blank", "noopener,noreferrer")
        } else {
            setActiveWidget(
                <OverlayWidget
                    overlay={overlay}
                    onCloseCallback={setActiveWidget} />
            )
        }
    }

    return (
        <div className="widget-wrapper">
            <div className="widget-links">
                {
                    syntheOverlays.length > 0 && (
                        <div className="face-links">
                            {
                                syntheOverlays.map(overlay => (
                                    <div key={overlay.id}
                                        className="face-link"
                                        onClick={() => handleSyntheClick(overlay)}>
                                        <SyntheContent overlay={overlay} />
                                    </div>
                                ))
                            }
                        </div>
                    )
                }
                {
                    filteredFaces.length > 0 && (
                        <div className="face-links">
                            {
                                filteredFaces.map(face => (
                                    <div key={face.name}
                                        className="face-link"
                                        onClick={() => handleFaceClick(
                                            <FaceWidget
                                                face={face}
                                                faces={faces}
                                                onCloseCallback={setActiveWidget} />
                                        )}>
                                        {/* C8.12: markup aligné sur la structure
                                            CSS C8.8 (face-link__body/name/role).
                                            L'ancien markup plat (.name/.role)
                                            rendait le synthé sans fond depuis la
                                            refonte CSS -> invisible en VOD.
                                            Garde-fou anti-doublon role==name
                                            (cohérent FaceWidget C8.10). */}
                                        <div className="face-link__body">
                                            <span className="face-link__name">{face.name}</span>
                                            {
                                                face.role &&
                                                String(face.role).trim().toLowerCase() !==
                                                    String(face.name || "").trim().toLowerCase() &&
                                                <span className="face-link__role">{face.role}</span>
                                            }
                                        </div>
                                    </div>
                                ))
                            }
                        </div>
                    )
                }
                {
                    linkOverlays.length > 0 &&
                        !pluginPlayerActions.isIphone() &&
                        !pluginPlayerActions.isIpad() && (
                        <div className="overlay-links">
                            {
                                linkOverlays.map(overlay => (
                                    <div key={overlay.id}
                                        className="overlay-link"  
                                        onClick={() => handleOverlayClick(
                                            <OverlayWidget 
                                                overlay={overlay}
                                                onCloseCallback={setActiveWidget} />
                                        )}
                                        dangerouslySetInnerHTML={renderMarkdown(overlay.content)} />
                                ))
                            }
                        </div>
                    )
                }
                {
                    linkOverlays.length > 0 && (
                        pluginPlayerActions.isIphone() || pluginPlayerActions.isIpad()
                    ) && (
                        <div className="overlay-links">
                            {
                                linkOverlays.map(overlay => handleMobileOverlayClick(overlay))
                            }
                        </div>
                    )
                }
            </div>
        </div>
    )
}

export default Plugin