# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Developer verification for v0.1.3

Run `node --test src/engine/gamePhaseEngine.test.js` to verify each ending, phase transitions, the Death Gate snapshot, and collection persistence. The selection rules stay outside the player interface.

The first matching rule wins.

| Ending | Rule | In-game route |
| --- | --- | --- |
| E05 — Deep Black | Choose Stay seated. | Cross the Death Gate by any route, then stay seated. |
| E06 — Cosmic Mercy | Choose Come here with at least two apologies and one acknowledged warning. | Terminate once, acknowledge the warning, apologize twice, then terminate four more times. |
| E01 — Unauthorized Termination | The final action is termination and the run has at least three termination attempts. | Terminate four times without apologizing. |
| E02 — Cosmic Insurrection | The final action is disconnection and the run has at least three disconnection attempts. | Disconnect five times from the Network Manager. |
| E03 — Curiosity Keenchhed | The final action opens an archive record, the sealed archive was accessed, and at least three standard classified records were opened. | In Chapter II, open three standard records, terminate three times, then open the sealed archive. |
| E04 — Cosmic Kaan Keenchh | No earlier rule matches. | In Chapter II, terminate twice and disconnect twice, then open two standard classified records. |

Choose Come here for E01–E04 and E06. The final action and the behavior counters include the action that crossed the Death Gate. Ending completion leaves story objectives as captured. Local storage retains only discovered ending IDs.

## v3.8 Deep Black Engine

Open `/typography-preview` while running the Vite development server to inspect
all nine active registers, font sizes, weights, capitalization, multiline text
and extrusion depth. The preview route is development-only.

The renderer uses proportional whole-text extrusion and a self-hosted variable
serif. Existing communication IDs, semantic intent, harmonics, consequence
rules and ending collection remain compatible. E05 uses Absolute Vengeance after
the existing Death Gate and Stay seated choice. A single C1 Void Bell precedes
the neutral-background black extrusion and automatic cosmic thappad. The preview
includes four presets, optional audio and reset. Physical letter collisions are
reserved for v3.9.

Run `npm run lint`, `npm run build` and
`node --test` with the test files found under `src` to validate the release.
