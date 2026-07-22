import React, { useEffect, useState } from "react"
// Use i18n
import { useTranslation } from "react-i18next"

import { usePlaylist } from "../hooks/usePlaylist"
import { usePlayer } from "../hooks/usePlayer"

import Timelines from "./Timelines"

// // The relative size of the svg
// const VIEWBOX_WIDTH = 1000
// // Height of one timeline
// const TIMELINE_HEIGHT = 50
// // const TIMELINE_HEIGHT = 20
// // Height of one period
// const PERIOD_HEIGHT = 8
// // The rayon of the running circle
// const RAYON = 6

// PRIMITIVES

// const rectangle = (x, y, w, h, onclick) => (
//     <rect 
//         className="period"
//         x={x} y={y} 
//         width={w} height={h} 
//         // style={{fill: "rgb(0, 255, 0)", stroke: "rgb(0, 0, 255)", strokeWidth: 1}} 
//         onClick={onclick} />
// )

// const circle = (cx, cy, r, fill = "#008dc9") => (
//     <circle 
//         className="endMarker"
//         cx={cx}
//         cy={cy}
//         r={r}
//         style={{fill: fill}} />
// )

// const line = (x1, y1, x2, y2, stroke = "gray") => (
//     <line 
//         key={`${x1}${y1}`} 
//         x1={x1} y1={y1} 
//         x2={x2} y2={y2} 
//         style={{stroke: stroke, strokeWidth: 1}} />
// )

// const text = (x, y, message, onclick) => (
//     <text 
//         className="period-label" 
//         key={message} x={x} y={y} 
//         // fontFamily={FONT_FAMILY} 
//         // fontSize={FONT_SIZE}
//         onClick={onclick} >
//         {message}
//     </text>
// )

// SUB COMPONENTS

// const Period = ({x, y, w, h, callback}) => rectangle(x, y, w, h, callback)
// const Label = ({x, y, label, callback}) => text(x, y, label, callback)

// const Timeline = ({y, periods, duration}) => {
//     const { actions } = usePlayer()

//     const drawPeriods = (y, periods) => {
//         return periods.map(period => {
//             if(duration) {
//                 // console.log(period)
//                 const x = period.start_msec / duration
//                 const w = (period.end_msec - period.start_msec) / duration
//                 const callback = () => actions.seek(period.start_msec / 1000)
//                 return <Period 
//                     key={period.id} 
//                     x={x} y={y} w={w} h={PERIOD_HEIGHT} 
//                     period={period} 
//                     callback={callback} />
//             }
//         })
//     }

//     return (
//     <>
//         { drawPeriods(y - PERIOD_HEIGHT / 2, periods) }
//         { line(0, y, VIEWBOX_WIDTH, y, "white") }
//     </>
//     )
// }

// const SelectedFace = ({selectedFace, duration}) => {
//     // const len = sortedFaces.length
//     // const y = (len - index) * TIMELINE_HEIGHT
//     const y = 30
//     const sortedPeriods = selectedFace.periods.sort(
//         (a,b) => (a.start_msec > b.start_msec) ? 1 : ((b.start_msec > a.start_msec) ? -1 : 0)
//     )
//     const faceName = face => face.is_known ? face.name : "Unknown"
//     const label = faceName(selectedFace)

//     // Link to public live faces
//     const faceUrl = `/live_faces/${selectedFace.id}`

//     // const labelCallback = () => console.log(faceUrl)
//     const labelCallback = () => location.href = faceUrl

//     return [
//         <Label 
//             key={`label_${label}`} 
//             x={0} y={y - PERIOD_HEIGHT} 
//             label={label} 
//             callback={labelCallback}/>,
//         <Timeline 
//             key={`timeline_${label}`} 
//             y={y} 
//             periods={sortedPeriods} 
//             duration={duration} />
//     ]
// }

// const SelectedFace = ({selectedFace, duration}) => {
//     // const len = sortedFaces.length
//     // const y = (len - index) * TIMELINE_HEIGHT
//     const y = 30
//     const sortedPeriods = selectedFace.periods.sort(
//         (a,b) => (a.start_msec > b.start_msec) ? 1 : ((b.start_msec > a.start_msec) ? -1 : 0)
//     )
//     // All faces are known!
//     const faceName = face => face.name

//     const label = faceName(selectedFace)

//     return <Timeline 
//             key={`timeline_${label}`} 
//             y={y} 
//             periods={sortedPeriods} 
//             duration={duration} />
// }

const Faces = () => {
    const { t } = useTranslation()
    const { state: playerState } = usePlayer()
    const { state: playlistState} = usePlaylist()
    const { faces } = playlistState
    const { time } = playerState
    const { position } = time
    // const viewbox_height = TIMELINE_HEIGHT

    // Internal state
    const [duration, setDuration] = useState()
    // const [selectedFace, setSelectedFace] = useState()

    // Sort and filter faces.
    // This could be done server side too.
    //
    // No need to filter is_known, as they should all be known!
    const sortedFaces = faces ? 
        faces
        // .filter(face => face.is_known)
        .sort((a,b) => (a.name > b.name) ? -1 : ((b.name > a.name) ? 1 : 0)) : 
        []

    // All faces are known!
    // const faceName = face => face.name

    // For the running red line...
    // const lineX = position / (duration || 0) * 1000
    // const lineH = sortedFaces.length * TIMELINE_HEIGHT
    // const lineH = TIMELINE_HEIGHT

    // For the running white dot
    const cx = position / (duration || 0) * 1000

    // default className
    const defaultClassName = "btn-avatar d-inline-flex flex-column justify-content-center"

    useEffect(() => {
        if (!!time) setDuration(time.duration)
    }, [time])

    return (
        <div className="speakers-wrapper">
            <Timelines timelines={faces} />
        </div>
    )
}

export default Faces
