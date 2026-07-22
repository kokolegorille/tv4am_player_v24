export const hmsToSeconds = hms => +(hms.split(":").reduce((acc, time) => (60 * acc) + +time))
export const secondsToHms = seconds => new Date(1000 * seconds).toISOString().substring(11, 19)
