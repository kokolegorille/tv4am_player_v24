// WITH ANIMATION

import React, { useEffect } from "react"
import { renderHtml } from "../services/safeMarkdown"
// import { motion, useAnimationControls } from "framer-motion"
import { motion, useAnimationControls } from "motion/react"
import { CgMediaLive } from "react-icons/cg";

import { useConfig } from "../hooks/useConfig";
import { usePlaylist } from "../hooks/usePlaylist"
import { usePlayer } from "../hooks/usePlayer"
import getPatternKeys from "../services/getPatternKeys"

const Element = ({ element, callback, className }) => {
    const { state: config } = useConfig()
    const { state: playlistState } = usePlaylist()
    const { currentLanguage } = playlistState

    const { actions: playerActions } = usePlayer()

    const status = element.status || "vod"

    const handleClick = (e, element) => {
        e.preventDefault()
        playerActions.setReady(true)
        callback(element)
    }

    // Traduction optionnelle des titres et descriptions
    const titles = getPatternKeys("title_", element)
    const title = titles[currentLanguage] || titles[config.defaultLang] || titles["en"]
    const descriptions = getPatternKeys("PL_Desc_", element)
    const description = descriptions[currentLanguage] || descriptions[config.defaultLang] || descriptions["en"]

    // NEW REQUEST, support for thumb
    // 20250409
	// const image = element[`image_${currentLanguage}`] || element[`image_${config.defaultLang}`] || element["image"]
    const thumb = element[`image_thumb_${currentLanguage}`] || element[`image_thumb_${config.defaultLang}`] || element["image_thumb"]
    const image = thumb ? thumb : element[`image_${currentLanguage}`] || element[`image_${config.defaultLang}`] || element["image"]

    return (
        <div onClick={e => handleClick(e, element)} className={className}>
            <div className="element-image">
            {
                image &&
                <img 
                    src={image} 
                    className="element-playlist-image" 
                    loading="lazy" />
             }
            </div>
            <div className="element-detail">
                <div className="element-title">
                    <span dangerouslySetInnerHTML={renderHtml(title)} />
                </div>
                <div className="element-description">
                    <span dangerouslySetInnerHTML={renderHtml(description)} />
                </div>
                <div className="element-date">
                    {
                        element.PL_Date && 
                        <span className="element-date">{element.PL_Date}</span>
                    }
                    &nbsp;-&nbsp;
                    {
                        element.PL_Hour &&
                        <span className="element-hour">{element.PL_Hour}</span>    
                    }
                </div>
            </div>
            {
                status == "waiting" && <div className="status-waiting"><span>Upcoming</span></div>
            }
            {
                status == "live" && <div className="status-live"><CgMediaLive /><span>LIVE</span></div>
            }
        </div>
    )
}

const Elements = () => {
    const { state: playlistState, actions: playlistActions } = usePlaylist()
    const { currentElement, filteredElements } = playlistState

    const controls = useAnimationControls()

    // FADE IN/OUT
    // const transition = {
    //     initial: { opacity: 0 },
    //     animate: { opacity: 1 },
    //     exit: { opacity: 0 },
    //     transition: { duration: .5 }
    // }

    // SCALE
    // const transition = {
    //     initial: { scale: 0 },
    //     animate: { scale: 1 },
    //     exit: { scale: 0 },
    //     transition: { duration: .5 }
    // }

    // useEffect(() => {
    //     controls.set({scale: 0})
    //     controls.start({
    //         scale: 1,
    //         transition: {duration: 0.5}
    //     })
    //     return () => {
    //         controls.stop()
    //     }
    // }, [filteredElements])

    useEffect(() => {
        controls.set({ opacity: 0 })
        controls.start({
            opacity: 1,
            transition: { duration: 0.5 }
        })
        return () => {
            console.log("Clean up")
        }
    }, [filteredElements])

    const elementClass = element => (currentElement === element ? "element active" : "element")
    return (
        <motion.div className="elements" animate={controls}>
            {
                filteredElements
                    .map(element => (
                        <Element
                            key={element.id || "AllElements"}
                            className={elementClass(element)}
                            element={element}
                            callback={playlistActions.setCurrentElement} />
                    ))
            }
        </motion.div>
    )
}

export default Elements



// WITHOUT ANIMATION

// import React from "react"

// import { usePlaylist } from "../hooks/usePlaylist"

// const Element = ({element, callback}) => {
//     const handleClick = (e, element) => {
//         e.preventDefault()
//         callback(element)
//     }

//     return (
//         <div onClick={e => handleClick(e, element)} className="d-flex element">
//             {
//                 element.image && 
//                 <img src={element.image} className="element-playlist-image"/>
//             }
//             <p>{element.title_en}</p>
//         </div>
//     )
// }

// const Elements = () => {
//     const { state: playlistState, actions: playlistActions } = usePlaylist()
//     const { currentCategory, currentElement, elements } = playlistState

//     let filteredElements

//     if (currentCategory) {
//         filteredElements = elements
//         .filter(element => element.categorie === currentCategory)
//     } else {
//         filteredElements = elements
//     }

//     const elementClass = element => (currentElement === element ? "active" : "")
//     return (
//         <div className="elements">
//             <ul>
//                 {
//                     filteredElements
//                     .map(element => (
//                         <li key={element.id || "AllElements"} className={elementClass(element)}>
//                             <Element
//                                 element={element} 
//                                 callback={playlistActions.setCurrentElement} />
//                         </li>
//                     ))
//                 }
//             </ul>
//         </div>
//     )
// }

// export default Elements