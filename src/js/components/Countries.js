import React, { useEffect, useState } from "react"
// Use i18n
import { useTranslation } from "react-i18next"
// Icons
// import { AiFillFolderOpen } from "react-icons/ai"
// import { AiFillFolder } from "react-icons/ai"

import { usePlaylist } from "../hooks/usePlaylist"
import { usePlayer } from "../hooks/usePlayer"

import matomoNotifier from "../services/matomoNotifier"

// import msecToHhMmSs from "../services/msecToHhMmSs"

// The relative size of the svg
const VIEWBOX_WIDTH = 1000
// Height of one timeline
const TIMELINE_HEIGHT = 50
// Height of one period
const PERIOD_HEIGHT = 8
// The rayon of the running circle
const RAYON = 6

// PRIMITIVES

const rectangle = (x, y, w, h, onclick) => (
    <rect
        className="period"
        x={x} y={y}
        width={w} height={h}
        // style={{fill: "rgb(0, 255, 0)", stroke: "rgb(0, 0, 255)", strokeWidth: 1}} 
        onClick={onclick} />
)

const circle = (cx, cy, r, fill = "#9a9a9a") => (
    <circle
        className="endMarker"
        cx={cx}
        cy={cy}
        r={r}
        style={{ fill: fill }} />
)

const line = (x1, y1, x2, y2, stroke = "black") => (
    <line
        key={`${x1}${y1}`}
        x1={x1} y1={y1}
        x2={x2} y2={y2}
        style={{ stroke: stroke, strokeWidth: 1 }} />
)

// SUB COMPONENTS

const Period = ({ x, y, w, h, callback }) => rectangle(x, y, w, h, callback)

const Timeline = ({ y, periods, duration }) => {
    // console.log("PERIODS", periods, duration)

    const { actions } = usePlayer()

    const drawPeriods = (y, periods) => {
        return periods.map(period => {
            if (duration) {
                // console.log(period)
                const x = period.start_msec / duration
                const w = (period.end_msec - period.start_msec) / duration
                const callback = () => actions.seek(period.start_msec / 1000)
                return <Period
                    key={`${period.title}${period.start_msec}`}
                    x={x} y={y} w={w} h={PERIOD_HEIGHT}
                    period={period}
                    callback={callback} />
            }
        })
    }

    return (
        <>
            {drawPeriods(y - PERIOD_HEIGHT / 2, periods)}
            {line(0, y, VIEWBOX_WIDTH, y, "white")}
        </>
    )
}

const SelectedCountry = ({ currentCountry, duration }) => {
    const y = 30

    return (
        <Timeline
            y={y}
            periods={currentCountry["periods"]}
            duration={duration} />
    )
}

const Countries = ({mode}) => {
    const { t } = useTranslation()
    const { state: playerState, actions: playerActions } = usePlayer()
    const { state: playlistState, actions: playlistActions } = usePlaylist()
    const { currentElement, countries, currentCountry } = playlistState
    const { time } = playerState
    const { position } = time
    const viewbox_height = TIMELINE_HEIGHT

    const [duration, setDuration] = useState()

    // For the running white dot
    const cx = position / (duration || 0) * 1000

    useEffect(() => {
        if (!!time) setDuration(time.duration)
    }, [time])

    // REQUEST IS TO GO TO THE FIRST PERIOD
    // const handleClick = (e, country) => {
    //     e.preventDefault()
    //     playlistActions.setCurrentCountry(country)
    // }
    const handleClick = (e, country) => {
        e.preventDefault()

        // Retrieve start_msec from the first period 
        const startMsec = country.periods[0].start_msec

        const eventName = country.type == "country" ? "CountryClick" : "OtherClick"

        matomoNotifier({
            "type": "trackEvent",
            "args": ["trackEvent", eventName, country?.name, currentElement.id]
        })

        playlistActions.setCurrentCountry(country)
        if (startMsec) { playerActions.seek(startMsec / 1000) }
    }

    // const title = mode == "positions" ? t("Positions") : t("Countries")

    return (
        <div className="countries-wrapper">
            <div className="countries">
				 <p className="timeline-help">
                <span dangerouslySetInnerHTML={{__html: t("timeline-help")}} />
				</p>
                <ul>
                    {
                        countries &&
                        countries
                        .sort((a, b) => (a.name > b.name) ? 1 : ((b.name > a.name) ? -1 : 0))
                        .filter(el => mode == "positions" ? el.type !== "country" : el.type == "country")
                        .map(
                            country => (
                                <li
                                    key={country.name}
                                    className={(currentCountry && currentCountry["name"] == country.name) ? "active country" : "country"}
                                    onClick={e => handleClick(e, country)}>
                                    {country.name}
                                </li>
                            )
                        )
                    }
                </ul>
            </div>

            <svg width="100%" viewBox={`0 0 ${VIEWBOX_WIDTH} ${viewbox_height}`}>
                {
                    currentCountry &&
                    <SelectedCountry currentCountry={currentCountry} duration={duration} />
                }
                {line(0, 30, VIEWBOX_WIDTH, 30, "#9a9a9a")}
                {
                    duration &&
                    //line(lineX, 10, lineX, lineH, "red")
                    circle(cx, 30, RAYON, "#9a9a9a")
                }
            </svg>

           
        </div>
    )
}

export default Countries
