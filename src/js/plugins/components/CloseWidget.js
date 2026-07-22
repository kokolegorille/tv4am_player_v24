import React from "react"

const CloseWidget = ({callback}) => (
    <div className="widget-close">
        <a className="close-link" onClick={callback}>X</a>
    </div>
)

export default CloseWidget