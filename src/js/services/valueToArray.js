const valueToArray = value => {
    if (value && typeof value === "string") {
        return value.split(";").map(s => s.trim())
    } else if (value && Array.isArray(value)) {
        return value
    } else {
        return []
    }
}

export default valueToArray