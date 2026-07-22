import React, { useEffect, useRef, useState } from "react"
import { FaChevronLeft, FaChevronRight } from "react-icons/fa"

import { usePlaylist } from "../hooks/usePlaylist"
import { useConfig } from "../hooks/useConfig"

const SCROLL_AMOUNT = 30

const Category = ({category, callback, className, categoryName}) => {
    const handleClick = (e, category) => {
        e.preventDefault()
        callback(category)
    }

    return (
        <div onClick={e => handleClick(e, category)} className={className}>
            {categoryName}
        </div>
    )
}

// Setup this variable outside the component.
// Because it is used in a callback of an event listener.
let lastX

const Categories = () => {
    const { state: playlistState, actions: playlistActions } = usePlaylist()
    // const { currentCategory, categories } = playlistState
    const { 
        currentCategory, categories,
        currentLanguage, categoryNames
    } = playlistState
    const { state: config } = useConfig()

    const categoriesRef = useRef()

    // Scroll state
    const [currentScrollLeft, setCurrentScrollLeft] = useState(0)

    // CALCULATE FROM current INSTEAD
    const [maxScrollLeft, setMaxScrollLeft] = useState(0)
    const [initCategories, setInitCategories] = useState(false)

    const scrollAmount = SCROLL_AMOUNT

    // Buttons state
    const [showPrevious, setShowPrevious] = useState(false)
    const [showNext, setShowNext] = useState(true)

    // Add a new element at start for All
    const arr = [null].concat(categories)

    const { current } = categoriesRef

    const categoryClass = category => (currentCategory === category ? 
        "category active" : 
        "category")

    // Helper to translate category name
    const categoryName = category => {
        const lang = currentLanguage || config.defaultLang
        if(lang && categoryNames[category] && categoryNames[category][lang]) {
            return categoryNames[category][lang]
        } else {
            return category
        }
    }

    // Buttons handlers
    const handleClickLeft = () => {
        if (current) {
            current.scrollBy({left: -scrollAmount})
            setCurrentScrollLeft(current.scrollLeft)
        }
    }
    const handleClickRight = () => {
        if (current) {
            current.scrollBy({left: scrollAmount})
            setCurrentScrollLeft(current.scrollLeft)
        }
    }

    // Scroll events
    useEffect(() => {
        const applyChange = () => {
            setMaxScrollLeft(current.scrollWidth - current.clientWidth)
            setCurrentScrollLeft(current.scrollLeft)
        }
        const handleResize = () => applyChange()

        const handleWheel = event => {
            // Prevent wheel to scroll main window!!!
            event.preventDefault()
            current.scrollBy({left: event.deltaY < 0 ? -scrollAmount : scrollAmount})
            applyChange()
        }

        const handleTouchStart = () => {
            current.addEventListener("touchend", handleTouchEnd)
            current.addEventListener("touchmove", handleTouchMove)
        }

        const handleTouchEnd = () => {
            current.removeEventListener("touchend", handleTouchEnd)
            current.removeEventListener("touchmove", handleTouchMove)
        }

        const handleTouchMove = event => {
            const currentX = event.touches[0].clientX

            if(currentX > lastX) {
                current.scrollBy({left: scrollAmount})
            } else if(currentX < lastX) {
                current.scrollBy({left: -scrollAmount})
            }

            lastX = currentX
            applyChange()
        }

        if (current) {
            window.addEventListener("resize", handleResize)
            current.addEventListener("wheel", handleWheel)
            current.addEventListener("touchstart", handleTouchStart)
            applyChange()
        }
        return () => {
            window.removeEventListener("resize", handleResize)
            current && current.removeEventListener("wheel", handleWheel)
            current && current.removeEventListener("touchstart", handleTouchStart)
        }
    }, [current])

    // // Buttons state
    // useEffect(() => {
    //     if(current) {
    //         setShowPrevious(currentScrollLeft > 0)
    //         // On first render, scrollWidth inside flex might return wrong value!
    //         // So, the right arrow might not appear before a resize, or a wheel
    //         setShowNext(maxScrollLeft > currentScrollLeft)
    //     }

    //     // return () => console.log("Clean up")
    // }, [current, currentScrollLeft, maxScrollLeft])

    useEffect(() => {
        if(current) {
            setShowPrevious(currentScrollLeft > 0)

            // On first render, scrollWidth inside flex might return wrong value!
            // So, the right arrow might not appear before a resize, or a wheel
            // => Add a small timeout, or use requestAnimationFrame. Both methods are working.
            // https://stackoverflow.com/questions/68250396/why-is-my-scrollwidth-showing-wrong-number-react-js

            if (!initCategories) {
                setTimeout(() => {
                    // console.log("SET SHOW NEXT", current.scrollWidth, current.clientWidth, current.scrollLeft)
                    setShowNext((current.scrollWidth - current.clientWidth) > current.scrollLeft)
                }, 100)
                setInitCategories(true)
            } else {
                requestAnimationFrame(() => {
                    // console.log("SET SHOW NEXT", current.scrollWidth, current.clientWidth, current.scrollLeft)
                    setShowNext((current.scrollWidth - current.clientWidth) > current.scrollLeft)
                })
            }
        }

        // return () => console.log("Clean up")
    }, [current, currentScrollLeft, currentLanguage, maxScrollLeft, categories])

    return (
        <div className="categories">
            <section className="category-section" ref={categoriesRef}>
                {
                    showPrevious && 
                    <button 
                        onClick={handleClickLeft}
                        className="btn-scroll scroll-left">
                        <FaChevronLeft />
                    </button>
                }
                {
                    showNext &&
                    <button 
                        onClick={handleClickRight}
                        className="btn-scroll scroll-right">
                        <FaChevronRight />
                    </button>
                }
                {
                    arr
                    .map(category => (
                        <Category 
                            key={category || "All"}
                            className={categoryClass(category)}
                            category={category} 
                            categoryName={categoryName(category || "All")}
                            callback={playlistActions.setCurrentCategory} />
                    ))
                }
            </section>
        </div>
    )
}

export default Categories



// import React from "react"

// import { usePlaylist } from "../hooks/usePlaylist"

// const Category = ({category, callback}) => {
//     const handleClick = (e, category) => {
//         e.preventDefault()
//         callback(category)
//     }

//     return (
//         <div onClick={e => handleClick(e, category)} className="category">
//             {category || "All"}
//         </div>
//     )
// }

// const Categories = () => {
//     const { state: playlistState, actions: playlistActions } = usePlaylist()
//     const { currentCategory, categories } = playlistState

//     // Add a new element at start for All
//     const arr = [null].concat(categories)

//     const categoryClass = category => (currentCategory === category ? "active" : "")
//     return (
//         <div className="categories">
//             <ul>
//                 {
//                     arr
//                     .map(category => (
//                         <li key={category || "All"} className={categoryClass(category)}>
//                             <Category 
//                                 category={category} 
//                                 callback={playlistActions.setCurrentCategory} />
//                         </li>
//                     ))
//                 }
//             </ul>
//         </div>
//     )
// }

// export default Categories






// import React, { useRef, useEffect } from "react"

// import { usePlaylist } from "../hooks/usePlaylist"

// const Category = ({category, isActive, callback}) => {
//     const handleClick = (e, category) => {
//         e.preventDefault()
//         callback(category)
//     }

//     const className = isActive ? "active element" : "element"

//     return (
//         <div onClick={e => handleClick(e, category)} className={className}>
//             {category || "All"}
//         </div>
//     )
// }

// const Categories = () => {
//     const sliderRef = useRef()
//     const { state: playlistState, actions: playlistActions } = usePlaylist()
//     const { currentCategory, categories } = playlistState

//     // Add a new element at start for All
//     const arr = [null].concat(categories)

//     const {current} = sliderRef

//     useEffect(() => {
//         if (sliderRef.current) {
//             console.log("---> ", sliderRef.current)
//         }
//     }, [current])

//     const isActive = category => (currentCategory === category ? true : false)
//     return (
//         <div className="horizontal-scroller" ref={sliderRef}>
//             {
//                 arr
//                 .map(category => (
//                     <Category 
//                         key={category || "All"}
//                         isActive={isActive(category)}
//                         category={category} 
//                         callback={playlistActions.setCurrentCategory} />
//                 ))
//             }
//         </div>
//     )
// }

// export default Categories