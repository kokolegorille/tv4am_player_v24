import React, { useEffect, useRef, useState } from "react"
// import { motion, AnimatePresence } from "framer-motion"

import { useConfig } from "../hooks/useConfig"
import { useTranscriptions } from "../hooks/useTranscriptions"
import { usePlaylist } from "../hooks/usePlaylist"

const LiveTranscripts = ({ variant = "under", displayMode = "flow" } = {}) => {
    const transcriptsRef = useRef()
    const { state: config } = useConfig()
    const { state: transcriptionsState, actions: transcriptionsActions } = useTranscriptions()
    const { 
        transcriptions, 
        traductions,
        partialTranscription,
        partialTraduction
    } = transcriptionsState
    const { state: playlistState } = usePlaylist()
    const { currentLanguage } = playlistState
    const [activeTranscriptions, setActiveTranscriptions] = useState([])
    const [activePartial, setActivePartial] = useState(null)

    const [complete, setComplete] = useState(null)

    const isRtl = currentLanguage && (config.rtlLang || ["ar", "he"]).includes(currentLanguage)

    // This effect should be triggered when the language, 
    // or the transcriptions changes!
    useEffect(() => {
        currentLanguage && transcriptions ?
            setActiveTranscriptions(
                transcriptionsActions.getTranscriptionsForLang(currentLanguage)
            ) :
            setActiveTranscriptions([])
    }, [currentLanguage, transcriptions])


    // This effect should be triggered when the language, 
    // or the traductions changes!
    useEffect(() => {
        currentLanguage && traductions ?
            setActiveTranscriptions(
                transcriptionsActions.getTranscriptionsForLang(currentLanguage)
            ) :
            setActiveTranscriptions([])
    }, [currentLanguage, traductions])

    // Set the focus on the bottom when transcriptions changes
    // useEffect(() => {
    //     if (transcriptsRef.current) {
    //         transcriptsRef.current.scrollTop = transcriptsRef.current.scrollHeight
    //     }
    // }, [activeTranscriptions])

    useEffect(() => {
        /* C7.9: only the "flow" mode scrolls (it's the only one that
           overflows). window/lines modes are anchored to the bottom via CSS
           and never scroll. We force the scroll on the next frame so it runs
           after the DOM has actually grown - this fixes the "stuck on a
           previous line" issue where scrollHeight was read too early. */
        if (displayMode !== "flow") return
        if (!transcriptsRef.current) return
        const el = transcriptsRef.current
        const id = requestAnimationFrame(() => {
            el.scrollTop = el.scrollHeight
        })
        return () => cancelAnimationFrame(id)
    }, [activeTranscriptions, activePartial, displayMode])

    // Stream
    useEffect(() => {
        (currentLanguage && (partialTranscription || partialTraduction)) ?
            setActivePartial(transcriptionsActions.getPartialForLang(currentLanguage)) :
            setActivePartial(null)
    }, [currentLanguage, partialTranscription, partialTraduction])

    /* C7.6/C7.7: continuous text - sentences follow each other WITHOUT a
       line break per sentence. The most recent FINALIZED sentence is
       highlighted (bold) so the viewer can track what just arrived; the
       in-progress partial is appended after it, also emphasized. */

    // Guard clause, beyond this point we have data for the current language
    if (
        (!activeTranscriptions || activeTranscriptions.length == 0) && !activePartial
    ) return null

    /* C7.9: three display modes, selectable via `displayMode`:
       - "flow"   : continuous text, scrolls, last sentence bold (default)
       - "window" : only the last 2 sentences, anchored bottom, no scroll
       - "lines"  : one sentence per line, last 3, anchored bottom, no scroll
       `variant` ("under" | "in-player") only controls placement/size. */
    const modeClass =
        displayMode === "window" ? "transcriptions--mode-window" :
        displayMode === "lines" ? "transcriptions--mode-lines" :
        "transcriptions--mode-flow"

    const rootClass = [
        "transcriptions",
        variant === "in-player" ? "transcriptions--in-player" : "",
        modeClass,
    ].filter(Boolean).join(" ")

    const allLines = activeTranscriptions.map(t => t.content)
    const lastSentence = allLines.length > 0 ? allLines[allLines.length - 1] : null

    /* C8.1 - ANTI-GLISSEMENT (cause racine identifiée):
       le moteur de transcription RÉÉCRIT le texte partiel quand il finalise
       une phrase (le partial "...pour les personnes" peut devenir "...aux
       personnes travaillant"). Tant que le partial était injecté DANS le
       paragraphe, chaque révision changeait les largeurs -> re-calcul des
       coupures de ligne -> glissement du texte déjà posé.
       Règle désormais appliquée à TOUS les modes:
       - le paragraphe/les lignes ne contiennent QUE des phrases finalisées
         (chaînes stables, en ajout-seul: du texte ajouté À LA FIN ne
         déplace jamais ce qui précède - le wrapping est déterministe
         gauche->droite);
       - le partial vit sur SA PROPRE LIGNE en dessous, en couleur accent;
         ses révisions ne touchent que cette ligne. */

    /* ---- LINES mode: une phrase finalisée par ligne (3 dernières) ---- */
    if (displayMode === "lines") {
        const win = allLines.slice(-3)
        return (
            <div className={rootClass} ref={transcriptsRef}>
                <div className={isRtl ? "rtl" : null}>
                    {win.map((line, idx) => {
                        const isLast = idx === win.length - 1
                        return (
                            <p
                                key={`${allLines.length - win.length + idx}`}
                                className={isLast ? "transcript-line transcript-line--current" : "transcript-line"}
                            >
                                {line}
                            </p>
                        )
                    })}
                    {activePartial && (
                        <p className="transcript-line partial-line">
                            <span className="partial-transcript">{activePartial.content}</span>
                        </p>
                    )}
                </div>
            </div>
        )
    }

    /* ---- WINDOW mode: 2 dernières phrases finalisées, blocs figés ---- */
    if (displayMode === "window") {
        const win = allLines.slice(-2)
        return (
            <div className={rootClass} ref={transcriptsRef}>
                <div className={isRtl ? "rtl" : null}>
                    {win.map((line, idx) => {
                        const isLast = idx === win.length - 1
                        return (
                            <p
                                key={`${allLines.length - win.length + idx}`}
                                className={isLast ? "transcript-line transcript-line--current" : "transcript-line"}
                            >
                                {line}
                            </p>
                        )
                    })}
                    {activePartial && (
                        <p className="transcript-line partial-line">
                            <span className="partial-transcript">{activePartial.content}</span>
                        </p>
                    )}
                </div>
            </div>
        )
    }

    /* ---- FLOW mode (défaut): texte continu finalisé + partial isolé ---- */
    const head = allLines.slice(0, -1).join(" ")
    return (
        <div className={rootClass} ref={transcriptsRef}>
            <div className={isRtl ? "rtl" : null}>
                <p>
                    {head && `${head} `}
                    {lastSentence && (
                        <span className="last-transcript">{lastSentence}</span>
                    )}
                </p>
                {activePartial && (
                    <p className="partial-line">
                        <span className="partial-transcript">{activePartial.content}</span>
                    </p>
                )}
            </div>
        </div>
    )
}

export default LiveTranscripts






// import React, { useEffect, useRef, useState } from "react"

// import { useConfig } from "../hooks/useConfig"
// import { useTranscriptions } from "../hooks/useTranscriptions"
// import { usePlaylist } from "../hooks/usePlaylist"

// const LiveTranscripts = () => {
//     const transcriptsRef = useRef()
//     const { state: config } = useConfig()
//     const { state: transcriptionsState, actions: transcriptionsActions } = useTranscriptions()
//     const { 
//         transcriptions, 
//         traductions,
//         partialTranscription,
//         partialTraduction
//     } = transcriptionsState
//     const { state: playlistState } = usePlaylist()
//     const { currentLanguage } = playlistState
//     const [activeTranscriptions, setActiveTranscriptions] = useState([])
//     const [activePartial, setActivePartial] = useState(null)

//     const isRtl = currentLanguage && (config.rtlLang || ["ar", "he"]).includes(currentLanguage)

//     // This effect should be triggered when the language, 
//     // or the transcriptions changes!
//     useEffect(() => {
//         currentLanguage && transcriptions ?
//             setActiveTranscriptions(
//                 transcriptionsActions.getTranscriptionsForLang(currentLanguage)
//             ) :
//             setActiveTranscriptions([])
//     }, [currentLanguage, transcriptions])


//     // This effect should be triggered when the language, 
//     // or the traductions changes!
//     useEffect(() => {
//         currentLanguage && traductions ?
//             setActiveTranscriptions(
//                 transcriptionsActions.getTranscriptionsForLang(currentLanguage)
//             ) :
//             setActiveTranscriptions([])
//     }, [currentLanguage, traductions])

//     // Set the focus on the bottom when transcriptions changes
//     useEffect(() => {
//         if (transcriptsRef.current) {
//             transcriptsRef.current.scrollTop = transcriptsRef.current.scrollHeight
//         }
//     }, [activeTranscriptions])

//     // Stream
//     useEffect(() => {
//         (currentLanguage && (partialTranscription || partialTraduction)) ?
//             setActivePartial(transcriptionsActions.getPartialForLang(currentLanguage)) :
//             setActivePartial(null)
//     }, [currentLanguage, partialTranscription, partialTraduction])

//     // Guard clause, beyond this point we have data for the current language
//     if (
//         (!activeTranscriptions || activeTranscriptions.length == 0) && !activePartial
//     ) return null

//     console.log("ACTIVE TRANSCRIPTIONS: ", activeTranscriptions)

//     const last = activeTranscriptions.slice(-1)[0]
//     const rest = activeTranscriptions.slice(0, -1)
//     const fullText = rest
//         .map(transcription => transcription.content)
//         .join(" ") 

//     console.log("LAST: ", last)
//     console.log("REST: ", rest)
//     console.log("FULL TEXT: ", fullText)

//     // Display as continous text
//     return (
//         <div className="transcriptions" ref={transcriptsRef}>
//             <p className={isRtl ? "rtl" : null}>
//                 { 
//                     fullText &&
//                     <span className="full-text">
//                         {fullText}
//                     </span>
//                 }
//                 {
//                     last &&
//                     <span className="last-transcript">
//                         {` ${last.content}`}
//                     </span>
//                 }
                
//                 {
//                     activePartial &&
//                     <span className="partial-transcript">
//                         {` ${activePartial.content}`}
//                     </span>
//                 }
//             </p>
//         </div>
//     )
// }

// export default LiveTranscripts






// import React, { useEffect, useRef, useState } from "react"
// import { motion, AnimatePresence } from "framer-motion"

// import { useConfig } from "../hooks/useConfig"
// import { useTranscriptions } from "../hooks/useTranscriptions"
// import { usePlaylist } from "../hooks/usePlaylist"

// const LiveTranscripts = () => {
//     const transcriptsRef = useRef()
//     const { state: config } = useConfig()
//     const { state: transcriptionsState, actions: transcriptionsActions } = useTranscriptions()
//     const { 
//         transcriptions, 
//         traductions,
//         partialTranscription,
//         partialTraduction
//     } = transcriptionsState
//     const { state: playlistState } = usePlaylist()
//     const { currentLanguage } = playlistState
//     const [activeTranscriptions, setActiveTranscriptions] = useState([])
//     const [activePartial, setActivePartial] = useState(null)

//     const isRtl = currentLanguage && (config.rtlLang || ["ar", "he"]).includes(currentLanguage)

//     // This effect should be triggered when the language, 
//     // or the transcriptions changes!
//     useEffect(() => {
//         currentLanguage && transcriptions ?
//             setActiveTranscriptions(
//                 transcriptionsActions.getTranscriptionsForLang(currentLanguage)
//             ) :
//             setActiveTranscriptions([])
//     }, [currentLanguage, transcriptions])


//     // This effect should be triggered when the language, 
//     // or the traductions changes!
//     useEffect(() => {
//         currentLanguage && traductions ?
//             setActiveTranscriptions(
//                 transcriptionsActions.getTranscriptionsForLang(currentLanguage)
//             ) :
//             setActiveTranscriptions([])
//     }, [currentLanguage, traductions])

//     // Set the focus on the bottom when transcriptions changes
//     useEffect(() => {
//         if (transcriptsRef.current) {
//             transcriptsRef.current.scrollTop = transcriptsRef.current.scrollHeight
//         }
//     }, [activeTranscriptions])

//     // Stream
//     useEffect(() => {
//         (currentLanguage && (partialTranscription || partialTraduction)) ?
//             setActivePartial(transcriptionsActions.getPartialForLang(currentLanguage)) :
//             setActivePartial(null)
//     }, [currentLanguage, partialTranscription, partialTraduction])

//     // Guard clause, beyond this point we have data for the current language
//     if (
//         (!activeTranscriptions || activeTranscriptions.length == 0) && !activePartial
//     ) return null

//     // console.log("ACTIVE TRANSCRIPTIONS: ", activeTranscriptions)

//     const last = activeTranscriptions.slice(-1)[0]
//     const rest = activeTranscriptions.slice(0, -1)
//     const fullText = rest
//         .map(transcription => transcription.content)
//         .join(" ") 

//     // console.log("LAST: ", last)
//     // console.log("REST: ", rest)
//     // console.log("FULL TEXT: ", fullText)

//     // Display as continous text
//     return (
//         <div className="transcriptions" ref={transcriptsRef}>
//             <div className={isRtl ? "rtl" : null}>
//                 { 
//                     fullText &&
//                     <span className="full-text">
//                         {fullText}
//                     </span>
//                 }
//                 {
//                     last &&
//                     <AnimatePresence mode="wait">
//                         <motion.p 
//                             key={`last-${last.content}`}
//                             initial={{ opacity: 0, y: 30 }}  // Start below
//                             animate={{ opacity: 1, y: 0 }}   // Slide into place
//                             exit={{ opacity: 0, y: -30 }}    // Move upward when leaving
//                             transition={{ duration: 0.5, ease: "easeInOut" }}
//                             className="last-transcript">
//                             {` ${last.content}`}
//                         </motion.p>
//                     </AnimatePresence>
//                 }
                
//                 {
//                     activePartial &&
//                     <AnimatePresence mode="wait">
//                         <motion.p 
//                             key={"partial"}
//                             initial={{ opacity: 0, y: 30 }}
//                             animate={{ opacity: 1, y: 0 }}
//                             exit={{ opacity: 0, y: -30 }}
//                             transition={{ duration: 0.5, ease: "easeInOut" }}
//                             className="partial-transcript">
//                             {` ${activePartial.content}`}
//                         </motion.p>
//                     </AnimatePresence>
//                 }
//             </div>
//         </div>
//     )
// }

// export default LiveTranscripts






// // import React, { useEffect, useRef, useState } from "react"

// // import { useConfig } from "../hooks/useConfig"
// // import { useTranscriptions } from "../hooks/useTranscriptions"
// // import { usePlaylist } from "../hooks/usePlaylist"

// // const LiveTranscripts = () => {
// //     const transcriptsRef = useRef()
// //     const { state: config } = useConfig()
// //     const { state: transcriptionsState, actions: transcriptionsActions } = useTranscriptions()
// //     const { 
// //         transcriptions, 
// //         traductions,
// //         partialTranscription,
// //         partialTraduction
// //     } = transcriptionsState
// //     const { state: playlistState } = usePlaylist()
// //     const { currentLanguage } = playlistState
// //     const [activeTranscriptions, setActiveTranscriptions] = useState([])
// //     const [activePartial, setActivePartial] = useState(null)

// //     const isRtl = currentLanguage && (config.rtlLang || ["ar", "he"]).includes(currentLanguage)

// //     // This effect should be triggered when the language, 
// //     // or the transcriptions changes!
// //     useEffect(() => {
// //         currentLanguage && transcriptions ?
// //             setActiveTranscriptions(
// //                 transcriptionsActions.getTranscriptionsForLang(currentLanguage)
// //             ) :
// //             setActiveTranscriptions([])
// //     }, [currentLanguage, transcriptions])


// //     // This effect should be triggered when the language, 
// //     // or the traductions changes!
// //     useEffect(() => {
// //         currentLanguage && traductions ?
// //             setActiveTranscriptions(
// //                 transcriptionsActions.getTranscriptionsForLang(currentLanguage)
// //             ) :
// //             setActiveTranscriptions([])
// //     }, [currentLanguage, traductions])

// //     // Set the focus on the bottom when transcriptions changes
// //     useEffect(() => {
// //         if (transcriptsRef.current) {
// //             transcriptsRef.current.scrollTop = transcriptsRef.current.scrollHeight
// //         }
// //     }, [activeTranscriptions])

// //     // Stream
// //     useEffect(() => {
// //         (currentLanguage && (partialTranscription || partialTraduction)) ?
// //             setActivePartial(transcriptionsActions.getPartialForLang(currentLanguage)) :
// //             setActivePartial(null)
// //     }, [currentLanguage, partialTranscription, partialTraduction])

// //     // Guard clause, beyond this point we have data for the current language
// //     if (
// //         (!activeTranscriptions || activeTranscriptions.length == 0) && !activePartial
// //     ) return null

// //     console.log("ACTIVE TRANSCRIPTIONS: ", activeTranscriptions)

// //     const last = activeTranscriptions.slice(-1)[0]
// //     const rest = activeTranscriptions.slice(0, -1)
// //     const fullText = rest
// //         .map(transcription => transcription.content)
// //         .join(" ") 

// //     console.log("LAST: ", last)
// //     console.log("REST: ", rest)
// //     console.log("FULL TEXT: ", fullText)

// //     // Display as continous text
// //     return (
// //         <div className="transcriptions" ref={transcriptsRef}>
// //             <p className={isRtl ? "rtl" : null}>
// //                 { 
// //                     fullText &&
// //                     <span className="full-text">
// //                         {fullText}
// //                     </span>
// //                 }
// //                 {
// //                     last &&
// //                     <span className="last-transcript">
// //                         {` ${last.content}`}
// //                     </span>
// //                 }
                
// //                 {
// //                     activePartial &&
// //                     <span className="partial-transcript">
// //                         {` ${activePartial.content}`}
// //                     </span>
// //                 }
// //             </p>
// //         </div>
// //     )
// // }

// // export default LiveTranscripts
