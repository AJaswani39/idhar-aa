# Original soundtrack recordings

Place developer-owned recordings here. Set the corresponding entry in
`src/engine/soundtrackRegistry.js` to `playbackType: "recording"` and give it a
`source` URL such as `${import.meta.env.BASE_URL}audio/<actual-filename>`.
A recorded track can omit its duration. ConeTunes reads it after decoding.
No recordings ship with v0.2.4.
