import React, { useState } from "react"

import { FaStar, FaRegStar } from "react-icons/fa"

import { usePhx } from "../../hooks/usePhx"

// const roundTo = (value, decimals) => Number(Math.round(value + 'e' + decimals) + 'e-' + decimals)

const ClosePoll = ({callback}) => {
    return (
        <div className="poll-close">
            <a className="close-link" onClick={callback}>X</a>
        </div>
    )
}

const ThankYou = ({results, callback, label}) => {
    /* C8.5: libelle surchargeable par la regie via poll.settings.thank_you_label */
    return (
        <div className="poll poll--thankyou">
            <ClosePoll callback={callback} />
            <h3>{label || "Merci pour votre participation !"}</h3>
            {
                results && <RatingsResults results={results} />
            }
        </div>
    )
}

// const RatingsPoll = (props) => {
//     const { poll, topic } = props
//     const { actions: phxActions } = usePhx()
//     const { send } = phxActions

//     // Votes
//     const [vote, setVote] = useState(null)
//     const [voteHover, setVoteHover] = useState(null)

//     // Helper function to create a range from start/stop
//     const range = (a, b) => Array(Math.abs(a-b)+1).fill(a).map((v,i)=>v+i*(a>b?-1:1))
    
//     const handleClick = (_e, rate) => {
//         // console.log("E: ", e, "RATE: ", rate)
//         // alert(`Your rate is ${rate}`)
//         send(topic, "vote", {id: poll.id, value: rate})
//         setVote(rate)
//     }

//     const handleHover = (_e, rate) => {
//         setVoteHover(rate)
//     }

//     return (
//         <div className="poll">
//             <p>ID: {poll.id}</p>
//             <p>TYPE: {poll.type}</p>
//             <p>MAX RATINGS: {poll.max_ratings}</p>
//             <p>SETTINGS: {JSON.stringify(poll.settings)}</p>
//             <div className="ratings">
//             {
//                 range(1, poll.max_ratings)
//                     .map(rate => 
//                         <Star 
//                             key={rate} 
//                             rate={rate} 
//                             vote={vote} 
//                             voteHover={voteHover} 
//                             callback={handleClick}
//                             hoverCallback={handleHover} />
//                     )
//             }
//             </div>
//         </div>
//     )
// }

const RatingsPoll = (props) => {
    const { poll, topic } = props
    const { actions: phxActions } = usePhx()
    const { send } = phxActions

    // Votes
    const [vote, setVote] = useState(null)
    const [voteHover, setVoteHover] = useState(null)
    const [close, setClose] = useState(null)

    const results = poll.results && !poll.settings.hide_live_results ?
        `${parseFloat(poll.results.value).toFixed(2)} # ${poll.results.total}` :
        null

    // Helper function to create a range from start/stop
    const range = (a, b) => Array(Math.abs(a-b)+1).fill(a).map((v,i)=>v+i*(a>b?-1:1))
    
    const handleClick = (_e, rate) => {
        // console.log("E: ", e, "RATE: ", rate)
        // alert(`Your rate is ${rate}`)
        send(topic, "vote", {id: poll.id, value: rate})
        setVote(rate)
    }

    const handleHover = (_e, rate) => {
        setVoteHover(rate)
    }

    // Close callback
    const callback = () => setClose(true)

    if (close) return null

    if(vote) return (
        <ThankYou
            results={results}
            callback={callback}
            label={poll.settings && poll.settings.thank_you_label} />
    )

    return (
        <div className="poll">
            <ClosePoll callback={callback} />
            <h3>{poll.label}</h3>
            <div className="ratings">
            {
                range(1, poll.max_ratings)
                    .map(rate => 
                        <Star 
                            key={rate} 
                            rate={rate} 
                            vote={vote} 
                            voteHover={voteHover} 
                            callback={handleClick}
                            hoverCallback={handleHover} />
                    )
            }
            </div>
            {
                results && <RatingsResults results={results} />
            }
        </div>
    )
}

const RatingsResults = ({results}) => {
    return (
        <div className="results">
            {results}
        </div>
    )
}

// const Star = (props) => {
//     const {rate, callback} = props
//     return (
//         <div className="star" onClick={e => callback(e, rate)}>
//             {rate} <FaRegStar />
//         </div>
//     )
// }

const Star = (props) => {
    const {rate, vote, voteHover, callback, hoverCallback} = props
    return (
        <div 
            className="star" 
            onClick={e => callback(e, rate)}
            onMouseEnter={e => hoverCallback(e, rate)}
            onMouseLeave={e => hoverCallback(e, null)} >
            { 
                rate <= (voteHover || vote) && 
                <FaStar /> 
            }
            { 
                rate > (voteHover || vote) && 
                <FaRegStar />
            }
        </div>
    )
}

const MultipleChoicePoll = (props) => {
    /* C8.5: version PROD (remplace le rendu debug).
       - settings.multiple: false -> choix unique, vote IMMEDIAT au clic
         (comportement Slido)
       - settings.multiple: true  -> selection multiple + bouton Valider
       Le vote part sur le meme canal que le rating:
         send(topic, "vote", { id, value })
       value = id d option (choix unique) ou tableau d ids (multiple). */
    const { poll, topic } = props
    const { actions: phxActions } = usePhx()
    const { send } = phxActions

    const multiple = Boolean(poll.settings && poll.settings.multiple)

    const [selected, setSelected] = useState([])
    const [voted, setVoted] = useState(false)
    const [close, setClose] = useState(false)

    const handleOption = (option) => {
        if (voted) return
        if (multiple) {
            setSelected(sel =>
                sel.includes(option.id)
                    ? sel.filter(id => id !== option.id)
                    : [...sel, option.id]
            )
        } else {
            setSelected([option.id])
            send(topic, "vote", { id: poll.id, value: option.id })
            setVoted(true)
        }
    }

    const handleSubmit = () => {
        if (!selected.length) return
        send(topic, "vote", { id: poll.id, value: selected })
        setVoted(true)
    }

    const callback = () => setClose(true)

    if (close) return null

    if (voted) return (
        <ThankYou
            callback={callback}
            label={poll.settings && poll.settings.thank_you_label} />
    )

    return (
        <div className="poll poll--choice">
            <ClosePoll callback={callback} />
            {poll.label && <h3>{poll.label}</h3>}
            <div className="poll__options">
            {
                (poll.options || []).map(option => (
                    <button
                        key={option.id}
                        type="button"
                        className={selected.includes(option.id)
                            ? "poll__option poll__option--selected"
                            : "poll__option"}
                        onClick={() => handleOption(option)}
                        aria-pressed={selected.includes(option.id)}
                    >
                        <span className="poll__option-check" aria-hidden="true" />
                        <span className="poll__option-label">{option.label}</span>
                    </button>
                ))
            }
            </div>
            {
                multiple &&
                <button
                    type="button"
                    className="poll__submit"
                    onClick={handleSubmit}
                    disabled={!selected.length}
                >
                    {(poll.settings && poll.settings.submit_label) || "Valider"}
                </button>
            }
        </div>
    )
}

const BasePoll = () => {
    /* C8.5: en prod, un type de sondage inconnu ne rend RIEN
       (l ancien dump debug ID/TYPE/SETTINGS est retire). */
    return null
}

const Poll = (props) => {
    const { poll, topic } = props

    switch(poll.type) {
        case "ratings":
            return <RatingsPoll poll={poll} topic={topic} />
        case "multiple_choice":
            return <MultipleChoicePoll poll={poll} topic={topic} />
        default:
            return <BasePoll poll={poll} topic={topic} />
    }
}

export default Poll