# Sideways

Five unusual prompt makers that take the long way round. Each one builds a usable prompt through a different method: a forced collision, three pointed questions, a deck of hard rules, a de-beiging pass, or a story built backwards from its last line.

This repository holds the first prototype set for review. The core prompt makers work without an account, a database, or an API key. AI polish is optional and runs on the server.

## The five prototypes

| Workspace | Method | Visual world |
| --- | --- | --- |
| **Collide** | Pairs two unrelated worlds and turns their collision into story rules. | Midnight navy with an acid-lime output slab. |
| **Third degree** | Turns a subject, a claim, and a contradiction into a pressurized scene brief. | Fluorescent interview room with a typed statement and a red stamp. |
| **Pressure deck** | Deals constraint cards. Chosen rules become load-bearing walls in the prompt. | Cobalt risograph background with warm paper cards. |
| **Un-beige** | Takes a safe prompt and adds hard edits that remove predictable choices. | Black zine desk with taped sheets, hot pink, and a lime sticker. |
| **Last line first** | Starts from an ending, a character, and a cost, then works backwards. | Editorial film script with a dark final frame and a reverse storyboard. |

## Run it locally

You need Node.js 20 or newer. There are no dependencies to install.

```bash
npm run dev
```

Open `http://localhost:3000`. The included server in `server.mjs` serves the static site and the `/api/refine` route.

```bash
npm run check
```

This checks the syntax of the browser and server files and runs the prompt-engine tests in `tests/generators.test.mjs`.

## AI polish

Each generated prompt has an **AI polish** button. It sends the current prompt to the server, which asks OpenAI for a sharper version. The browser never sees the API key.

To turn it on locally:

1. Copy `.env.example` to `.env`.
2. Set `OPENAI_API_KEY` to your OpenAI API key.
3. Optionally set `OPENAI_MODEL`. The default is `gpt-4.1-mini`.
4. Restart the server and reload the page.

Without a key, the core prompt makers still work and AI polish shows a clear "off" message. The AI polish path has error handling for a missing key, bad key, rate limit, timeout, and a static host without the API route.

For a hosted deployment, set `OPENAI_API_KEY` in the host's server-side environment variables. Do not put a key in a frontend file or commit it to the repository.

## Icons

All interface icons come from **Lucide** (`lucide-static@1.95.0`), an open-source icon library. Lucide is ISC licensed, and several icons also carry the Feather MIT notice. The icons are stored as inline SVG path data in `src/icons.js`; the favicon is the Lucide `undo-2` icon, recolored and placed on a navy tile. Icon names, source URLs, changes, and the full license notices are in [`docs/icon-notes.md`](docs/icon-notes.md).

## Hosting

The project is set up for Vercel's static hosting plus one serverless function:

- `index.html`, `assets/`, and `src/` are static files.
- `api/refine.js` becomes `POST /api/refine`.
- `OPENAI_API_KEY` is a server-side environment variable in the Vercel project.

No build command is needed. This repository is not deployed from this commit. When a Vercel token is available, save it as a project secret rather than pasting it in chat.

## Project map

```text
index.html                 page shell and font loading
assets/base.css            reset, shared controls, home, and AI polish styles
assets/workspaces.css      mode shell, Collide, and Third degree
assets/deck-zine.css       Pressure deck and Un-beige
assets/finale.css          Last line first, responsive rules, reduced motion
assets/icons.css           icon sizing and local overrides
assets/favicon.svg         Lucide undo-2 mark on a navy tile
src/generators.js          pure prompt engine and data pools
src/icons.js               Lucide icon data and icon helper
src/app.js                 views, state, interactions, copy, AI polish UI
server.mjs                 local static server and local API route
api/refine.js              Vercel serverless endpoint
lib/refine.js              server-side OpenAI call and error mapping
tests/generators.test.mjs  prompt-engine and response-parsing tests
docs/superpowers/specs/    design record for this prototype set
docs/icon-notes.md         icon sources, changes, and license notices
```

The visual direction for each workspace is described in the design record. Local review screenshots are kept out of Git.
