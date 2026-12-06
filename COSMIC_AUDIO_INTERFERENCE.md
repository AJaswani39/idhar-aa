# Cosmic Audio Interference

ConeTunes ships three original procedural tracks: ConeOS Theme, Betu’s Lullaby
and Tritonefinity. Moochh Groove, Instance 0, Null Zone and Bittersweet await
original recordings. Unidentified Recording is locked behind a future narrative
event and has no audio source.

## Tritonefinity

The prototype uses 12/8 with four dotted-quarter beats per bar. The five tempo
stages are 83, 100, 125, 140 and 160 dotted-quarter BPM. Each stage defaults to
three bars. Pass five bar counts to `tritonefinity()` to change the repetitions.
Tempo changes occur on bar lines. The development soundboard can audition each
stage in isolation.

The motif starts on eighth-note subdivisions 1, 4, 7 and 10, voiced as root,
raised fourth, upper root and raised fourth. A sustained pedal sits an octave
below the motif. From the third beat, the raised fourth overlaps the motif.
The motif advances chromatically by a semitone per bar, beginning C–F♯, C♯–G,
D–A♭ and E♭–A. The pitch classes wrap into the original octave after twelve bars.
The later stages add an upper raised fourth on the eighth subdivision, a
semitone above the upper root on the last subdivision, and a sustained flat
second in the fastest stage. The final bar keeps its tritone and flat-second
tension through the envelope decay.

## Audio routing and priority

Each run uses one shared Web Audio context and a mixer with MUSIC, SYSTEM,
COSMIC and CINEMATIC gains feeding MASTER. ConeOS sources route to SYSTEM.
Instance 0 harmonies route to COSMIC and the Deep Black prelude routes to
CINEMATIC. The master mute gates the entire graph. Procedural scores render
to a bounded mono buffer. The music player uses the Web Audio clock for seek
and suspend offsets, and run-level state keeps playback independent of windows.

The player resolves overlapping interruptions in this order:
SILENCE, STOP, HOLD, PAUSE, DUCK. Ending an interruption releases its own token.
A manual pause clears the intent to resume. A severe STOP clears that intent
and resets elapsed time. Suspension for a major scene keeps the selected track
and position and requires Play afterwards. SILENCE cancels cue scheduling and
music immediately. The prelude permits only its registered sequence. Muted
gameplay cues can still apply their interruption policy without scheduling
audible oscillators.

The greeting plays once per run after three seconds of eligible listening.
It uses ordinary Betu communication metadata and has no session reducer action.
The canonical harmonic path applies music priority only after accepting a
gameplay cue. The soundtrack path has no access to the cosmic event reducer.
The `play`, `seek`, `interrupt` and `release` methods are available to future
narrative controllers. Dev soundboard previews run in an isolated page.

## Manual playtest

1. Initialize ConeOS. Open ConeTunes and confirm nothing plays until you press Play.
   Try previous, next, keyboard seeking, repeat, shuffle and each volume control.
   Switch to File Explorer and close it while listening.
2. Start a track in ordinary exploration and wait for “kya sun rahe ho, betu?”
   Listen for the connection chime and temporary volume reduction. Dismiss the
   communication, then switch tracks and confirm the greeting stays dismissed.
   In another run, pause during the greeting and confirm playback stays paused.
3. Play Tritonefinity. Listen across all five stages and confirm the soundtrack
   causes no warnings. Trigger an existing Cosmic Tritone and check for an
   isolated cue, a visible warning and suspended playback. Confirm the higher
   warning stops playback. In the optional sealed archive path, check that the
   Petrushka directive holds playback until its communication resolves.
4. Enter the Null Zone while listening. Check the initial quiet, the normal
   manifestation cue, and the saved track and position back in ConeOS. Press
   Play to resume. Repeat after a renderer cinematic.
5. Enter the Death Gate while playing. Listen for immediate silence in Cosmic
   Silence and Vengeance. Choose Stay seated and listen for the Void Bell
   prelude followed by Deep Black silence. Verify New Game clears ConeTunes
   and allows the one-time greeting again.
6. Open `/harmonic-soundboard` on the development server. Preview each tempo
   stage and test Duck, Pause, Hold, Resume / Release and Stop All Audio.
