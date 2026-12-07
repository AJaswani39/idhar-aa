# Cosmic Audio Interference

ConeTunes ships three original procedural tracks: ConeOS Theme, Betu’s Lullaby
and Tritonefinity. Moochh Groove, Instance 0, Null Zone and Bittersweet await
original recordings. Unidentified Recording is locked behind a future narrative
event and has no audio source.

## Tritonefinity

Tritonefinity is adapted from the supplied standalone arrangement. It uses
12/8 with four dotted-quarter beats per bar. The five tempo stages are 83,
100, 125, 140 and 160 dotted-quarter BPM, each with four bars by default.
Pass five bar counts to `tritonefinity()` to change the repetitions. The
development soundboard can audition each stage in isolation.

The cosmic organ plays a different tritone on each eighth note, starting
C–F♯, C♯–G, D–A♭ and E♭–A and wrapping by octave each bar. The bass rocks
between roots, fifths and tritones over a four-bar cycle. The drums alternate
kick accents and snare backbeats, with subdivided hats and a fourth-bar fill.
Syncopated dominant chords answer a transposing lead whose complete motif
enters at 125 BPM. All parts use the same subdivision grid.

Finite playback ends with the reference's eight-note Petrushka voicing,
including C and F♯ major triads. This chord is part of the soundtrack on the
MUSIC bus. It does not invoke the narrative Petrushka cue or Cosmic Silence.

Repeat Off plays through the rest of the library once. Repeat All wraps at the
end of the library, and Repeat One uses a native whole-track loop. ConeTunes
schedules the next track on the audio clock as soon as its buffer is ready.

Infinite Tritonefinity plays the four-bar stages without the finale and
continues through a 12-bar cycle at 160 BPM. The cycle keeps the organ,
four-bar comping and kit fills, and six-bar lead transposition in phase.
The position slider shows the intro and one continuation cycle. Temporary
interruptions preserve that position. Stop resets it to the start.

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

## Adaptive danger soundtrack

Instance 0 takes over ConeTunes during eligible desktop gameplay. The music
uses the same Tritonefinity score as the standalone arrangement. The
controller generates a 12-bar loop at each tempo from the shared organ, bass,
drum, comping and lead parts. There is one active source and at most one
scheduled successor. A tempo change uses the next measure boundary and keeps
the ensemble's current bar in the 12-bar phrase. The internal threshold map
is in `src/engine/dangerSoundtrack.js`.

Canonical harmonics can duck or interrupt the override. A temporary interruption
saves the position in the phrase. Reconciliation lowers the tempo one stage
per bar and fades out at the lowest tempo. Ordinary playback remains available
afterward and resumes only when the player presses Play. The Death Gate
immediately cancels both active and scheduled music.

### Manual check

1. Play Tritonefinity from the library and switch apps. Verify ordinary
   playback and then stop it.
2. In an early run, disconnect the Cosmic Network four times. Acknowledge the
   intermediate communication as needed. After the genuine warning, open
   ConeTunes and verify the Instance 0 label and the full fusion arrangement.
3. Switch apps while it plays. Toggle master mute and confirm it covers both the
   soundtrack and harmonic cues. Return to ConeTunes and check the label.
4. Apologize through Task Manager. Hear the override wind down. Open ConeTunes
   and verify ordinary playback is available again.
5. In a fresh run, terminate twice and disconnect twice. Dismiss intermediate
   communications as needed. Listen for the quicker entrance after the warning.
   Take one more hostile action and verify immediate silence at the Death Gate.
   Follow the existing consequence sequence to an ending.
