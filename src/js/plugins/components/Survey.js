import React, { useEffect, useState } from "react"

import { usePluginSurveys } from "../hooks/usePluginSurveys"
import { useMultistepForm } from "../hooks/useMultistepForm"

import CloseWidget from "./CloseWidget"

const Survey = () => {
    const { state: pluginSurveysState } = usePluginSurveys()
    const { state: multistepFormState, actions: multistepFormActions } = useMultistepForm()

    const { currentSurvey } = pluginSurveysState
    const { steps, currentStepIndex, currentElements } = multistepFormState

    const [show, setShow] = useState(true)
    const [formState, setFormState] = useState({})

    const updateFields = obj => {
        console.log("Updating Fields : ", obj)
        setFormState({...formState, ...obj})
    }

    const renderField = element => {
        switch(element.type) {
            case "text":
                return (
                    <div className="form-group">
                        <label>{element.label || element.name}</label>
                        <textarea 
                            id={element.name} 
                            name={element.name} 
                            placeholder="Your opinion counts..."
                            rows="5"
                            cols="50"
                            required={element.required}
                            value={formState[element.name]}
                            onChange={e => updateFields({[element.name]: e.target.value})}
                            type="text"></textarea>
                    </div>
                ) 
            case "radio":
                return (
                    <div className="form-group">
                        <label>{element.label || element.name}</label>
                        <div className="option-wrapper">
                            {element.options.map(option => (
                                <div className="option">
                                    <label 
                                        className="option-label"
                                        htmlFor={option.label}>{option.label}</label>
                                    <input 
                                        id={option.label} 
                                        name={element.name} 
                                        value={option.value}
                                        type="radio"
                                        checked={option.value === formState[element.name]}
                                        onChange={e => updateFields({[element.name]: e.target.value})}
                                        required={element.required}></input>
                                </div>
                            ))}
                        </div>
                    </div>
                )
            case "select":
                return (
                    <div className="form-group">
                        <label>{element.label || element.name}</label>
                        <select 
                            id={element.name} 
                            name={element.name}
                            onChange={e => updateFields({[element.name]: e.target.value})} >
                            {element.options.map(option => (
                                <option 
                                    value={option.value}
                                    selected={option.value === formState[element.name]}
                                    >{option.label}</option>
                            ))}
                        </select>
                    </div>
                )
            case "star":
                return (
                    <div className="form-group">
                        <label>{element.label || element.name}</label>
                        <div className="star-wrapper">
                            {
                                [1, 2, 3, 4, 5].map(
                                    index => (
                                        <span 
                                            onClick={() => updateFields({[element.name]: index})}
                                            className={
                                                formState[element.name] != undefined && index <= formState[element.name] ? 
                                                "star checked" : 
                                                "star"
                                            }
                                        >★</span>
                                    )
                                )
                            }
                        </div>
                    </div>
                )
            case "info":
                return (
                    <div className="form-group">
                        <h2>{element.label || element.name}</h2>
                        <p>{element.content}</p>
                    </div>
                )
            case "checkbox":
                return (
                    <div className="form-group">
                        <label htmlFor={element.name}>{element.label || element.name}
                        <input 
                            id={element.name} 
                            name={element.name} 
                            required={element.required}
                            checked={!!formState[element.name] && formState[element.name] !== "false"}
                            value={!!formState[element.name] && formState[element.name] !== "false" ? false : true}
                            onChange={e => updateFields({[element.name]: e.target.value})}
                            type="checkbox"></input>
                            </label>
                    </div>
                )
            default:
                return (
                    <div className="form-group">
                        <label htmlFor={element.name}>{element.label || element.name}</label>
                        <input 
                            id={element.name} 
                            name={element.name} 
                            required={element.required}
                            value={formState[element.name]}
                            onChange={e => updateFields({[element.name]: e.target.value})}
                            type={element.type}></input>
                    </div>
                )
        }
    }

    const handleOnSubmit = e => {
        e.preventDefault()
        if (multistepFormActions.isLast()) {
            alert(JSON.stringify(formState))
        } else {
            multistepFormActions.next()
        }
    }

    // To avoid shortcuts interference!
    // For example, spacebar toggle play/pause
    const handleOnKeyDown = e => e.stopPropagation()

    // Load steps when current survey change
    useEffect(() => {
        if (currentSurvey && currentSurvey.steps) {
            multistepFormActions.setSteps(currentSurvey.steps)
        }
    }, [currentSurvey])

    // Set initial form state
    useEffect(() => {
        if (currentSurvey) {
            const initState = currentSurvey.steps.flatMap(
                step => step.elements
            ).reduce(
                (acc, el) => {
                    acc[el.name] = el.value
                    return acc
                },
                {}
            )

            setFormState(initState)
        }
    }, [currentSurvey])

    useEffect(() => {
        if (steps.length > 0 && steps[currentStepIndex]) {
            const elements = steps[currentStepIndex].elements
            multistepFormActions.setCurrentElements(elements)
        } else {
            multistepFormActions.setCurrentElements([])
        }
    }, [steps, currentSurvey, currentStepIndex])

    if (! currentSurvey) { return null }

    return (
        <div id="surveys-wrapper" className="widget-wrapper">
            <div className={show ? "widget open" : "widget"}>
                {
                    !show && 
                    <div className="widget-link" onClick={() => setShow(!show)} >
                        <div>Open Survey</div>
                    </div>
                }
                {
                    show &&
                    <div className="widget-content">
                        <CloseWidget callback={() => setShow(!show)} />

                        <div className="progress-container">
                            <div 
                                className="progress" 
                                style={{width: ((currentStepIndex) / (steps.length - 1) * 100 + "%")}}/>
                            {
                                steps.map((_, index) => (
                                    <div key={index} class={index <= currentStepIndex ? "circle active" : "circle"}>{index + 1}</div>
                                ))
                            }
                        </div>
                        { 
                            steps[currentStepIndex] && steps[currentStepIndex].name && 
                            <h3 className="step-title">{steps[currentStepIndex].name}</h3> 
                        }

                        <form onSubmit={handleOnSubmit} onKeyDown={handleOnKeyDown}>
                            <div className="form-wrapper">
                                {
                                    currentElements.length > 0 && 
                                    currentElements.map(element => renderField(element))
                                }
                            </div>
                            <div className="widget-controls">
                                <button 
                                    type="button" 
                                    className="btn"
                                    disabled={multistepFormActions.isFirst()}
                                    onClick={multistepFormActions.back}>Back
                                </button>
                                <button 
                                    type="submit"
                                    className="btn">
                                    {multistepFormActions.isLast() ? "Finish" : "Next"}
                                </button>
                            </div>
                        </form>
                    </div>
                }
            </div>
        </div>
    )
}

export default Survey

// import React from "react"

// import { usePluginSurveys } from "../hooks/usePluginSurveys"

// const Survey = () => {
//     const { state: pluginSurveysState } = usePluginSurveys()
//     const { currentSurvey } = pluginSurveysState

//     const handleOnSubmit = e => {
//         e.preventDefault()
//         console.log(e.target)
//     }

//     if (! currentSurvey) { return null }
//     return (
//         <div id="surveys-wrapper">
//             <div class="widget">
//                 <div class="widget-content">
//                     <h2>Survey</h2>
//                     <form onSubmit={handleOnSubmit} >
//                         {currentSurvey.elements.map(element => (
//                             <div key={element.name}>
//                                 { element.type == "text" &&
//                                     <div>
//                                         <label>{element.name}</label>
//                                         <textarea 
//                                             name={element.name} 
//                                             type="text" />
//                                     </div>
//                                 }
//                                 { element.type == "checkbox" &&
//                                     <div>
//                                         <label htmlFor={element.name}>{element.name}</label>
//                                         <input 
//                                             id={element.name} 
//                                             name={element.name} 
//                                             type="checkbox"></input>
//                                     </div>
//                                 }
//                                 { element.type == "radio" && (
//                                     <div>
//                                         <label>{element.name}</label>
//                                         {element.options.map(option => (
//                                             <span>
//                                                 <label 
//                                                     className="option-label"
//                                                     htmlFor={option.label}>{option.label}</label>
//                                                 <input 
//                                                     id={option.label} 
//                                                     name={element.name} 
//                                                     value={option.value}
//                                                     type="radio"></input>
//                                             </span>
//                                         ))}
//                                     </div>
//                                     )
//                                 }
//                                 { element.type == "select" &&
//                                     <select name={element.name}>
//                                         {element.options.map(option => (
//                                             <option value={option.value}>{option.label}</option>
//                                         ))}
//                                     </select>
//                                 }
//                                 { element.type == "star" &&
//                                     <div>
//                                         <label>{element.name}</label>
//                                         <span>★</span>
//                                         <span>★</span>
//                                         <span>★</span>
//                                         <span>★</span>
//                                         <span>★</span>
//                                         <span>★</span>
//                                     </div>
//                                 }
//                             </div>
//                         ))}
//                         <input type="submit"/>
//                     </form>
//                 </div>
//             </div>
//         </div>
//     )
// }

// export default Survey