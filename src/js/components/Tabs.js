import React, { useEffect, useState } from "react"
// Use i18n
import { useTranslation } from "react-i18next"

import { useConfig } from "../hooks/useConfig"
import { usePlaylist } from "../hooks/usePlaylist"

import getPatternKeys from "../services/getPatternKeys"

// Components
import Faces from "./Faces"
import Chapters from "./Chapters"
import Countries from "./Countries"
import Transcript from "./Transcript"
import Documents from "./Documents"
//
import Summary from "./Summary"
import Highlights from "./Highlights"

const Tabs = () => {
    const { state: config } = useConfig()
    const { state: playlistState } = usePlaylist()
    const { t } = useTranslation()

    const { currentElement, currentLanguage, introFile, faces, countries, 
        documents, captions, chapters,
        summaryFile, highlights } = playlistState

    const [tabs, setTabs] = useState([])

    const [active, setActive] = useState(0)

    useEffect(() => {

        // console.log("===> CONFIG")
        // console.log(currentElement, currentLanguage, config, introFile, faces, 
        //     countries, documents, captions, chapters)
        // console.log("<===")

        // Clojure to create tabs
        const tmpTabs = [
            // New request
            {
                key: "summary",
                label: t("Summary"),
                displayFun: () => config.enableSummary && summaryFile && summaryFile !== "",
                component: <Summary />
            },
            {
                key: "highlights",
                label: t("Highlights"),
                displayFun: () => config.enableHighlights && highlights && highlights.length > 0,
                component: <Highlights />
            },
            {
                key: "chapters",
                label: t("Chapters"),
                displayFun: () => config.enableChapters && Array.isArray(chapters) && chapters.length > 0,
                component: <Chapters />
            },
            // {
            //     key: "faces",
            //     label: t("Speakers"),
            //     displayFun: () => config.enableFaces && faces && faces.length > 0,
            //     component: <Faces />
            // },
            
            // NEW Request, hide timelines when player media is live
            {
                key: "faces",
                label: t("Speakers"),
                displayFun: () => config.enableFaces && faces && faces.length > 0 && currentElement.status != "live",
                component: <Faces />
            },
            {
                key: "countries",
                label: t("Countries"),
                displayFun: () => config.enableCountries && countries && 
                    countries.filter(el => el.type == "country").length > 0,
                component: <Countries />
            },
            {
                key: "positions",
                label: t("Positions"),
                displayFun: () => config.enableCountries && countries && 
                    countries.filter(el => el.type !== "country").length > 0,
                component: <Countries mode="positions" />
            },
            {
                key: "transcript",
                label: t("Transcript"),
                displayFun: () => {
                    const transcript = currentElement ? currentElement.transcript : null

                    const audios = getPatternKeys("audio_", currentElement)
                    const audio = audios[currentLanguage] || audios[config.defaultLang] || audios["en"]
                    const hasAudio = currentElement && audio

                    const hasTranscript = currentElement && transcript && transcript !== ""
                    const hasCaptions = Array.isArray(captions) && captions.length > 0

                    return config.enableTranscript && (hasCaptions || hasTranscript || hasAudio)
                },
                component: <Transcript />
            },
            {
                key: "documents",
                label: t("Documents"),
                displayFun: () => config.enableDocuments && documents && documents.length > 0,
                component: <Documents />
            },
        ].filter(tab => !!tab.displayFun())

        // console.log(tmpTabs)

        setTabs(tmpTabs)

        return () => console.log("Clean up")
    }, [
        currentElement, currentLanguage, config, introFile, faces, 
        countries, documents, captions, chapters
    ])

    useEffect(() => {
        if(tabs.length >= 1) {
            setActive(0)    
        }
        return () => console.log("Clean up")
    }, [tabs])

    if (tabs.length == 0) { return }
    // if (tabs.length == 1) {
    //     return <div className="tabs-content">{tabs[0].component}</div>
    // }

    const handleClick = (index, e) => {
        e.preventDefault()
        setActive(index)
    }

    return (
        <div>
            <ul className="nav nav-tabs">
                {tabs.map(tab => {
                    const index = tabs.findIndex(t => t.key == tab.key)
                    return (
                        <li key={tab.key}
                            onClick={e => handleClick(index, e)}
                            className={active == index ? "nav-item active-tab" : "nav-item"}>
                            <a className="nav-link" >
                                <span dangerouslySetInnerHTML={{__html: tab.label}} />
                            </a>
                        </li>
                    )
                })}
            </ul>
            <div className="tabs-content">
                {tabs && tabs[active] && tabs[active].component}
            </div>
        </div>
    )
}

export default Tabs
