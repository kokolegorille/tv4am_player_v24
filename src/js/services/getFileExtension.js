// Returns the file extension for a given path
// package.json => .json

const getFileExtension = filePath => filePath.slice(filePath.lastIndexOf("."))

export default getFileExtension