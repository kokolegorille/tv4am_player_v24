/**
 * ErrorBoundary - v24 lot C4.2
 *
 * Wraps a subtree of the player UI so that a crash in one component
 * (e.g. a malformed playlist crashing IndexV24's render) doesn't take
 * down the entire player. Shows a minimal fallback UI in place of the
 * crashed subtree.
 *
 * Usage:
 *   <ErrorBoundary label="Index">
 *     <IndexV24 />
 *   </ErrorBoundary>
 *
 * In dev, the original error is logged to console. In prod (debug=false
 * in i18n), only the fallback shows; the error stays in console for
 * later inspection.
 */

import React from "react"

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props)
        this.state = { hasError: false, error: null }
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error }
    }

    componentDidCatch(error, errorInfo) {
        const label = this.props.label || "component"
        /* Always log to console with a clearly identifiable prefix so a
           developer can locate the issue. */
        console.error(`[tv4am ErrorBoundary] ${label} crashed:`, error)
        if (errorInfo && errorInfo.componentStack) {
            console.error(`[tv4am ErrorBoundary] Component stack:`, errorInfo.componentStack)
        }

        /* Matomo notification if available - lets you measure crashes
           in production. */
        if (typeof window !== "undefined" && Array.isArray(window._paq)) {
            try {
                window._paq.push(["trackEvent", "PlayerError", label, String(error && error.message || error)])
            } catch (_) { /* never let analytics break the fallback */ }
        }
    }

    handleRetry = () => {
        this.setState({ hasError: false, error: null })
    }

    render() {
        if (this.state.hasError) {
            const label = this.props.label || "Composant"
            /* Custom fallback prop takes precedence if provided. */
            if (typeof this.props.fallback === "function") {
                return this.props.fallback(this.state.error, this.handleRetry)
            }
            return (
                <div className="tv4am-error-boundary" role="alert">
                    <p className="tv4am-error-boundary__message">
                        {label} indisponible
                    </p>
                    <button
                        type="button"
                        className="tv4am-error-boundary__retry"
                        onClick={this.handleRetry}
                    >
                        Réessayer
                    </button>
                </div>
            )
        }
        return this.props.children
    }
}

export default ErrorBoundary
