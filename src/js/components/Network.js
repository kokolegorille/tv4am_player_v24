import { useEffect, useState, useRef } from "react"

import { usePhx } from "../hooks/usePhx"
import { usePlaylist } from "../hooks/usePlaylist"
import { usePlayer } from "../hooks/usePlayer"
import { useTranscriptions } from "../hooks/useTranscriptions"
import { useConfig } from "../hooks/useConfig"

const usePrevious = (value) => {
    const ref = useRef();
    useEffect(() => {
      ref.current = value;
    });
    return ref.current;
}

// Websocket routing system
const Network = () => {
    const { state: phxState, actions: phxActions } = usePhx()
    const { isConnected } = phxState
    const [topic, setTopic] = useState()
    const previousTopic = usePrevious(topic)
    const {
        openSocket,
        closeSocket,
        joinChannel,
        leaveChannel,
    } = phxActions

    const { state: config } = useConfig()
    const { socketUrl } = config

    const { state: playlistState } = usePlaylist()
    // const { currentElement, currentLanguage } = playlistState
    const { currentElement } = playlistState

    // const [runChannelCallback, setRunChannelCallback] = useState()
    // NEW REQUEST, add queue to process multiple runChannelCallback
    // 20250611
    const [queueChannelCallback, setQueueChannelCallback] = useState([])

    // const { state: playerState, actions: playerActions } = usePlayer()
    const { actions: playerActions } = usePlayer()

    // const { state: transcriptionsState, actions: transcriptionsActions } = useTranscriptions()
    const { actions: transcriptionsActions } = useTranscriptions()
    // const { transcriptions } = transcriptionsState

    // C7.5: reset ALL live transcriptions/traductions when the current
    // element changes. Without this, the transcription accumulated for a
    // previous live element (e.g. Live 2 with transcription) stayed in state
    // and was displayed under a different element that should have none
    // (e.g. Live 1). The id check makes it fire once per element change.
    const prevTranscriptElementIdRef = useRef(null)
    useEffect(() => {
        const id = currentElement && currentElement.id
        if (prevTranscriptElementIdRef.current === id) return
        prevTranscriptElementIdRef.current = id
        try {
            if (transcriptionsActions && typeof transcriptionsActions.deleteAllTranscriptions === "function") {
                transcriptionsActions.deleteAllTranscriptions()
            }
            if (transcriptionsActions && typeof transcriptionsActions.deleteAllTraductions === "function") {
                transcriptionsActions.deleteAllTraductions()
            }
        } catch (_) { /* never block the element change on a reset error */ }
    }, [currentElement])

    // As it is a callback, run inside an effect
    // const channelCallback = ({ topic, type, payload }) => 
    //     setRunChannelCallback({topic, type, payload})
    // const channelCallback = ({ topic, type, payload }) =>
    //     setQueueChannelCallback(prev => [...prev, { topic, type, payload }])

    // const channelCallback = ({ topic, type, payload }) => {
    //     console.log("QUEUE CHANNEL CALLBACK ADDING: ", { topic, type, payload })
    //     setQueueChannelCallback(prev => [...prev, { topic, type, payload }])
    // }

    // const queueRef = useRef([])

    const channelCallback = ({ topic, type, payload }) => {
        // console.log("QUEUE CHANNEL CALLBACK ADDING: ", { topic, type, payload })

        // queueRef.current.push({ topic, type, payload })

        // setQueueChannelCallback(prev => ([...prev, { topic, type, payload }]))

        setQueueChannelCallback(prev => {
            console.log("PREVIOUS QUEUE: ", prev)
            console.log("ADD QUEUE: ", { topic, type, payload })
            const newQueue = [...prev, { topic, type, payload }]
            console.log("NEW QUEUE: ", newQueue)
            return newQueue
        })
    }

//    useEffect(() => {
//         console.log("RUN CHANNEL CALLBACK QUEUE CHANGE: ", queueChannelCallback.length)

//         if (queueChannelCallback.length > 0) {
//             const [runChannelCallback, ...tail] = queueChannelCallback

//             if(!!runChannelCallback) {
//                 // The main channel callback handler effect
//                 console.log("Receive Message", runChannelCallback)
//                 switch (runChannelCallback.type) {
//                     // Tests
//                     case "ping":
//                         phxActions.send(runChannelCallback.topic, "pong", {})
//                         break
//                     case "pong":
//                         // TODO
//                         break

//                     // Console
//                     case "play":
//                         playerActions.play()
//                         break
//                     case "pause":
//                         playerActions.pause()
//                         break

//                     // data loading
//                     // One element
//                     case "pushTranscription":
//                         transcriptionsActions.pushTranscription(runChannelCallback.payload)
//                         break

//                     // Collection
//                     case "pushTranscriptions":
//                         transcriptionsActions.pushTranscriptions(runChannelCallback.payload)
//                         break

//                     // One element
//                     case "pushTraduction":
//                         transcriptionsActions.pushTraduction(runChannelCallback.payload)
//                         break

//                     case "pushTraductions":
//                         transcriptionsActions.pushTraductions(runChannelCallback.payload)
//                         break

//                     // Deletion
//                     case "deleteTranscription":
//                         transcriptionsActions.deleteTranscription(runChannelCallback.payload)
//                         break

//                     case "deleteAllTranscriptions":
//                         transcriptionsActions.deleteAllTranscriptions(runChannelCallback.payload)
//                         break

//                     case "deleteTraduction":
//                         transcriptionsActions.deleteTraduction(runChannelCallback.payload)
//                         break

//                     case "deleteAllTraductions":
//                         transcriptionsActions.deleteAllTraductions(runChannelCallback.payload)
//                         break

//                     // Streaming updates
//                     case "pushPartialTranscription":
//                         console.log("NETWORK PUSH_PARTIAL_TRANSCRIPTION", runChannelCallback)
//                         transcriptionsActions.pushPartialTranscription(runChannelCallback.payload)
//                         break

//                     case "pushPartialTraduction":
//                         console.log("NETWORK PUSH_PARTIAL_TRADUCTION", runChannelCallback)
//                         transcriptionsActions.pushPartialTraduction(runChannelCallback.payload)
//                         break

//                     // Stream with traductions
//                     case "pushFull":
//                         // console.log("NETWORK PUSH_FULL", runChannelCallback)
//                         transcriptionsActions.pushFull(runChannelCallback.payload)
//                         break

//                     case "pushFullPartial":
//                         // console.log("NETWORK PUSH_FULL_PARTIAL", runChannelCallback)
//                         transcriptionsActions.pushFullPartial(runChannelCallback.payload)
//                         break

//                     default:
//                         console.log(
//                             `Unknown Event received on ${runChannelCallback.topic}`, 
//                             runChannelCallback.type, 
//                             runChannelCallback.payload)
//                 }
//                 console.log("DECREASING RUN CHANNEL CALLBACK QUEUE", tail)
//                 setQueueChannelCallback(tail)
//             }

//         }
//     }, [queueChannelCallback])

    // useEffect(() => {
    //     console.log("===> CHANNEL CALLBACK QUEUE CHANGE: ", queueChannelCallback)
    // }, [queueChannelCallback])

   useEffect(() => {
        console.log("CHANNEL CALLBACK QUEUE CHANGE: ", queueChannelCallback.length)

        if (queueChannelCallback.length === 0) { return }

        const [runChannelCallback, ...rest] = queueChannelCallback

        if(!!runChannelCallback) {
            // The main channel callback handler effect
            console.log("===> RUN CHANNEL CALLBACK", runChannelCallback, new Date().toISOString())

            switch (runChannelCallback.type) {
                // Tests
                case "ping":
                    phxActions.send(runChannelCallback.topic, "pong", {})
                    break
                case "pong":
                    // TODO
                    break

                // Console
                case "play":
                    playerActions.play()
                    break
                case "pause":
                    playerActions.pause()
                    break

                // data loading
                // One element
                case "pushTranscription":
                    transcriptionsActions.pushTranscription(runChannelCallback.payload)
                    break

                // Collection
                case "pushTranscriptions":
                    transcriptionsActions.pushTranscriptions(runChannelCallback.payload)
                    break

                // One element
                case "pushTraduction":
                    transcriptionsActions.pushTraduction(runChannelCallback.payload)
                    break

                // Collection
                case "pushTraductions":
                    transcriptionsActions.pushTraductions(runChannelCallback.payload)
                    break

                // Deletion
                case "deleteTranscription":
                    transcriptionsActions.deleteTranscription(runChannelCallback.payload)
                    break

                case "deleteAllTranscriptions":
                    transcriptionsActions.deleteAllTranscriptions(runChannelCallback.payload)
                    break

                case "deleteTraduction":
                    transcriptionsActions.deleteTraduction(runChannelCallback.payload)
                    break

                case "deleteAllTraductions":
                    transcriptionsActions.deleteAllTraductions(runChannelCallback.payload)
                    break

                // Streaming updates
                case "pushPartialTranscription":
                    // console.log("NETWORK PUSH_PARTIAL_TRANSCRIPTION", runChannelCallback)
                    transcriptionsActions.pushPartialTranscription(runChannelCallback.payload)
                    break

                case "pushPartialTraduction":
                    // console.log("NETWORK PUSH_PARTIAL_TRADUCTION", runChannelCallback)
                    transcriptionsActions.pushPartialTraduction(runChannelCallback.payload)
                    break

                // Stream with traductions
                case "pushFull":
                    // console.log("NETWORK PUSH_FULL", runChannelCallback)
                    transcriptionsActions.pushFull(runChannelCallback.payload)
                    break

                case "pushFullPartial":
                    // console.log("NETWORK PUSH_FULL_PARTIAL", runChannelCallback)
                    transcriptionsActions.pushFullPartial(runChannelCallback.payload)
                    break

                default:
                    console.log(
                        `Unknown Event received on ${runChannelCallback.topic}`, 
                        runChannelCallback.type, 
                        runChannelCallback.payload)
            }
            console.log("DECREASING RUN CHANNEL CALLBACK QUEUE: ")
            
        }

        setQueueChannelCallback(rest)
        // queueRef.current = rest
        

    }, [queueChannelCallback])


    // NEW Request, Open/Close socket if config.enableWebsocket
    // and add a check on each element...
    useEffect(() => {
        if (
            config.enableWebSocket && 
            currentElement && 
            currentElement.enableWebSocket &&
            socketUrl ) {
            const socketOptions = {
                // params: { token },
                logger: (kind, msg, data) => (
                    // eslint-disable-next-line no-console
                    console.log(`===> ${kind}: ${msg} - ${new Date().toISOString()}`, data)
                ),
            }
            // use socket Url by default, 
            // if none is defined on the current element
            const url = currentElement.socketUrl || socketUrl
            openSocket(url, socketOptions)
        } else {
            if (isConnected) { closeSocket() }
        }
        // return () => { closeSocket() }
    }, [config, currentElement, socketUrl])

    // NEW REQUEST, add suppoert for realtime channel
    useEffect(() => {
        if (isConnected && currentElement) {
            if (config.realtimeChannel) {
                setTopic(`realtime:${currentElement.id}`)
            } else {
                setTopic(`player:${currentElement.id}`)
            }
        } else {
            setTopic(null)
        }
    }, [isConnected, currentElement])

    useEffect(() => {
        if (topic) {
            console.log("TOPICS: ", previousTopic, topic)
            // // Ensure to close previous topic when it changes!
            // if (previousTopic) {
            //     console.log("PHX: Leaving channel ", previousTopic)
            //     leaveChannel(previousTopic)
            //     transcriptionsActions.deleteAllTranscriptions(null)
            // }
            console.log("PHX: Join channel ", topic)
            leaveChannel(topic)
            joinChannel(topic, channelCallback)
        } //else {
        //     if (previousTopic) {
        //         console.log("PHX: Leaving channel ", previousTopic)
        //         leaveChannel(previousTopic)
        //         transcriptionsActions.deleteAllTranscriptions(null)
        //     }
        // }
        return () => { leaveChannel(topic) }
    }, [topic])

    // Network is not a visual component
    return null
}

export default Network








// import { useEffect, useState, useRef } from "react"

// import { usePhx } from "../hooks/usePhx"
// import { usePlaylist } from "../hooks/usePlaylist"
// import { usePlayer } from "../hooks/usePlayer"
// import { useTranscriptions } from "../hooks/useTranscriptions"
// import { useConfig } from "../hooks/useConfig"

// const usePrevious = (value) => {
//     const ref = useRef();
//     useEffect(() => {
//       ref.current = value;
//     });
//     return ref.current;
// }

// // Websocket routing system
// const Network = () => {
//     const { state: phxState, actions: phxActions } = usePhx()
//     const { isConnected } = phxState
//     const [topic, setTopic] = useState()
//     const previousTopic = usePrevious(topic)
//     const {
//         openSocket,
//         closeSocket,
//         joinChannel,
//         // leaveChannel,
//     } = phxActions

//     const { state: config } = useConfig()
//     const { socketUrl } = config

//     const { state: playlistState } = usePlaylist()
//     // const { currentElement, currentLanguage } = playlistState
//     const { currentElement } = playlistState

//     // const [runChannelCallback, setRunChannelCallback] = useState()
//     // NEW REQUEST, add queue to process multiple runChannelCallback
//     // 20250611
//     const [queueChannelCallback, setQueueChannelCallback] = useState([])

//     // const { state: playerState, actions: playerActions } = usePlayer()
//     const { actions: playerActions } = usePlayer()

//     // const { state: transcriptionsState, actions: transcriptionsActions } = useTranscriptions()
//     const { actions: transcriptionsActions } = useTranscriptions()
//     // const { transcriptions } = transcriptionsState

//     // As it is a callback, run inside an effect
//     // const channelCallback = ({ topic, type, payload }) => 
//     //     setRunChannelCallback({topic, type, payload})
//     // const channelCallback = ({ topic, type, payload }) =>
//     //     setQueueChannelCallback(prev => [...prev, { topic, type, payload }])

//     // const channelCallback = ({ topic, type, payload }) => {
//     //     console.log("QUEUE CHANNEL CALLBACK ADDING: ", { topic, type, payload })
//     //     setQueueChannelCallback(prev => [...prev, { topic, type, payload }])
//     // }

//     const queueRef = useRef([])

//     const channelCallback = ({ topic, type, payload }) => {
//         console.log("QUEUE CHANNEL CALLBACK ADDING: ", { topic, type, payload })

//         queueRef.current.push({ topic, type, payload })

//         // setQueueChannelCallback(prev => {
//         //     console.log("PREVIOUS QUEUE CHANNEL CALLBACK: ", prev)
//         //     return [...prev, { topic, type, payload }]
//         // })

//         setQueueChannelCallback([...queueRef.current])
//     }

// //    useEffect(() => {
// //         console.log("RUN CHANNEL CALLBACK QUEUE CHANGE: ", queueChannelCallback.length)

// //         if (queueChannelCallback.length > 0) {
// //             const [runChannelCallback, ...tail] = queueChannelCallback

// //             if(!!runChannelCallback) {
// //                 // The main channel callback handler effect
// //                 console.log("Receive Message", runChannelCallback)
// //                 switch (runChannelCallback.type) {
// //                     // Tests
// //                     case "ping":
// //                         phxActions.send(runChannelCallback.topic, "pong", {})
// //                         break
// //                     case "pong":
// //                         // TODO
// //                         break

// //                     // Console
// //                     case "play":
// //                         playerActions.play()
// //                         break
// //                     case "pause":
// //                         playerActions.pause()
// //                         break

// //                     // data loading
// //                     // One element
// //                     case "pushTranscription":
// //                         transcriptionsActions.pushTranscription(runChannelCallback.payload)
// //                         break

// //                     // Collection
// //                     case "pushTranscriptions":
// //                         transcriptionsActions.pushTranscriptions(runChannelCallback.payload)
// //                         break

// //                     // One element
// //                     case "pushTraduction":
// //                         transcriptionsActions.pushTraduction(runChannelCallback.payload)
// //                         break

// //                     case "pushTraductions":
// //                         transcriptionsActions.pushTraductions(runChannelCallback.payload)
// //                         break

// //                     // Deletion
// //                     case "deleteTranscription":
// //                         transcriptionsActions.deleteTranscription(runChannelCallback.payload)
// //                         break

// //                     case "deleteAllTranscriptions":
// //                         transcriptionsActions.deleteAllTranscriptions(runChannelCallback.payload)
// //                         break

// //                     case "deleteTraduction":
// //                         transcriptionsActions.deleteTraduction(runChannelCallback.payload)
// //                         break

// //                     case "deleteAllTraductions":
// //                         transcriptionsActions.deleteAllTraductions(runChannelCallback.payload)
// //                         break

// //                     // Streaming updates
// //                     case "pushPartialTranscription":
// //                         console.log("NETWORK PUSH_PARTIAL_TRANSCRIPTION", runChannelCallback)
// //                         transcriptionsActions.pushPartialTranscription(runChannelCallback.payload)
// //                         break

// //                     case "pushPartialTraduction":
// //                         console.log("NETWORK PUSH_PARTIAL_TRADUCTION", runChannelCallback)
// //                         transcriptionsActions.pushPartialTraduction(runChannelCallback.payload)
// //                         break

// //                     default:
// //                         console.log(
// //                             `Unknown Event received on ${runChannelCallback.topic}`, 
// //                             runChannelCallback.type, 
// //                             runChannelCallback.payload)
// //                 }
// //                 console.log("DECREASING RUN CHANNEL CALLBACK QUEUE", tail)
// //                 setQueueChannelCallback(tail)
// //             }

// //         }
// //     }, [queueChannelCallback])

//     useEffect(() => {
//         console.log("===> CHANNEL CALLBACK QUEUE CHANGE: ", queueChannelCallback)
//     }, [queueChannelCallback])

//    useEffect(() => {
//         console.log("RUN CHANNEL CALLBACK QUEUE CHANGE: ", queueChannelCallback.length)

//         if (queueChannelCallback.length === 0) { return }

//         const [runChannelCallback, ...rest] = queueChannelCallback

//         if(!!runChannelCallback) {
//             // The main channel callback handler effect
//             console.log("Receive Message", runChannelCallback)
//             switch (runChannelCallback.type) {
//                 // Tests
//                 case "ping":
//                     phxActions.send(runChannelCallback.topic, "pong", {})
//                     break
//                 case "pong":
//                     // TODO
//                     break

//                 // Console
//                 case "play":
//                     playerActions.play()
//                     break
//                 case "pause":
//                     playerActions.pause()
//                     break

//                 // data loading
//                 // One element
//                 case "pushTranscription":
//                     transcriptionsActions.pushTranscription(runChannelCallback.payload)
//                     break

//                 // Collection
//                 case "pushTranscriptions":
//                     transcriptionsActions.pushTranscriptions(runChannelCallback.payload)
//                     break

//                 // One element
//                 case "pushTraduction":
//                     transcriptionsActions.pushTraduction(runChannelCallback.payload)
//                     break

//                 case "pushTraductions":
//                     transcriptionsActions.pushTraductions(runChannelCallback.payload)
//                     break

//                 // Deletion
//                 case "deleteTranscription":
//                     transcriptionsActions.deleteTranscription(runChannelCallback.payload)
//                     break

//                 case "deleteAllTranscriptions":
//                     transcriptionsActions.deleteAllTranscriptions(runChannelCallback.payload)
//                     break

//                 case "deleteTraduction":
//                     transcriptionsActions.deleteTraduction(runChannelCallback.payload)
//                     break

//                 case "deleteAllTraductions":
//                     transcriptionsActions.deleteAllTraductions(runChannelCallback.payload)
//                     break

//                 // Streaming updates
//                 case "pushPartialTranscription":
//                     console.log("NETWORK PUSH_PARTIAL_TRANSCRIPTION", runChannelCallback)
//                     transcriptionsActions.pushPartialTranscription(runChannelCallback.payload)
//                     break

//                 case "pushPartialTraduction":
//                     console.log("NETWORK PUSH_PARTIAL_TRADUCTION", runChannelCallback)
//                     transcriptionsActions.pushPartialTraduction(runChannelCallback.payload)
//                     break

//                 // Stream with traductions
//                 case "pushFull":
//                     console.log("NETWORK PUSH_FULL", runChannelCallback)
//                     transcriptionsActions.pushFull(runChannelCallback.payload)
//                     break

//                 case "pushFullPartial":
//                     console.log("NETWORK PUSH_FULL_PARTIAL", runChannelCallback)
//                     transcriptionsActions.pushFullPartial(runChannelCallback.payload)
//                     break

//                 default:
//                     console.log(
//                         `Unknown Event received on ${runChannelCallback.topic}`, 
//                         runChannelCallback.type, 
//                         runChannelCallback.payload)
//             }
//             console.log("DECREASING RUN CHANNEL CALLBACK QUEUE: ")
            
//         }

//         setQueueChannelCallback(rest)
//         queueRef.current = rest
        

//     }, [queueChannelCallback])


//     // NEW Request, Open/Close socket if config.enableWebsocket
//     // and add a check on each element...
//     useEffect(() => {
//         if (
//             config.enableWebSocket && 
//             currentElement && 
//             currentElement.enableWebSocket &&
//             socketUrl ) {
//             const socketOptions = {
//                 // params: { token },
//                 logger: (kind, msg, data) => (
//                     // eslint-disable-next-line no-console
//                     console.log(`${kind}: ${msg}`, data)
//                 ),
//             }
//             // use socket Url by default, 
//             // if none is defined on the current element
//             const url = currentElement.socketUrl || socketUrl
//             openSocket(url, socketOptions)
//         } else {
//             if (isConnected) { closeSocket() }
//         }
//         return () => { closeSocket() }
//     }, [config, currentElement, socketUrl])

//     // NEW REQUEST, add suppoert for realtime channel
//     useEffect(() => {
//         if (isConnected && currentElement) {
//             if (config.realtimeChannel) {
//                 setTopic(`realtime:${currentElement.id}`)
//             } else {
//                 setTopic(`player:${currentElement.id}`)
//             }
//         } else {
//             setTopic(null)
//         }
//     }, [isConnected, currentElement])

//     useEffect(() => {
//         if (topic) {
//             console.log("TOPICS: ", previousTopic, topic)
//             // // Ensure to close previous topic when it changes!
//             // if (previousTopic) {
//             //     console.log("PHX: Leaving channel ", previousTopic)
//             //     leaveChannel(previousTopic)
//             //     transcriptionsActions.deleteAllTranscriptions(null)
//             // }
//             console.log("PHX: Join channel ", topic)
//             joinChannel(topic, channelCallback)
//         } //else {
//         //     if (previousTopic) {
//         //         console.log("PHX: Leaving channel ", previousTopic)
//         //         leaveChannel(previousTopic)
//         //         transcriptionsActions.deleteAllTranscriptions(null)
//         //     }
//         // }
//     }, [topic])

//     // Network is not a visual component
//     return null
// }

// export default Network
