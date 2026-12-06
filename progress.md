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
