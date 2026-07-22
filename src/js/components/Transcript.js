import React, { useState } from "react"
// Use i18n
import { useTranslation } from "react-i18next"
// Icons
// import { MdFileDownload } from "react-icons/md"
// import { AiFillFolderOpen } from "react-icons/ai"
// import { AiFillFolder } from "react-icons/ai"

import { AiOutlineDownload } from "react-icons/ai"

import { useConfig } from "../hooks/useConfig"
import { usePlaylist } from "../hooks/usePlaylist"
import { usePlayer } from "../hooks/usePlayer"

import msecToHhMmSs from "../services/msecToHhMmSs"
import getPatternKeys from "../services/getPatternKeys"
import matomoNotifier from "../services/matomoNotifier"

const Caption = ({caption, className}) => {
    const { actions: playerActions } = usePlayer()
    const { state: playlistState } = usePlaylist()
    const { currentElement } = playlistState

    const handleClick = (caption, event) => {
        console.log("CAPTION CLICK: ", caption)
        event.preventDefault()

        matomoNotifier({
            "type": "trackEvent",
            "args": ["trackEvent", "CaptionClick", caption?.begin, currentElement.id]
        })

        playerActions.seek(caption.begin / 1000)
    }

    // return (
    //     <>
    //     {
    //         caption.type == "caption" &&
    //         <div className={className}>
    //             <a 
    //                 className="hms"
    //                 onClick={() => playerActions.seek(caption.begin / 1000)} >
    //                 {msecToHhMmSs(caption.begin)} - {msecToHhMmSs(caption.end)}
    //             </a>
    //             <span onClick={() => playerActions.seek(caption.begin / 1000)}>{caption.text}</span>
    //         </div>
    //     }
    //     {
    //         caption.type == "chapter" &&
    //         <h3 className={className}>{caption.text}</h3>
    //     }
    //     </>
    // )

    return (
        <>
        {
            caption.type == "caption" &&
            <div className={className}>
                <a 
                    className="hms"
                    onClick={e => handleClick(caption, e)} >
                    {msecToHhMmSs(caption.begin)} - {msecToHhMmSs(caption.end)}
                </a>
                <span onClick={e => handleClick(caption, e)}>{caption.text}</span>
            </div>
        }
        {
            caption.type == "chapter" &&
            <h3 className={className}>{caption.text}</h3>
        }
        </>
    )
}

const Captions = () => {
    const { t } = useTranslation()
    const { state: config } = useConfig()
    const { state: playlistState } = usePlaylist()
    const { state: playerState } = usePlayer()

    const [filter, setFilter] = useState()

    const { chapters, captions, currentElement, currentLanguage } = playlistState
    const { time: { position } } = playerState

    const transcript = currentElement ? currentElement.transcript : null
    const enableTranscript = currentElement && transcript && transcript !== ""

    const audios = getPatternKeys("audio_", currentElement)
    const audio = audios[currentLanguage] || audios[config.defaultLang] || audios["en"]
    const enableAudio = currentElement && audio

    // Filter captions

    // CASE SENSITIVE
    // const filtered = captions
    //     .filter(caption => !filter || caption.text.indexOf(filter) !== -1)

    // CASE INSENSITIVE
    const filtered = captions ? 
        captions.filter(caption => !filter || caption.text.toLowerCase().indexOf(filter.toLowerCase()) !== -1) :
        []
                    
    // Merge filtered captions with chapters
    const merged = chapters ?
        chapters
        .concat(filtered)
        .sort((a,b) => (a.begin > b.begin) ? 1 : ((b.begin > a.begin) ? -1 : 0)) :
        []

    // const captionClassName = caption => (
    //     (caption.begin / 1000 < position && caption.end / 1000 > position) ? "caption active": "caption" 
    // )

    const captionClassName = caption => {
        if (caption.type == "caption") {
            return (caption.begin / 1000 < position && caption.end / 1000 > position) ? "caption active": "caption" 
        } else {
            return (caption.begin / 1000 < position && caption.end / 1000 > position) ? "transcript-chapter active": "transcript-chapter" 
        }
    }

    // Extract download click handler, to allow matomo notification
    const handleDownload = href => {
        // console.log("DOWNLOAD HANDLER: ", href)

        matomoNotifier({
            "type": "trackEvent",
            "args": ["trackEvent", "DownloadFile", currentElement?.id, href]
        })

        const link = document.createElement("a")
        link.href = href
        link.download = href
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
    }

    // return (
    //     <div className="captions-wrapper">
    //         <div className="captions-bar">
    //             <input 
    //                 type="search" 
    //                 className="search" 
    //                 placeholder="Search"
    //                 onChange={e => setFilter(e.target.value)} />

    //             {
    //                 enableTranscript &&
    //                 <div className="download">
    //                     <a href={transcript} download={transcript}>
    //                         <AiOutlineDownload />
    //                         <span dangerouslySetInnerHTML={{__html: t("Transcript")}} />
    //                     </a>
    //                 </div>
    //             }

    //             {
    //                 enableAudio &&
    //                 <div className="download">
    //                     <a href={audio} download={audio}>
    //                         <AiOutlineDownload />
    //                         <span dangerouslySetInnerHTML={{__html: t("Audio")}} />
    //                     </a>
    //                 </div>
    //             }
    //         </div>
    //         <ul className="captions">
    //             {
    //                 merged.map(caption => {
    //                     return <Caption 
    //                         key={`caption_${caption.begin}_${caption.end}`} 
    //                         caption={caption} 
    //                         className={captionClassName(caption)} />
    //                 })
    //             }
    //         </ul>
    //     </div>
    // )

    return (
        <div className="captions-wrapper">
            <div className="captions-bar">
                <input 
                    type="search" 
                    className="search" 
                    placeholder="Search"
                    onChange={e => setFilter(e.target.value)} />

                {
                    enableTranscript &&
                    <div className="download">
                        <a onClick={() => handleDownload(transcript)}>
                            <AiOutlineDownload />
                            <span dangerouslySetInnerHTML={{__html: t("Transcript")}} />
                        </a>
                    </div>
                }

                {
                    enableAudio &&
                    <div className="download">
                        <a onClick={() => handleDownload(audio)}>
                            <AiOutlineDownload />
                            <span dangerouslySetInnerHTML={{__html: t("Audio")}} />
                        </a>
                    </div>
                }
            </div>
            <ul className="captions">
                {
                    merged.map(caption => {
                        return <Caption 
                            key={`caption_${caption.begin}_${caption.end}`} 
                            caption={caption} 
                            className={captionClassName(caption)} />
                    })
                }
            </ul>
        </div>
    )
}

const Transcript = () => {
    const { state: playlistState } = usePlaylist()

    const { captions } = playlistState

    // Check if buttons, need to be here
    const enableCaptions = Array.isArray(captions) && captions.length > 0

    return (
        <div className="transcript">
            {
                enableCaptions && <Captions/>
            }
        </div>
    )
}

export default Transcript
