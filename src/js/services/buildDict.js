// Build a dictionnary from elements
// where keys are file path
// Used by plugins to match filename with id

const buildDict = elements => (
    elements.map(item => {
        return (Object.keys(item)
            .filter(key => key.startsWith("file"))
            .reduce((result, key) => {
                return Object.assign(result, {[item[key]]: item.id})
            }, {})
        )
    })
    // Reduce a list of objects into a single object
    .reduce((result, obj) => {
        return Object.assign(result, obj)
    }, {})
)

export default buildDict