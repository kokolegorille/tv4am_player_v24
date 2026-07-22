import React, { useEffect, useState, useRef } from "react"
import { renderMarkdown } from "../../services/safeMarkdown"
import { marked } from "marked"

/* C8.6 - Lower third broadcast (style vMix).
   Le formulaire regie n a qu un champ "Link" (overlay.content) + "Source"
   (overlay.src). Pour obtenir NOM (obligatoire) + FONCTION (optionnelle)
   + LOGO (optionnel) SANS modifier le formulaire, on adopte des
   conventions de saisie dans le champ Link:

   1) NOM et FONCTION separes par un saut de ligne OU par " | ":
        Dr Tedros Adhanom Ghebreyesus
        Directeur general, OMS
      ou:  Dr Tedros Adhanom Ghebreyesus | Directeur general, OMS

   2) LOGO optionnel via un prefixe [logo:URL] en tete du champ Link:
        [logo:https://cdn.4am.ch/who.png]
        Dr Tedros Adhanom Ghebreyesus
        Directeur general, OMS

   La 1re ligne (nom) est TOUJOURS affichee en bloc plein accent.
   S il n y a qu une ligne, seul le nom s affiche (propre, sans trou). */
const parseSynthe = (raw) => {
    let content = String(raw || "").trim()
    let logo = null

    /* logo optionnel: [logo:URL] en tete (ou n importe ou, on l extrait) */
    const logoMatch = content.match(/\[logo:\s*([^\]]+)\]/i)
    if (logoMatch) {
        logo = logoMatch[1].trim()
        content = content.replace(logoMatch[0], "").trim()
    }

    /* separation nom / fonction: saut de ligne prioritaire, sinon " | " */
    let name = content
    let role = ""
    if (content.includes("\n")) {
        const parts = content.split(/\r?\n/)
        name = (parts.shift() || "").trim()
        role = parts.join(" ").trim()
    } else if (content.includes("|")) {
        const parts = content.split("|")
        name = (parts.shift() || "").trim()
        role = parts.join(" ").trim()
    }

    return { name: name || "LINK", role, logo }
}

const SyntheContent = ({ overlay }) => {
    const { name, role, logo } = parseSynthe(overlay.content)
    return (
        <>
            {logo && (
                <div className="face-link__logo">
                    <img src={logo} alt="" />
                </div>
            )}
            <div className="face-link__body">
                <span className="face-link__name">{name}</span>
                {role && <span className="face-link__role">{role}</span>}
            </div>
        </>
    )
}

// Hooks
import { usePhx } from "../../hooks/usePhx"
import { usePlugin } from "../hooks/usePlugin"
import { usePluginElements } from "../hooks/usePluginElements"
import { usePluginPlayer  } from "../hooks/usePluginPlayer"
//
import { usePluginLiveOverlays } from "../hooks/usePluginLiveOverlays"
import { usePluginLivePolls } from "../hooks/usePluginLivePolls"
import { usePluginFaces } from "../hooks/usePluginFaces"
// 
import { usePluginLiveTranscripts } from "../hooks/usePluginLiveTranscripts"


import buildDict from "../../services/buildDict"
import { arraysEqual } from "../../services/compareObjects"

// Components
import OverlayWidget from "../components/OverlayWidget"
import Poll from "./Poll"
import FaceWidget from "../components/FaceWidget"

// Use only first n periods from faces to show synthes
const MAX_SYNTHES = 2
// the duration of the synthe appearance in miliseconds
const SYNTHE_DURATION = 5000

// The player status when considered playing
const RUNNING_STATUSES = ["play", "audioTrackChanged", "firstFrame", "buffer"]

const usePrevious = (value) => {
    const ref = useRef()
    useEffect(() => { ref.current = value })
    return ref.current
}

const Plugin = (props) => {
    const { player, config, div, setRef } = props

    const { state: pluginState, actions: pluginActions } = usePlugin()
    const { config: pluginConfig } = pluginState

    // Base
    const { state: pluginPlayerState, actions: pluginPlayerActions } = usePluginPlayer()
    const { status, time: { position } } = pluginPlayerState
    const { state: pluginElementsState, actions: pluginElementsActions } = usePluginElements()
    const [runFirstFrameCallback, setRunFirstFrameCallback] = useState()
    const { currentId, fileDict } = pluginElementsState

    const { state: pluginLiveOverlaysState, actions: pluginLiveOverlaysActions } = usePluginLiveOverlays()
    const { liveOverlays } = pluginLiveOverlaysState

    const { state: pluginLivePollsState, actions: pluginLivePollsActions } = usePluginLivePolls()
    const { livePolls } = pluginLivePollsState

    // Faces
    const { state: pluginFacesState, actions: pluginFacesActions } = usePluginFaces()
    const { faces, filteredFaces } = pluginFacesState
    const previousFaces = usePrevious(filteredFaces)

    // Websocket
    const { state: phxState, actions: phxActions } = usePhx()
    const { isConnected } = phxState
    const {
        openSocket,
        closeSocket,
        joinChannel,
        leaveChannel,
    } = phxActions

    // LiveTranscripts
    const subtitlesRef = useRef()
    const { state: liveTranscriptsState, actions: liveTranscriptsActions } = usePluginLiveTranscripts()
    const { partial, last } = liveTranscriptsState

    // Topic
    const [topic, setTopic] = useState()
    const previousTopic = usePrevious(topic)

    // Local state    
    const [socketUrl, setSocketUrl] = useState()
    const [currentElement, setCurrentElement] = useState()
    const [safeRegion, setSafeRegion] = useState()
    const [activeWidget, setActiveWidget] = useState()
    // const [runChannelCallback, setRunChannelCallback] = useState()
    // NEW REQUEST, add queue to process multiple runChannelCallback
    // 20250611
    const [queueChannelCallback, setQueueChannelCallback] = useState([])
    const [complete, setComplete] = useState(null)

    // Handlers
    const [runCallback, setRunCallback] = useState()

    // The bridge function called from main application
    const api = {
        receiveMessage(msg) {
            console.log("===> Live plugin received message:", msg)
            // handle msg
            switch (msg.type) {
                case "activePartial":
                    liveTranscriptsActions.setPartial(msg.payload)
                    break
                case "clearPartial":
                    liveTranscriptsActions.clearPartial()
                    break
                case "pushLast":
                    liveTranscriptsActions.setLast(msg.payload)
                    break
                default:
                    console.log("Unknown message type: ", msg.type)
            }
        }
    }

    // When the plugin is fully mounted, send a custom event to main application
    useEffect(() => {
        // console.log("LIVE PLUGIN IS READY WITH: ", props.config)
        if (setRef) { setRef(api) }
        player.trigger("liveScriptReady")
    }, [])

    useEffect(() => {
        if(runCallback) {
            console.log(`RUN CALLBACK ${JSON.stringify(runCallback)}`)
            pluginConfig?.callback?.(runCallback)
            // Clear callback
            setRunCallback()
        }
    }, [runCallback, pluginConfig])

    // As it is a callback, run inside an effect
    // const channelCallback = ({ topic, type, payload }) => 
    //     setRunChannelCallback({topic, type, payload})
    // const channelCallback = ({ topic, type, payload }) => 
    //     setQueueChannelCallback([...queueChannelCallback, {topic, type, payload}])
    const channelCallback = ({ topic, type, payload }) =>
        setQueueChannelCallback(prev => [...prev, { topic, type, payload }])

    useEffect(() => {
        if(
            socketUrl && 
            currentElement &&
            currentElement.enableWebSocket
        ) {
            // Time to connect to socket
            const socketOptions = {
                // params: { token },
                logger: (kind, msg, data) => (
                    // eslint-disable-next-line no-console
                    console.log(`${kind}: ${msg}`, data)
                ),
            }
            // use socket Url by default, 
            // if none is defined on the current element
            const url = currentElement.socketUrl || socketUrl
            console.log("URL ", url)
            openSocket(url, socketOptions)
        } else {
            if (isConnected) { closeSocket() }
        }
        //return () => { closeSocket() }
    }, [socketUrl, currentElement])

    useEffect(() => {
        if (partial || last) {
            let theComplete
            if (last) {
                if (partial) {
                    theComplete = last.content + ` ${partial.content}`
                } else {
                    theComplete = last.content
                }
            } else {
                if (partial) {
                    theComplete = partial.content
                } else {
                    theComplete = null
                }
            }
            setComplete(theComplete)
        }
    }, [partial, last])

    useEffect(() => {
        if (subtitlesRef.current) {
            subtitlesRef.current.scrollTop = subtitlesRef.current.scrollHeight
        }
    }, [complete])

    useEffect(() => {
        (isConnected && currentElement) ? 
            setTopic(`live_plugin:${currentElement.id}`) : 
            setTopic(null)
    }, [isConnected, currentElement])

    /* C7.6: reset the in-player subtitle when the element changes. */
    useEffect(() => {
        setComplete(null)
    }, [currentElement])

    useEffect(() => {
        if (topic) {
            console.log("TOPICS: ", previousTopic, topic)
            // // Ensure to close previous topic when it changes!
            if (previousTopic) {
                console.log("PHX: Leaving channel ", previousTopic)
                leaveChannel(previousTopic)
                pluginLiveOverlaysActions.clearLiveOverlays(null)
                pluginLivePollsActions.clearLivePolls(null)
            }
            console.log("PHX: Join channel ", topic)
            joinChannel(topic, channelCallback)
        } else {
            if (previousTopic) {
                console.log("PHX: Leaving channel ", previousTopic)
                leaveChannel(previousTopic)
                pluginLiveOverlaysActions.clearLiveOverlays(null)
                pluginLivePollsActions.clearLivePolls(null)
            }
        }
    }, [topic])

    useEffect(() => {
        console.log("RUN CHANNEL CALLBACK QUEUE CHANGE: ", queueChannelCallback.length)

        if (queueChannelCallback.length > 0) {
            const [runChannelCallback, ...tail] = queueChannelCallback

            if (runChannelCallback && typeof runChannelCallback === "object") {
                // The main channel callback handler effect
                console.log("Receive Message", runChannelCallback)
                switch (runChannelCallback.type) {
                    // Tests
                    case "ping":
                        phxActions.send(runChannelCallback.topic, "pong", {})
                        break
                    case "pong":
                        // TODO
                        break

                    // data loading
                    // One element
                    case "pushOverlay":
                        pluginLiveOverlaysActions.pushLiveOverlay(runChannelCallback.payload)
                        break

                    // Collection
                    case "pushOverlays":
                        pluginLiveOverlaysActions.pushLiveOverlays(runChannelCallback.payload)
                        break

                    // Deletion
                    case "deleteOverlay":
                        pluginLiveOverlaysActions.deleteLiveOverlay(runChannelCallback.payload)
                        break

                    // One element
                    case "pushPoll":
                        pluginLivePollsActions.pushLivePoll(runChannelCallback.payload)
                        break

                    // Collection
                    case "pushPolls":
                        pluginLivePollsActions.pushLivePolls(runChannelCallback.payload)
                        break

                    // Deletion
                    case "deletePoll":
                        pluginLivePollsActions.deleteLivePoll(runChannelCallback.payload)
                        break

                    // Update results
                    case "updateResults":
                        pluginLivePollsActions.updateResults(runChannelCallback.payload)
                        break

                    default:
                        console.log(
                            `Unknown Event of type ${runChannelCallback.type} received on ${runChannelCallback.topic}`, 
                            runChannelCallback.type, 
                            runChannelCallback.payload)
                }
                console.log("DECREASING RUN CHANNEL CALLBACK QUEUE", tail)
                setQueueChannelCallback(tail)
            }
        }
    }, [queueChannelCallback])

    // Callback
    // When first frame event is triggered, retrieve the filename,
    // Then get id, and set current overlays
    useEffect(() => {
        if(runFirstFrameCallback) { 
            console.log("RUN FIRST FRAME CALLBACK")

            pluginPlayerActions.setStatus("firstFrame")

            // Retrieve the file
            const file = player.getPlaylistItem().file
            // Retrieve id from the file
            const id = fileDict[file]
            if (id) { 
                pluginElementsActions.setCurrentId(id) 
            }

            setRunFirstFrameCallback(false)
         }
    }, [runFirstFrameCallback])

    // Load from props
    useEffect(() => {
        if(config) { pluginActions.setConfig(config) }
    }, [config])

    // Load from props
    useEffect(() => {
        if(div) { pluginActions.setDiv(div) }
    }, [div])

    // Load safe region from player
    useEffect(() => {
        if(player) { setSafeRegion(player.getSafeRegion())}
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
    // useEffect(() => {
    //     if (div) {
    //         if((RUNNING_STATUSES.includes(status)) && 
    //             !activeWidget &&
    //             liveOverlays &&
    //             liveOverlays.length == 0) 
    //         {
    //             div.style.width = "0px"
    //             div.style.display = "none"
    //             div.style.visibility = "hidden"
    //         } else { 
    //             div.style.width = "100%"
    //             div.style.display = "block"
    //             div.style.visibility = "visible"
    //         }
    //     }
    // }, [div, status, activeWidget, liveOverlays])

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

    // Clear links when in pause, or complete
    useEffect(() => {
        if (status == "pause" || status == "complete") {
            pluginFacesActions.setFilteredFaces([])
        }
    }, [status])

    // NEW REQUEST, support for live polls
    useEffect(() => {
        if (div) {
            if((RUNNING_STATUSES.includes(status)) && 
                !activeWidget &&
                liveOverlays &&
                liveOverlays.length == 0 &&
                livePolls &&
                livePolls.length == 0  &&
                filteredFaces.length == 0) 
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
    }, [div, status, activeWidget, filteredFaces, liveOverlays, livePolls])

    useEffect(() => {
        const element = pluginElementsActions.getCurrentElement()
        console.log("ELEMENT: ", element)
        setCurrentElement(element)
    }, [currentId])

    // When pluginConfig has loaded, process elements
    useEffect(() => {
        if(pluginConfig?.elements) { 
            const elements = JSON.parse(pluginConfig.elements)
            pluginElementsActions.setElements(elements)
            pluginElementsActions.setFileDict(buildDict(elements))
        }
    }, [pluginConfig])

    // When pluginConfig has loaded, set socket url
    useEffect(() => {
        if(pluginConfig?.socketUrl) { 
            setSocketUrl(pluginConfig.socketUrl)
        }
    }, [pluginConfig])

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
                    pluginPlayerActions.setStatus("beforePlay")
                })
                //
                .on("play", () => pluginPlayerActions.setStatus("play"))
                .on("pause", () => pluginPlayerActions.setStatus("pause"))
                .on("complete", () => pluginPlayerActions.setStatus("complete"))
                //
                .on("firstFrame", () => setRunFirstFrameCallback(true))

            pluginPlayerActions.setPlayer(player) 
        }
    }, [player, fileDict])

    // TESTING CONFIG CALLBACK
    //
    // useEffect(() => {
    //     if(pluginConfig && pluginConfig.callback) {
    //         pluginConfig.callback({"content": "CALLING DR BEAT"})
    //     }
    // }, [pluginConfig])

    // Handlers
    const handleFaceClick = widget => {
        setRunCallback({
            "type": "trackEvent",
            "args": ["trackEvent", "FaceClick", currentId, widget.props?.overlay?.src]
        })
        setActiveWidget(widget)
    }

    const handleMobileFaceClick = overlay => {
        setRunCallback({
            "type": "trackEvent",
            "args": ["trackEvent", "FaceClick", currentId, overlay.src]
        })
        return (
            <div key={overlay.id}
                className="face-link"
                onClick={() => window.open(overlay.src, "_blank", "noopener,noreferrer")}>
                <SyntheContent overlay={overlay} />
            </div>
        )
    }

    const handleOverlayClick = widget => {
        setRunCallback({
            "type": "trackEvent",
            "args": ["trackEvent", "OverlayClick", currentId, widget.props?.overlay?.src]
        })
        setActiveWidget(widget)
    }

    const handleMobileOverlayClick = overlay => {
        setRunCallback({
            "type": "trackEvent",
            "args": ["trackEvent", "OverlayClick", currentId, overlay.src]
        })
        return (
            <div key={overlay.id} 
                className="overlay-link"  
                onClick={() => window.open(overlay.src, "_blank", "noopener,noreferrer")}
                dangerouslySetInnerHTML={renderMarkdown(overlay.content || "LINK")} />
        )
    }

    // if (! status || status == "pause") { return null }
    if (status == "pause") { 
        return (
            <div className="widget-wrapper">
                <FaceWidget faces={faces} /> 
            </div>
        )
    }
    if (status == "complete") { return null }
    if (
        liveOverlays?.length == 0 &&
        livePolls?.length == 0
    ) { return null }

    // Ensure the event is LIVE
    if (
        currentElement && 
        currentElement.status && 
        currentElement.status.toLowerCase() !== "live"
    ) {
        return null
    }

    if (activeWidget) {
        return (
            <div className="widget-wrapper">
                {activeWidget}
            </div>
        )
    }

    const overlayLinks = liveOverlays ? 
        liveOverlays.filter(overlay => overlay.type == "link") :
        []
    const faceLinks = liveOverlays ? 
        liveOverlays.filter(overlay => overlay.type == "synthe") :
        []

    // NEW REQUEST
    // 20250610, add text_left and text_right types
    // They are not links, but markdown only
    const textLeftLinks = liveOverlays ? 
        liveOverlays.filter(overlay => overlay.type == "text_left") :
        []

    const textRightLinks = liveOverlays ? 
        liveOverlays.filter(overlay => overlay.type == "text_right") :
        []

    return (
        <div className="widget-wrapper">
            <div className="widget-links">
                {
                    textLeftLinks?.length > 0 &&
                    <div className="text-left-links">
                        {
                            textLeftLinks.map(overlay => (
                                <div
                                    key={overlay.id} 
                                    className="text-left-link"  
                                    dangerouslySetInnerHTML={renderMarkdown(overlay.content || "TEXT LEFT")}
                                >

                                </div>
                            ))
                        }
                    </div>
                }
                {
                    textRightLinks?.length > 0 &&
                    <div className="text-right-links">
                        {
                            textRightLinks.map(overlay => (
                                <div
                                    key={overlay.id} 
                                    className="text-right-link"  
                                    dangerouslySetInnerHTML={renderMarkdown(overlay.content || "TEXT LEFT")}
                                >

                                </div>
                            ))
                        }
                    </div>
                }

                {
                    faceLinks?.length > 0 &&
                    !pluginPlayerActions.isIphone() && 
                    !pluginPlayerActions.isIpad() &&
                    <div className="face-links">
                        { faceLinks
                            .map(overlay => (
                            <div key={overlay.id}
                            className="face-link"
                            onClick={() => handleFaceClick(
                                <OverlayWidget
                                    overlay={overlay}
                                    onCloseCallback={setActiveWidget} />
                            )}>
                                {/* C8.6: nom (bloc accent) + fonction + logo
                                    optionnel, parses depuis overlay.content
                                    via SyntheContent (conventions de saisie
                                    dans le champ Link du formulaire regie). */}
                                <SyntheContent overlay={overlay} />
                            </div>
                        ))}
                    </div>
                }
                {
                    faceLinks?.length > 0 &&
                    (pluginPlayerActions.isIphone() || pluginPlayerActions.isIpad()) &&
                    <div className="face-links">
                        { faceLinks.map(overlay => handleMobileFaceClick(overlay))}
                    </div>
                }

                {
                    overlayLinks?.length > 0 &&
                    !pluginPlayerActions.isIphone() && 
                    !pluginPlayerActions.isIpad() &&
                    <div className="overlay-links">
                        { overlayLinks
                            .map(overlay => (
                            <div key={overlay.id} 
                            className="overlay-link"  
                            onClick={() => handleOverlayClick(
                                <OverlayWidget 
                                    overlay={overlay}
                                    onCloseCallback={setActiveWidget} />
                            )}
                            dangerouslySetInnerHTML={renderMarkdown(overlay.content || "LINK")} />
                        ))}
                    </div>
                }
                {
                    overlayLinks?.length > 0 &&
                    (pluginPlayerActions.isIphone() || pluginPlayerActions.isIpad()) &&
                    <div className="overlay-links">
                        { overlayLinks.map(overlay => handleMobileOverlayClick(overlay))}
                    </div>
                }
            </div>
            <div className="widget-polls">
                {
                    livePolls && livePolls.length > 0 &&
                    <div className="polls">
                        {
                            livePolls.map(poll => (
                                <Poll key={poll.id} poll={poll} topic={topic} />
                            ))
                        }
                    </div>
                }
            </div>
            {
                complete &&
                <div className="subtitles" ref={subtitlesRef}>{complete}</div>
            }
        </div>
    )
}

export default Plugin
