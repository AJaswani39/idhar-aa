# Keenchhit Intelligence

ConeOS starts in offline mode. The settings panel explains the opt-in and loads the official Puter browser SDK after consent. **Connect Puter account** is a separate, user-initiated action. **Test connection** fetches the model catalogue and uses no inference request. The catalogue sets an economical default from discovered text models. The app makes a best-effort selection from advertised capabilities and pricing, and users can select another model. Account profiles and credentials never enter fictional context.

Puter usage is covered by the signed-in user's available allowance. Additional usage may require payment. The session limit is an application request counter, independent of Puter's billing. Disabling AI or signing out invalidates pending replies. The application aborts the local SDK request and discards late replies. A dispatch already received by Puter may still count toward usage. Puter may ask for renewed authorization or account verification after an explicit provider request if the saved session expires.

## Architecture

- `src/ai/puterProvider.js` owns SDK loading, auth, model discovery, and structured chat. `aiSettings.js` owns session-only configuration and consent.
- `npcResponseEngine.js` builds one multi-character request from scoped Lorefinity packets. It keeps fictional discussion and parent comments in the quoted user message and masks common contact, link and credential patterns. Enter fictional content only.
- `responseValidator.js` checks reply shape, authorized speakers, parent IDs, tone, text length, markup and known embargoed lore. Free-text validation cannot establish factual accuracy or detect every paraphrased spoiler. Replies have no gameplay authority.
- `aiRequestManager.js` caps requests, deduplicates matching work, maintains at most one provider call in flight per manager, applies deadlines, and discards stale results. The offline provider uses authored character lines and eligible facts.
- `/npc-lab` is development-only. It uses simulated chapters and milestones and can preview Instance 0. Generated dialogue never reaches the actual game or Keenchhit. A future posting integration should use a run-owned manager, project trusted milestones from the live run, and keep engine actions separate from model output.

## Manual playtest

1. Start ConeOS offline and play normally. Open Keenchhit Intelligence and verify that opening settings alone leaves AI uninitialized.
2. Enable AI, click Connect, and cancel the Puter popup. Verify that offline replies still work.
3. To test live integration, connect an account, load the catalogue, and select a model. In `/npc-lab`, submit an explicitly fictional scenario. This step uses your Puter allowance.
4. Review the eligible context and compare the AI and offline replies. Set the session limit low, then verify the next distinct request falls back when the limit is reached.
5. Disable AI during a request, change the chapter or post during another test, and verify that stale replies never appear.

Automated coverage uses mocks and offline templates.

Official references [browser installation](https://docs.puter.com/getting-started/), [authentication](https://docs.puter.com/Auth/), [model discovery](https://docs.puter.com/AI/listModels/), [chat](https://docs.puter.com/AI/chat/), [structured data](https://docs.puter.com/recipes/get-structured-data-from-ai/) and [User-Pays](https://docs.puter.com/user-pays-model/).
