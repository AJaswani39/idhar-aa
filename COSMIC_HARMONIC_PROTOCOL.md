# Cosmic Harmonic Protocol

IDHAR AA v0.2.2 uses C as the reference tonal center for mummyjaan.exe. Transposition moves every pitch in a cue by the same number of semitones. Its source and narrative meaning remain attached to the registry entry.

## Audition a harmony

Start the Vite development server and open `/harmonic-soundboard`. Choose an entry, then select **Play preview**. The reference notes show the canonical spelling and octave. The preview notes reflect the selected transposition, octave, and voicing. **Stop All Audio** cancels both sounding and scheduled voices. The board has its own playback instance and browser audio context. Production builds exclude the soundboard component and stylesheet.

The default voicings use scientific pitch notation. A plus sign means notes sound together. An arrow means attacks occur in sequence. Extended dominant and major chords omit the natural eleventh where it would obscure the defining tones. The triple tritone uses the requested default cluster at octave 3. The reference bell uses C1 at approximately 32.70 Hz, with gently weighted partials at 2×, 3×, and 4× the fundamental.

## Registry

### Canonical harmonies

| Entry | Voicing | Meaning | Live context |
| --- | --- | --- | --- |
| C major | C5 → E5 → G5 | Connection and recognition | gameplay |
| Cmaj9 | C3 + G3 + E4 + B4 + D5 | Deep maternal affection | gameplay |
| Cmaj13 | C3 + G3 + B3 + E4 + D5 + A5 | Complete maternal contentment | Soundboard |
| C6/9 | C3 + G3 + E4 + A4 + D5 | Warmth, comfort and home | gameplay |
| Cm9 | C3 + G3 + Eb4 + Bb4 + D5 | Empathy | Soundboard |
| Cm11 | C3 + G3 + Eb4 + Bb4 + D5 + F5 | Understanding | Soundboard |
| Cm(maj9) | C3 + G3 + Eb4 + B4 + D5 | Affection mixed with suspicion | gameplay |
| Cmaj7#11 | C3 + G3 + E4 + B4 + F#5 | Cosmic wonder | Soundboard |
| Stacked perfect fourths | C3 + F3 + Bb3 + Eb4 + Ab4 | Cosmic sanctuary and protection | Soundboard |
| Cm9b5 | C3 + Gb3 + Eb4 + Bb4 + D5 | Concern | Soundboard |
| Cm(maj7)b5 | C3 + Gb3 + Eb4 + B4 | Ominous realization | Soundboard |
| Caug | C3 + E4 + G#4 | Disbelief | Soundboard |
| Cmaj7#5 | C3 + E4 + G#4 + B4 | Heightened disbelief | Soundboard |
| Cmaj7b5 | C3 + Gb3 + E4 + B4 | Uneasy affection | Soundboard |
| C7 | C3 + G3 + E4 + Bb4 | Enough, betu | Soundboard |
| C7sus4 | C3 + G3 + F4 + Bb4 | Patience running thin | gameplay |
| C7b9 | C3 + G3 + E4 + Bb4 + Db5 | Do not do that again | Soundboard |
| C7#9 | C3 + G3 + E4 + Bb4 + D#5 | Intensified exasperation | Soundboard |
| C7#11 | C3 + G3 + E4 + Bb4 + F#5 | Suspicion | Soundboard |
| C7#5 | C3 + E4 + G#4 + Bb4 | Frustration | gameplay |
| C7b5 | C3 + Gb3 + E4 + Bb4 | Confrontation | Soundboard |
| C13b9 | C3 + G3 + E4 + Bb4 + Db5 + A5 | Affection with firm correction | Soundboard |
| C minor over D major | D3 + F#3 + A3 + C4 + Eb4 + G4 | Disappointed but understanding | Soundboard |
| C major over D-flat major | Db3 + F3 + Ab3 + C4 + E4 + G4 | Severe disapproval | Soundboard |
| Mystic chord | C3 + F#3 + Bb3 + E4 + A4 + D5 | Cosmic omniscience. Mummy already knows | gameplay |
| Single Cosmic Tritone · sustained | C3 + F#3 | You are in trouble | gameplay |
| Single Cosmic Tritone · marcato | C3 + F#3 | You are in trouble | Soundboard |
| Double Cosmic Tritone | C3 + Db3 + F#3 + G3 | Extreme Cosmic Vengeance | Soundboard |
| Octave-doubled Cosmic Tritone | C3 + F#3 + C4 + F#4 | Extreme Cosmic Vengeance | Soundboard |
| Triple Cosmic Tritone | C3 + Db3 + D3 + F#3 + G3 + Ab3 | Critical Cosmic Vengeance | Soundboard |
| Ascending chromatic Cosmic Tritones | C3 + F#3 → C#3 + G3 → D3 + Ab3 → Eb3 + A3 | Escalating cosmic wrath | gameplay |
| Cosmic Petrushka chord | C3 + E3 + G3 + F#4 + A#4 + C#5 | MUMMY IS NOT ASKING AGAIN. | gameplay |
| Fully diminished seventh | C3 + Eb3 + Gb3 + A3 | The Deep Black threshold | deep-black-prelude |
| Cosmic Void Bell | C1 | One toll before Deep Black | deep-black-prelude |
| Cosmic Void Bell sequence | C3 + Eb3 + Gb3 + A3 → C1 | Diminished threshold, one toll, then silence | deep-black-prelude |
| C major · manifestation | C5 → E5 → G5 | Recognition at reconnection | manifestation |

### Experimental ConeOS signatures

These three system signatures carry forward from v0.2.1. The reconnection manifestation is the canonical C-major signature in a separate context.

| Entry | Voicing | Meaning | Live context |
| --- | --- | --- | --- |
| Incomplete connection | C5 → E5 | A connection chime cut short | gameplay |
| Anomalous connection | C5 → E5 → Gb5 | A renderer anomaly | renderer |
| Minor second | B3 + C4 | Suspicious activity | gameplay |

## Gameplay cues

- Boot, reconnections, existing connection messages, and the Null Zone manifestation retain the C5 → E5 → G5 arpeggio. The established incomplete chime, anomalous chime, and quiet minor second still have their original voices.
- Acknowledged apology and reconciliation messages may use Cmaj9. Repeated apologies use Cm(maj9), relapse uses C7#5, and repeated disconnection uses C7sus4. The first termination anticipation can use the Mystic chord.
- Opening both post-isolation inspection apps can produce a single C6/9 communication with no dialogue. The assessment remains fully readable on mute.
- Existing severe visual warnings can use the quiet single tritone or the ascending sequence if the operator has committed multiple offenses. Fault finding and the first required Terminal disconnection cannot qualify by themselves. The sealed-archive intervention can issue a Petrushka directive in Cosmic Caps Lock. Harmony playback never changes displeasure or advances a phase.
- The marcato single, both double variants, and the triple remain available for preview. Their use in gameplay would require an explicit future narrative context. This preserves complete silence in Cosmic Vengeance.

## Scheduling and audio boundaries

- The phase reducer selects the permitted audio context. Boot and ordinary gameplay admit gameplay cues. Initial Null Zone isolation, False Cosmic Silence, authorization, active sealed intervention, the Death Gate, and Cosmic Vengeance admit none. Renderer failure and Null Zone manifestation each admit only their designated signature.
- After **Stay seated**, the Deep Black prelude schedules a 1.20-second diminished chord and a single 3.05-second bell with natural decay. A 250 ms margin follows the envelope before the existing five-second silent hold. The established Deep Black typography then appears in silence. The prelude has no resolving chord or additional strike.
- Changing audio context cancels in-flight and scheduled nodes. Higher-priority cues can interrupt lower-priority audio in the same context. New Game disposes the old player and starts with fresh deduplication state. Master volume and mute carry over within the open page.
- Most optional harmonies are one-shot. Cmaj9 can occur once for each reconciliation event. Optional low-priority harmonies respect a shared cooldown. Explicit warnings can supersede that cooldown. Every genuine Cosmic Tritone requires the mummyjaan.exe source. Similar diagnostic intervals do not have narrative authority.
- Chord peak gain is divided among simultaneous tones. The bell weights sum to 1. The original arpeggio keeps its timing and envelopes. The master level scales the bus, including scheduled voices. Browsers without Web Audio permission still advance through every visual state.

## Manual listening checklist

1. In the soundboard, compare Cmaj9, Cm(maj9), the quiet and marcato tritones, Petrushka, and the triple. Transpose Petrushka and verify both triads move together. Change octave, articulation, and voicing.
2. Start the ascending tritone preview and stop it halfway. Listen for four simultaneous pairs when played through, without a resolving chord. Check for comfortable balance at a low master level.
3. Preview the Void sequence. Confirm the single low toll is perceptible on speakers or headphones, then confirm the decay gives way to quiet. Compare the gameplay version via Stay seated after the actual Death Gate.
4. Mute the game and repeat a warning and the Deep Black route. Read the same warnings and follow the same choices. Start New Game to verify the previous run’s audio cannot resume.
5. Run a cooperative route through NZ-003. Listen for the initial absence of audio, the original manifestation chime, and the optional C6/9 on returning to ConeOS.
