import React, { useEffect, useRef, useState } from "react"
import { axisBottom, select, scaleTime } from "d3"

import { usePlayer } from "../hooks/usePlayer"

import { secondsToHms } from "../services/timeService"

// The relative size of the svg
const VIEWBOX_WIDTH = 1000
// Height of one timeline
const TIMELINE_HEIGHT = 25
// Height of one period
const PERIOD_HEIGHT = 10
// The rayon of the running circle
const RAYON = 6

const MARGINS = {
    // left: 150,
    left: 25,
    right: 25,
    // top: 25,
    // bottom: 25
    top: 5,
    bottom: 5
}

// const LABEL_MARGIN_LEFT = 10

const formatTimestamp = timestamp => secondsToHms(timestamp / 1000)
const buildXscale = duration => scaleTime()
    .domain([0, duration])
    .range([MARGINS.left, VIEWBOX_WIDTH - MARGINS.right])

const circle = (cx, cy, r, fill = "#9a9a9a") => (
    <circle
        className="endMarker"
        cx={cx}
        cy={cy}
        r={r}
        style={{ fill: fill }} />
)

const Axis = ({duration}) => {
    const svgRef = useRef()
    const { state: playerState } = usePlayer()
    const { time } = playerState
    const { position } = time

    // Move the scale top... no need to center the axis
    const offsetTop = -10

    // For the running white dot
    const cx = (position && duration ? position / duration * 1000000 : 0) + MARGINS.left
    const cy = TIMELINE_HEIGHT / 2 + RAYON / 2 + offsetTop

    const viewboxHeight = TIMELINE_HEIGHT + MARGINS.top

    useEffect(() => {
        if(!!duration) {
            const xScale = buildXscale(duration)
            const xAxis = axisBottom()
                .scale(xScale)
                .tickFormat(formatTimestamp)

            const svg = select(svgRef.current)

            svg.append("g")
                .attr("id", "xAxis")
                // .style("transform", `translateY(${viewboxHeight / 2}px)`)
                .style("transform", `translateY(${viewboxHeight / 2 + offsetTop}px)`)
                .call(xAxis)
        }
        return () => console.log("Clean up")
    }, [duration])

    if (!duration) { return null }
    return (
        <svg ref={svgRef} 
            width="100%" 
            viewBox={`0 0 ${VIEWBOX_WIDTH} ${viewboxHeight || 0}`} >
            {duration && circle(cx, cy, RAYON, "#9a9a9a")}
        </svg>
    )
}

const Timeline = ({periods, duration}) => {
    const svgRef = useRef()
    const { actions } = usePlayer()

    const viewboxHeight = 2 * TIMELINE_HEIGHT + MARGINS.top

    useEffect(() => {
        const svg = select(svgRef.current)

        if(duration && periods && periods.length > 0) {

            const index = 1
            const y = index * TIMELINE_HEIGHT + MARGINS.top + (TIMELINE_HEIGHT - PERIOD_HEIGHT) / 2
    
            const x1 = MARGINS.left
            const x2 = VIEWBOX_WIDTH - MARGINS.right
            const y1 = y + PERIOD_HEIGHT / 2
            const y2 = y1

            // Adding a middle line through periods
            svg.append("line")
                .style("stroke", "#9a9a9a")
                .attr("x1", x1)
                .attr("y1", y1)
                .attr("x2", x2)
                .attr("y2", y2)

            // Processing periods
            periods.forEach(period => {
                const xScale = buildXscale(duration)

                const x = xScale(period.start_msec)
                const width = xScale(period.end_msec) - x
                const height = PERIOD_HEIGHT

                svg.append("rect")
                    .attr("x", x)
                    .attr("y", y)
                    .attr("width", width)
                    .attr("height", height)
                    .attr("class", "period")
                    // Add data attribute, to be used in click callback
                    .attr("data-start-msec", period.start_msec)
                    //
                    .attr("fill", "#000000")
                    // .attr("stroke", "blue")
                    //
                    // .on("mouseenter", e => {
                    //     console.log(e.target.dataset.startMsec)
                    // })
                    .on("click", e => actions.seek(e.target.dataset.startMsec / 1000))
                    // .on("mouseleave", e => console.log(e))
                    .append("title")
                    .text(() => formatTimestamp(period.start_msec))
            })
        }

        return console.log("Clean up")
    }, [periods, duration])

    return (
        <svg ref={svgRef} 
            width="100%" 
            viewBox={`0 0 ${VIEWBOX_WIDTH} ${viewboxHeight || 0}`} ></svg>
    )
}

// Display the details of one face
// Display a link if href is set
const Details = ({timeline}) => (
    <div className="details">
        { timeline.avatar && <img src={timeline.avatar}/>} 
        { !!timeline.href && <a href={timeline.href}>{timeline.name}</a> }
        { !timeline.href && timeline.name }
    </div>
)

const Timelines = ({timelines}) => {
    const { state: playerState } = usePlayer()

    const [duration, setDuration] = useState()

    const { time } = playerState

    useEffect(() => {
        if (!!time) {
            // Set duration in msec
            setDuration(time.duration * 1000)
        }
    }, [time])

    return (
        <div className="timelines">
            <div className="timeline-axis">
                <div className="timeline-pad"></div>
                <Axis duration={duration} />
            </div>
            <div className="timelines-wrapper">
            {
                // When the duration is not set, just display the details
                !duration && 
                timelines && timelines.length > 0 && 
                timelines.map(timeline => (
                    <div key={timeline.name} className="inline-timeline">
                        <Details timeline={timeline} />
                    </div>
                ))
            }
            { 
                // When the duration is set, display the details and timelines
                !!duration && 
                timelines && timelines.length > 0 && 
                timelines.map(timeline => (
                    <div key={timeline.name} className="timeline">
                        <Details timeline={timeline} />
                        <Timeline 
                            periods={timeline.periods}
                            duration={duration} />    
                    </div>
                ))
            }
            </div>
        </div>
    )
}

export default Timelines
