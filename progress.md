Original prompt: Implement IDHAR AA v0.2.4 — Cosmic Audio Interference.

- Added the session-scoped ConeTunes player, procedural library and mixer.
- Routed canonical cues and the one-time greeting through interruption priority.
- Extended the development soundboard. See COSMIC_AUDIO_INTERFERENCE.md for composition and playtesting.

- Validation passed lint, build, 26 engine tests and the whitespace check.
- Chromium passed desktop and mobile ConeTunes flows, automatic greeting restoration,
  live interruption, the Null Zone with music active on entry, both summoning
  paths, the Void Bell, New Game and the soundboard.
- Remaining review: listen to the score and transitions on real output hardware.
  Original recording slots are ready for developer audio.

- Added Repeat Off, All and One, manual Stop and Infinite Tritonefinity.
- The 160 BPM continuation uses a single native audio loop. Offline Chromium
  rendered three sample-identical cycles. The browser flow verified the
  warning resume offset and no music starts during punishment.

- Adapted the supplied Tritonefinity arrangement into the soundtrack registry.
  The finite arrangement ends on its eight-note Petrushka voicing. Infinite
  playback follows the same buildup and loops the full ensemble at 160 BPM.

- Added the Instance 0 danger soundtrack using the existing Tritonefinity score.
  Adaptive playback changes tempo at measure boundaries, reconciles via a
  stepped slowdown and fade, and cancels at the Death Gate.

## v0.2.6 Operator Orientation

- Added isolated training state and a preview-only audio path. The tutorial
  stores completion, skips, contextual hint preferences and hint dismissals
  separately from the ending collection.
- Validated all nine objectives, skip and replay, keyboard and emulated touch
  navigation, clean Chapter I handoff, and all four contextual hints in Chromium.
  Also exercised the existing chapter, harmonic, adaptive audio and ending paths.
- Remaining review: audible balance and testing on a physical touch device.

- Retuned Tritonefinity's rhythm section and added track-local compression,
  makeup gain and a soft limiter. The finite render is 9.5 dB louder by RMS.
- Adaptive gain now ramps over a measure at tempo changes and fades during
  reconciliation. Arrangement, tempo thresholds and silence routing are unchanged.
