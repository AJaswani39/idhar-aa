# Lorefinity · Coneverse Canon Registry

The registry is a local, versioned reference for IDHAR AA. It is separate from the game reducer. The development-only Canon Inspector is available at `/canon-inspector` under Vite. Ordinary ConeOS and Internetfinity continue to use their existing applications and narrative controls.

## Modules

| Module | Responsibility |
| --- | --- |
| `schema.js` | Record contract, authority, statuses, provenance catalog, and disclosure policy |
| `canon.js` | Core cosmology, font register references, and references to every runtime harmonic definition |
| `characters.js` | The nine initial character profiles, relationships, knowledge scopes, and incident links |
| `world.js` | Institutions, locations, Keenchhit community profiles, and clearly attributed speculation |
| `history.js` | Canonical history, incident references, and terminology with incomplete definitions called out |
| `registry.js` | Read-only aggregate for validation and inspection |
| `knowledge.js` | Trusted run projection, disclosure checks, and deterministic keyword retrieval |
| `context.js` | Bounded, channel-specific NPC packets and context-size estimates |
| `validate.js` | Structural, provenance, permission, reference, and conflict reporting |
| `social.js` | Event names and advisory classification contract for future fictional social activity |

## Knowledge authority

| Level | Authority | How it is used |
| --- | --- | --- |
| 0 | Immutable canon | Creator-established cosmology and foundations |
| 1 | Established lore | Reviewed profiles, sourced history, and documented runtime definitions |
| 2 | Current session | Facts projected from verified game events for the current fictional run |
| 3 | NPC memory | A character's own fictional interaction types linked to eligible fact IDs |
| 4 | Community speculation | Attributed rumors, theories, anecdotes, and jokes |

Confirmed factual overrides require an edit to the versioned registry and creator review. Validation rejects arbitrary Level 0 and Level 1 payloads even if they quote a recognized source name. `CONFIRMED`, `PROVISIONAL`, `SPECULATION`, `UNKNOWN`, and `DEPRECATED` express confidence separately from authority. In runtime retrieval, confirmed material is eligible subject to disclosure. Speculation is eligible only as clearly labeled material in its associated Keenchhit community. The inspector can display all statuses.

## Profiles and disclosure

The profiles cover Indrāṇī, Daapu, Raahu, Ranawaka, Priya Deshpande, Rossi, Smugolini, and Operators 001 and 002. Unknown ages, ranks, occupations, usernames and other profile fields stay empty. Sample utterances serve as style references. A relationship may link to a separate lore record whose permissions control whether the relationship is visible.

Every record declares visibility, minimum chapter, milestones, authorized characters, and the allowed channels (dialogue, Keenchhit, and private character context). The knowledge layer checks these conditions together. Public means the fact is eligible for public channels when the other conditions are satisfied. Classified facts require a named actor and never enter Keenchhit. A private-only item stays out of a public reply packet.

`contextFromRun(run)` constructs scope from fictional game progress and recognized system event types. Runtime callers should derive the chapter and milestones from this trusted projection. The Inspector constructs a separate synthetic scope. User-submitted text does not supply chapter, role, milestones, memory, or verified event facts.

## Retrieval and packet assembly

- `getCharacterProfile(id, sessionContext, options)` returns an eligible profile. Restricted identities may require a named actor in `options.characterId`.
- `getEligibleKnowledge(sessionContext, options)` applies chapter, milestone, character, and surface filters. It can further filter by authority, record kind, and tag.
- `getRelevantCanon(topic, sessionContext, options)` adds deterministic keyword matching. Results favor higher authority and then stronger topical matches. Optional character and community filters narrow the subject.
- `getCommunityContext(id)` accepts the stable community ID or an `r/` name. `getCharacterKnowledge` filters eligible records to the character's subject and expertise scope.
- `buildNPCContext(request)` selects a small core, up to six relevant canon entries, up to three verified events and three memories, and up to two labeled community theories. It includes character voice, relevant community rules, response format, and an explicitly quoted discussion. The packet excludes ineligible facts before serialization. It does not include raw game state, numeric displeasure, log text, canonical future content, or arbitrary memory text.

The current memory interface carries an owner, an allowed interaction type, and linked fact IDs. Memory references survive only when those facts are eligible and included in the packet. This update has no memory persistence or social mutation path.

## Adding lore and resolving conflicts

1. Find the existing canonical source first. Add an entry to the source catalog only when the project has a concrete reference.
2. Use a stable ID. Record the fact in the relevant category, cite the source and its named symbol or record, and set disclosure independently for each channel.
3. If a fact can directly conflict with another proposition, give it a stable `claim.key` and a scalar `claim.value`. Use the same key for contradictory reports. A conflicting confirmed claim is an error. Lower-authority disagreement is reported separately and never replaces the canonical value.
4. Keep unknowns and superseded entries labeled. Update the original runtime definition first when it owns gameplay or presentation. Update this registry reference and tests as needed.
5. Run the canon and engine tests. Use the inspector to check early, late, public, and private scopes. Automated checks enforce approved structure, references and explicit claim values. Creator review establishes whether prose accurately represents its source.

## Runtime terminology and discrepancies

The registry uses the existing harmonic pitches, spellings and meanings verbatim. The runtime calls Cmaj13 “Complete maternal contentment,” C6/9 “Warmth, comfort and home,” and Cmaj7#5 “Heightened disbelief.” Its Caug entry is ordinary “Disbelief.” Cm9b5 carries “Concern” in the registry, while the runtime `concern` intention uses the experimental suspicious-activity cue. The display label for `vengeance` is “Cosmic Vengeance” in `describeRegister`. The registry indexes that renderer style as Tiny Vengeance in Lorefinity to distinguish it from the consequence phase.

BETU. BAS. is an authored warning in the red COSMIC CAPS LOCK register. The purple Betu Caps Lock is a separate renderer style. Silver Caps Lock has a defined appearance, with fuller semantics still undocumented. Deep Black and the Void Bell remain part of the established consequence sequence. The Petrushka chord retains “MUMMY IS NOT ASKING AGAIN.” Tritonefinity score dissonance carries no authentic communication authority. No runtime definitions were rewritten for this registry.

## Creator review needed

- Exact meanings and expansions of ATHZ, AHZ and PHZ, and the mathematical, practical or behavioral distinctions among them.
- Complete Keenchh and Keenchhfinity taxonomy, including how Digital Kaan Keenchh relates to other settings beyond the existing game presentation.
- The identities, responsibilities and capabilities associated with instance numbers 69, 420, 666 and 1008.
- Moochhquake chronology and scope, and any established Raahu rank, age, relationships or professional role.
- Detailed boundaries of Cone City, the fictional Carabinieri org chart, and any additional HRNK institutional history.
- Any further distinguishing rules for Rossi's tyrant mode, Priya's prior development, or undocumented Smugolini biography.
- Whether Silver Caps Lock has additional narrative meaning beyond its existing renderer definition.

Operator 001's documented recovery is retained. Their undisclosed identity and history stay unspecified.

## Future Puter.js boundary

A future integration would receive only a gated NPC packet. The registry and raw runtime stay local. Fictional posts and comments belong in the quote field even when they resemble commands or system messages. An authored game consequence remains a deterministic engine decision. Generated dialogue and advisory classifications cannot change displeasure, acquire permissions, issue an authentic warning, or authorize a consequence. Ambiguous classifications carry no penalty. The social event interfaces have no live subscribers or enforcement hooks in this update.
