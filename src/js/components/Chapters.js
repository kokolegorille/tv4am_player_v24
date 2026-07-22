import React from "react"
// Use i18n
import { useTranslation } from "react-i18next"

import { usePlaylist } from "../hooks/usePlaylist"
import { usePlayer } from "../hooks/usePlayer"

import msecToHhMmSs from "../services/msecToHhMmSs"
import matomoNotifier from "../services/matomoNotifier"

const Chapter = ({chapter, className}) => {
    const { actions: playerActions } = usePlayer()
    const { state: playlistState } = usePlaylist()
    const { currentElement } = playlistState

    const handleClick = (chapter, event) => {
        console.log("CHAPTER CLICK: ", chapter)
        event.preventDefault()

        matomoNotifier({
            "type": "trackEvent",
            "args": ["trackEvent", "ChapterClick", chapter?.begin, currentElement.id]
        })

        playerActions.seek(chapter.begin / 1000)
    }

    // return (
    //     <div className={className}>
    //         <a 
    //             className="hms" 
    //             onClick={() => playerActions.seek(chapter.begin / 1000)}>
    //             {msecToHhMmSs(chapter.begin)}
    //         </a>
    //         <span onClick={() => playerActions.seek(chapter.begin / 1000)}>{chapter.text}</span>
    //     </div>
    // )

    return (
        <div className={className}>
            <a 
                className="hms" 
                onClick={e => handleClick(chapter, e)}>
                {msecToHhMmSs(chapter.begin)}
            </a>
            <span onClick={e => handleClick(chapter, e)}>{chapter.text}</span>
        </div>
    )
}

const Chapters = () => {
    const { t } = useTranslation()
    const { state: playlistState } = usePlaylist()
    const { chapters } = playlistState

    const { state: playerState } = usePlayer()
    const { time: { position } } = playerState

    const chapterClassName = chapter => {
        return (chapter.begin / 1000 < position && chapter.end / 1000 > position) ? "chapter active": "chapter" 
    }

    return (
        <>
        {
            chapters && 
            <div className="chapters-wrapper">
                <ul className="chapters">
                    {
                        chapters && 
                        chapters.map(chapter => {
                            const key = `chapter_${chapter.begin}_${chapter.text}`
                            return <Chapter key={key} chapter={chapter} className={chapterClassName(chapter)} />
                        })
                    }
                </ul>
            </div>
        }
        </>
    )
}

export default Chapters