// Helper to transform msec to hhmmss format
// https://stackoverflow.com/questions/1322732/convert-seconds-to-hh-mm-ss-with-javascript
const msecToHhMmSs = msec => new Date(msec).toISOString().substring(11, 19)

export default msecToHhMmSs
