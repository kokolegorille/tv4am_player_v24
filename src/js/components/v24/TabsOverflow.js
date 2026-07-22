/**
 * TabsOverflow - v24 lot C1.1
 *
 * Pattern C hybrid for tabs that don't fit:
 *   - Pointer "fine" (mouse): visible tabs + "more" menu (...) for the rest
 *   - Pointer "coarse" (touch): horizontal scroll with edge fade
 *
 * CHANGE FROM C1
 *   - Mode is now driven by pointer type (touch vs mouse), not by width.
 *     A wide touch screen still gets the scroll mode. A narrow mouse embed
 *     still gets the "more" menu.
 *   - Synchronous initial measurement + ResizeObserver for fit calculation.
 */

import React, { useEffect, useRef, useState, useCallback, useMemo, useLayoutEffect } from "react"

const MORE_BUTTON_WIDTH = 44
const TAB_AVG = 140

const detectCoarsePointer = () => {
    if (typeof window === "undefined") return false
    if (typeof window.matchMedia !== "function") return false
    try {
        return window.matchMedia("(pointer: coarse)").matches
    } catch (_) {
        return false
    }
}

const TabsOverflow = ({ tabs, activeTab, onChangeTab, rightActions }) => {
    const stripRef = useRef(null)
    const moreRef = useRef(null)
    const moreTriggerRef = useRef(null)
    const [containerWidth, setContainerWidth] = useState(() => {
        if (typeof document !== "undefined" && document.body) {
            return document.body.offsetWidth || 1000
        }
        return 1000
    })
    const [isCoarse, setIsCoarse] = useState(detectCoarsePointer)
    const [moreOpen, setMoreOpen] = useState(false)

    /*  Sync initial measurement + ResizeObserver */
    useLayoutEffect(() => {
        if (!stripRef.current) return
        const target = stripRef.current
        const measure = () => {
            const rect = target.getBoundingClientRect()
            if (rect.width > 0) setContainerWidth(rect.width)
        }
        measure()
        const ro = new ResizeObserver(() => measure())
        ro.observe(target)
        return () => ro.disconnect()
    }, [])

    /*  Pointer type tracking */
    useEffect(() => {
        if (typeof window === "undefined" || typeof window.matchMedia !== "function") return
        let mql
        try { mql = window.matchMedia("(pointer: coarse)") } catch (_) { return }
        const handler = (e) => setIsCoarse(e.matches)
        if (mql.addEventListener) {
            mql.addEventListener("change", handler)
            return () => mql.removeEventListener("change", handler)
        } else if (mql.addListener) {
            mql.addListener(handler)
            return () => mql.removeListener(handler)
        }
    }, [])

    /*  Click outside the more menu */
    useEffect(() => {
        if (!moreOpen) return
        const handler = (e) => {
            if (moreRef.current && moreRef.current.contains(e.target)) return
            if (moreTriggerRef.current && moreTriggerRef.current.contains(e.target)) return
            setMoreOpen(false)
        }
        document.addEventListener("click", handler)
        return () => document.removeEventListener("click", handler)
    }, [moreOpen])

    /*  Compute visible vs hidden tabs - only in mouse mode */
    const { visibleTabs, hiddenTabs } = useMemo(() => {
        if (isCoarse) {
            return { visibleTabs: tabs, hiddenTabs: [] }
        }
        const reservedForActions = rightActions ? 80 : 0
        const reservedForMore = MORE_BUTTON_WIDTH + 24
        const availableWidth = containerWidth - reservedForActions - reservedForMore - 80
        const fitCount = Math.max(1, Math.floor(availableWidth / TAB_AVG))

        if (fitCount >= tabs.length) {
            return { visibleTabs: tabs, hiddenTabs: [] }
        }
        const activeIndex = tabs.findIndex(t => t.key === activeTab)
        const visible = tabs.slice(0, fitCount)
        if (activeIndex >= fitCount) {
            visible[fitCount - 1] = tabs[activeIndex]
        }
        const hidden = tabs.filter(t => !visible.includes(t))
        return { visibleTabs: visible, hiddenTabs: hidden }
    }, [tabs, containerWidth, activeTab, isCoarse, rightActions])

    const handleTabClick = useCallback((tabKey) => {
        onChangeTab(tabKey)
        setMoreOpen(false)
    }, [onChangeTab])

    const onMoreToggle = useCallback((e) => {
        e.stopPropagation()
        setMoreOpen(s => !s)
    }, [])

    return (
        <div className="tv4am-context-panel__tabs" ref={stripRef}>
            <div
                className={`tv4am-context-panel__tabs-wrap ${isCoarse ? "tv4am-no-scrollbar" : ""}`}
                role="tablist"
                data-mode={isCoarse ? "scroll" : "more"}
            >
                {visibleTabs.map((tab) => (
                    <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={tab.key === activeTab}
                        className={`tv4am-context-panel__tab ${tab.key === activeTab ? "tv4am-context-panel__tab--active" : ""}`}
                        onClick={() => handleTabClick(tab.key)}
                    >
                        {tab.label}
                        {typeof tab.count === "number" && tab.count > 0 && (
                            <span className="tv4am-context-panel__tab-count">{tab.count}</span>
                        )}
                    </button>
                ))}
            </div>

            {!isCoarse && hiddenTabs.length > 0 && (
                <div ref={moreRef} style={{ position: "relative" }}>
                    <button
                        ref={moreTriggerRef}
                        type="button"
                        className="tv4am-context-panel__more"
                        aria-haspopup="menu"
                        aria-expanded={moreOpen}
                        title={`Plus (${hiddenTabs.length})`}
                        onClick={onMoreToggle}
                    >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                            <circle cx="12" cy="12" r="1.5" fill="currentColor" />
                            <circle cx="6" cy="12" r="1.5" fill="currentColor" />
                            <circle cx="18" cy="12" r="1.5" fill="currentColor" />
                        </svg>
                    </button>

                    <div
                        className="tv4am-context-panel__more-menu"
                        data-open={moreOpen ? "true" : "false"}
                        role="menu"
                    >
                        {hiddenTabs.map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                role="menuitem"
                                className={`tv4am-context-panel__more-option ${tab.key === activeTab ? "tv4am-context-panel__more-option--active" : ""}`}
                                onClick={() => handleTabClick(tab.key)}
                            >
                                <span>{tab.label}</span>
                                {typeof tab.count === "number" && tab.count > 0 && (
                                    <span className="tv4am-context-panel__more-option-count">{tab.count}</span>
                                )}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {rightActions && (
                <>
                    <div className="tv4am-context-panel__spacer" />
                    {rightActions}
                </>
            )}
        </div>
    )
}

export default TabsOverflow
