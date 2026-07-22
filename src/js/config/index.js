// // DEVELOPMENT
// // const ROOT_SOCKET = "wss://localhost"
// const ROOT_SOCKET = "ws://localhost:4000"
// // const ROOT_SOCKET = "wss://prem.4am.ch:5443"
// // PRODUCTION
// // const ROOT_SOCKET = "wss://prem.4am.ch"

// export const SOCKET_URL = `${ROOT_SOCKET}/socket`

// The list of available channels, by topic
// Define a receive list per channel to set on channel event
export const CHANNELS = {
    player: {
        presence: false,
        send: [
            // Debug
            "ping", "pong",
        ],
        receive: [
            // Debug
            "ping", "pong", 
            // Remote control
            "play", "pause",
            // Receive all transcripts, maybe with traductions
            "pushTranscriptions",
            // Receive one
            "pushTranscription",
            // Receive one transcript, maybe with traductions
            "pushTraductions",
            // Receive one
            "pushTraduction",
            // Delete one transcript
            "deleteTranscription",
            // Delete all transcripts
            "deleteAllTranscriptions",
            // Delete one traduction
            "deleteTraduction",
            // Delete all traductions
            "deleteAllTraductions",
            // Stream
            "pushPartialTranscription",
            "pushPartialTraduction",
            // Stream with traductions
            "pushFullPartial",
            "pushFull",
        ]
    },
    realtime: {
        presence: false,
        send: [
            // Debug
            "ping", "pong",
        ],
        receive: [
            // Debug
            "ping", "pong", 
            // Remote control
            "play", "pause",
            // Receive all transcripts, maybe with traductions
            "pushTranscriptions",
            // Receive one
            "pushTranscription",
            // Receive one transcript, maybe with traductions
            "pushTraductions",
            // Receive one
            "pushTraduction",
            // Delete one transcript
            "deleteTranscription",
            // Delete all transcripts
            "deleteAllTranscriptions",
            // Delete one traduction
            "deleteTraduction",
            // Delete all traductions
            "deleteAllTraductions",
            // Stream
            "pushPartialTranscription",
            "pushPartialTraduction",
            // Stream with traductions
            "pushFullPartial",
            "pushFull",
        ]
    },
    live_plugin: {
        presence: false,
        send: [
            // Debug
            "ping", "pong",
            // vote for polls
            "vote"
        ],
        receive: [
            // Debug
            "ping", "pong", 
            // OVERLAYS
            // Receive all live overlays
            "pushOverlays",
            // Receive one overlay
            "pushOverlay",
            // Delete one overlay
            "deleteOverlay",
            // POLLS
            // Receive all live polls
            "pushPolls",
            // Receive one poll
            "pushPoll",
            // Delete one poll
            "deletePoll",
            // updateResults
            "updateResults",
        ]
    }
}

// Max transcripts kept in state per language.
// C8.2: raised from 10 to 2000. With the cap at 10, once the 11th sentence
// arrived every new push EJECTED the oldest sentence from the START of the
// flow paragraph -> the whole text re-wrapped from the beginning -> the
// "sliding" came back after ~10 sentences (perfect until then, degraded
// after: exactly the reported symptom). Append-only is only guaranteed if
// nothing is ever removed from the head during a live.
// Memory is bounded per element by the C7.5 reset on element change:
// a 5h live ≈ ~1800 segments ≈ a few hundred KB of text - negligible.
export const MAX_TRANSCRIPTS = 2000