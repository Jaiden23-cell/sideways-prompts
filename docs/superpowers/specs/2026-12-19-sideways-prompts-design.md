# Sideways: five irregular prompt makers

Date: 19 December 2026

Status: First prototype set, built for review. Not a final product decision.

## What this is

The user wants a prompt generator that does ordinary prompt generation unusually well. You can already ask an AI for a prompt, so a form that outputs "Write a story about X with Y and Z" is not enough. Sideways should produce prompts with a distinct angle, a clear use, and enough pressure to make the result less predictable.

The request for this round was concrete: brainstorm five prototypes, design them with the frontend design guidance, save the work to GitHub, and show the prototypes before choosing what to take forward. This document records the thinking and the calls made while building that first set.

## Why this shape

A prompt is a set of instructions for another AI. Most prompt tools improve the wording of those instructions. Sideways improves the route to them.

Each prototype uses a different route:

- **Collide** creates tension by forcing two incompatible subjects into one plot.
- **Third degree** creates tension by making a character defend a claim that is about to fail.
- **Pressure deck** creates tension by adding rules that remove easy options.
- **Un-beige** creates tension by deleting predictable choices from an existing request.
- **Last line first** creates tension by fixing the ending before the beginning.

The output is still a clean, copyable prompt. The difference is in how the person arrives at it and why the prompt has teeth.

I think the user wants this to feel like a creative instrument, not a utility form. The design takes that seriously: five real workspaces with different interactions and visual languages, not one layout with five color swaps.

## Goals

- Give the user five genuinely different prompt-making methods to compare.
- Make every prototype usable immediately, without an API key.
- Produce prompts that are specific, practical, and unusual.
- Make copying a prompt obvious and reliable.
- Add an optional AI polish step that can be tested when an OpenAI key is available.
- Keep the code simple enough to continue in later chats.

## Non-goals

- Accounts, saved history, databases, teams, payments, or analytics.
- A final brand identity or production landing page.
- A model-agnostic prompt marketplace.
- A finished deployment from this round. Hosting comes after the user reviews the prototypes and provides a hosting token.

## Anti-goals

- Five skins of the same fill-in-the-blank form.
- Prompts that are weird only because the wording is bloated.
- A blank canvas that makes the user do all the creative work.
- Sending an API key from the browser or storing one in the repository.
- Adding features that hide or replace the prompt itself.

## Approaches considered

### 1. One generator with five visual themes

The simplest build would have one form (subject, tone, style, twist) and five visual skins. It would be quick to make, but it would not test the actual idea. The user explicitly does not want a normal prompt generator, and a theme switcher would only hide a normal generator underneath.

Rejected.

### 2. Five separate mini apps, one per folder

Each prototype could be a standalone project on its own page. That would keep each workspace clean and make it easy to delete the ones that lose. It would also multiply setup, navigation, and server code before the user has seen anything. Reviewing five separate links is slower than moving between five tabs.

Rejected for this round. The code is still split so that any workspace can be removed later.

### 3. One shared prompt engine with five distinct workspaces

Chosen. All five prototypes share a small pure prompt engine and an optional AI polish route. The browser switches between five full workspaces with their own layout, typography, palette, and interaction. No framework or build step is required, so the result is fast to open, easy to host, and easy to change.

This also makes the comparison fair: every prototype starts with a ready result, regenerates without a network call, and copies the prompt in the same way. What differs is the method and the feeling of using it.

## The five prototypes

### Collide

**Method:** Put two things in a story that should never share a plot. The generator picks three collision rules, sets an energy level, and writes a prompt in which both worlds must do real plot work.

**Interaction:** Edit World A and World B, choose Slow burn / Short circuit / Full chaos, press Collide. Surprise me fills new worlds. Swap worlds flips the pair. Each Collide press keeps the inputs and changes the rules.

**Output:** A title made from the pair and a prompt with a format, voice, non-negotiables, and a short list of clichés to avoid.

**Visual world:** Late-night navy, oversized Archivo Black type, acid-lime result slab with a large cropped multiplication sign. The collision is the hero, so the two worlds sit on opposite sides of a bright ×.

### Third degree

**Method:** Write a scene in which someone insists on a claim that a fact makes impossible. The generator produces a scene brief that protects the subtext and forces the claim to crack under pressure.

**Interaction:** Answer three questions: who is in the room, what do they insist is true, and what makes that impossible. Choose Cold read, Long interview, or No way out. Press for answers regenerates the beats. Try a new case cycles through six presets.

**Output:** A typed statement with the claim as the headline, the subject underneath, a heat stamp, and a list of required beats.

**Visual world:** Pale blue-grey interview-room tiles, stark black Barlow Condensed type, red recording light, Courier Prime statement, and a rotated red stamp. The red rule down the paper margin is the one decorative line; everything else behaves like a case document.

### Pressure deck

**Method:** Start with a story subject, then add hard rules. The rules are not decoration. They have to exert pressure on the choices characters make, so the prompt tells the AI to keep every rule and change the story around it.

**Interaction:** The subject lives on a paper index card. A hand of eighteen constraint cards is dealt six at a time. Cards move between the table and the brief. A pressure meter responds to the sum of the rules. Deal six new cards keeps the selected rules and refreshes the table. Clear the brief shows an empty state until a rule is chosen.

**Output:** A warm paper brief with the subject, a pressure total, a short readout, and a numbered-by-bullet list of load-bearing rules.

**Visual world:** Cobalt risograph grain, warm cards with hard offset shadows, each kind of rule tagged with its own color. Bricolage Grotesque gives the workspace a contemporary print feel; Space Mono makes the brief look set in type.

### Un-beige

**Method:** Start with a prompt that sounds like a default answer. Keep the original request, then add edits that remove predictable choices: no easy words, a wrong first image, one awkward fact, no neat ending. The output is a prompt that asks another AI to rewrite the request under those rules.

**Interaction:** Edit the "Before" sheet, switch cuts on or off, press Remove the beige, or borrow a bland sample. The Before and After sheets sit side by side like work on a desk. If every cut is off, the After sheet becomes an empty state and the main button is disabled.

**Output:** A prompt that opens with the original request in quotes, then lists the selected rules and clear instructions about how to satisfy them.

**Visual world:** Black zine desk, Syne at poster scale, hot magenta highlighter on the word "beige," lime sticker, tape, and two slightly rotated paper sheets. The pink tape and lime sticker are the only decorative objects; the comparison does the rest.

### Last line first

**Method:** Choose the ending, the person who has to earn it, and what it costs them. The generator writes a prompt that fixes the closing beat and then gives the AI three jobs: plant a harmless detail, force a choice, and stop on the final beat.

**Interaction:** Choose one of six last beats. The dark "Final frame" screen updates immediately. Choose a cost, edit the character, press Build it backwards. The controls update the prompt and storyboard as selections change.

**Output:** A reverse storyboard with three frames, followed by a shooting script that begins with the exact closing line.

**Visual world:** Cool paper white, deep bay-green, warm orange, Instrument Serif display type, and IBM Plex Mono for the script. The hero is the final frame itself, presented like a still from a film. The storyboard arrows point left, because the story is built backwards and written forwards.

## Shared behavior

- **No key required.** Every prototype has seed data and a local generator. The first result is ready on entry.
- **Prompt text is the product.** Results are copyable as plain text. Buttons never replace the prompt with a summary.
- **Variation without randomness in facts.** Regenerating changes rule selection, beats, or phrasing where it helps, but it keeps the user's subject, claim, ending, and selected rules.
- **Copy feedback.** The Copy prompt button copies the generated prompt. When an AI polish exists, it gets its own copy button.
- **AI polish is optional.** It sends the current prompt to `/api/refine`. The server calls OpenAI's Responses API with the key from the server environment and returns plain prompt text. Without a server key, the UI explains that AI polish is off.
- **No history or hidden state.** Everything lives in the tab. A reload resets the prototypes.

## Visual direction

The portfolio-level rule was simple: one shared sense of dry humor and editorial confidence, but no shared card template. Each workspace had to be recognizable from a screenshot.

| Workspace | Palette | Type | Structural idea |
| --- | --- | --- | --- |
| Home | Periwinkle, ink, orange arrow | DM Sans | Poster headline and five full-width color doors |
| Collide | Navy, acid lime, pale ink | Archivo Black + DM Sans | Two inputs around a bright ×; single lime output slab |
| Third degree | Tile grey, paper white, signal red | Barlow Condensed + Courier Prime | Form on the left, stamped statement on the right |
| Pressure deck | Cobalt, paper cream, yellow, category colors | Bricolage Grotesque + Space Mono | Index-card subject, hand of cards, pressure meter, paper brief |
| Un-beige | Near-black, hot pink, lime, paper white | Syne + DM Mono | Taped Before/After sheets on a zine desk |
| Last line first | Cool paper, bay green, orange, mono ink | Instrument Serif + IBM Plex Mono | Final-frame screen above controls and a reverse storyboard |

Deliberate choices to avoid a templated look:

- No warm cream hero. Paper appears only where paper is part of the workspace's physical metaphor.
- No shared rounded-card grid. Corners differ by world: pill controls in Collide, square paper in Third degree, cut-corner cards in Pressure deck, rotated sheets in Un-beige, hard rectangles in Last line first.
- Headlines are set in the display face itself rather than labeled with small all-caps eyebrows.
- Motion is limited to the home load sequence, hover responses, the recording dot, and the AI waiting indicator. Reduced-motion preferences disable all of it.
- Inputs and buttons are native elements, every action has a visible focus ring, control groups use `aria-pressed`, and empty states explain what to do next.

## Technical shape

- **Frontend:** One `index.html`, four ordered stylesheets (`base`, `workspaces`, `deck-zine`, `finale`), and two ES modules. No framework, bundler, or runtime dependencies. State is held in memory per workspace. Re-rendering a workspace restores focus to the control that caused the change.
- **Prompt engine:** `src/generators.js` contains pure functions and data pools. It has no DOM access and is covered by Node's built-in test runner.
- **Local server:** `server.mjs` serves static files and handles `POST /api/refine` with the same server-side logic used in production. It reads a local `.env` if present.
- **Production function:** `api/refine.js` is the Vercel serverless endpoint. The OpenAI call lives in `lib/refine.js` so both servers share it.
- **Secrets:** `OPENAI_API_KEY` is only read on the server. `.env` is ignored. `.env.example` contains no key.
- **Prompt formatting:** A small renderer converts paragraphs, bullet lists, and numbered lists to safe HTML. All model and user text is escaped before display.

## Things to check when the model is tested live

The local build and the no-key AI error path were tested. A live OpenAI response was not tested because no key was available in this round. When a key is added, check:

- A 401 from OpenAI shows the key message and does not expose the key.
- A successful response appears in an inset AI polish box and has its own copy button.
- The original prompt remains visible and copyable after polishing.
- A missing key still leaves all five local prompt makers fully usable.

## Decisions made without asking

- **Five prototypes, one repo:** The user asked for five prototypes first, so this set is built as a review artifact rather than a final product.
- **Names:** Collide, Third degree, Pressure deck, Un-beige, and Last line first were chosen because they describe the method, not the visual theme.
- **Chat is the subject:** The examples lean toward short stories and scenes because that makes prompts easy to judge. The same methods can later be retuned for images, marketing, or other formats.
- **Optional AI polish is included now:** It is one shared endpoint, not five custom model prompts. The local generator does the main work.
- **Deployment is left for the next step:** The repo is ready for Vercel, but no hosting token was available.

## Questions for the next review

1. Which one or two workspaces should become the real product?
2. Should the final tool make prompts for writing, images, or several formats?
3. Should AI polish stay optional, become the main generation path, or be removed?
4. Once a Vercel token is available, should this be deployed as one five-tab preview or as separate pages for the chosen prototypes?
