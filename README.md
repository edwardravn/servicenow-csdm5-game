# ServiceNow CSDM 5 game

**CSDM 5 Arcade** is a training game for the ServiceNow Common Service Data Model 5. It drills the domains, tables, relationships, life cycle stages and rules of the CSDM 5 white paper with three mechanics: sorting cards into bins, matching pairs, and putting steps in order.

![The CSDM 5 Arcade menu](docs/menu.png)

- 15 decks and 346 facts, each with its page number in the white paper
- Challenge mode (a clock on sort cards and three lives) and Practice mode
- Runs as one HTML file, or inside ServiceNow as a UI page backed by script includes
- No dependencies. Node is needed only to rebuild and test.

## Play it

Open `dist/index.html` in a browser. The cards and the grading run in the page, so no server is needed. This standalone page loads three web fonts from Google Fonts and falls back to system fonts without them.

## Install it in ServiceNow

The five files in `dist/servicenow/` become three script includes and one UI page. Full steps, scoped-application differences and a security review section are in [`dist/servicenow/README.md`](dist/servicenow/README.md).

| File | Record |
|---|---|
| `CSDM5ArcadeBank.js` | Script include `CSDM5ArcadeBank`: the card data |
| `CSDM5ArcadeEngine.js` | Script include `CSDM5ArcadeEngine`: deals rounds and grades answers |
| `CSDM5ArcadeAjax.js` | Script include `CSDM5ArcadeAjax`: the only entry point from the browser (Glide AJAX enabled) |
| `csdm5_arcade_ui_page_html.xml` | UI page `csdm5_arcade`, HTML field |
| `csdm5_arcade_ui_page_client_script.js` | UI page `csdm5_arcade`, Client script field |

**Status: not yet run on a ServiceNow instance.** The script includes pass an automated suite in Node against a mocked `AbstractAjaxProcessor`, and the page was played end to end in Chrome against the same engine. Install on a personal developer instance or a sub-production instance first.

## The decks

| Game | Decks |
|---|---|
| Sort | Domain sort, CI check, Three service types, Crawl walk run fly, Relationship types, Release radar, Asset life cycle, Product model family, System model layers, True or false |
| Match | Table names, Old name new name, Strategy vocabulary, Service instance types |
| Order | Sequences: life cycle, adoption stages, migration steps, location hierarchy and more |

## How it is built

One engine, two hosts.

| Source | Role |
|---|---|
| `src/bank.js` | Card data only. A card's id is its position in its array. |
| `src/engine.js` | Stateless `menu`, `deal`, `check`, `solve`. ES5, so the same file runs in a browser and as a script include. `deal` never returns an answer. |
| `src/ajax.js` | GlideAjax wrapper. Four callable methods, every parameter length-capped and type-checked. |
| `src/ui.js` | Draws the menu, the games and the results with `createElement` and text nodes. Talks to a host object with the same four methods. |
| `src/boot-local.js` | Standalone host: calls the engine in the page. |
| `src/boot-servicenow.js` | ServiceNow host: calls `CSDM5ArcadeAjax` through GlideAjax. |
| `src/styles.css` | All rules scoped under `.c5`. |
| `build.js` | Assembles `dist/index.html` and the files in `dist/servicenow/`. |

In ServiceNow the browser never holds an answer before the server has graded it. A sort card gets its right bin back after each answer. A wrong match or a wrong step gets only "no".

## Build and test

```
node build.js                  # rebuild dist/
node test/engine.test.js       # card bank integrity, engine, GlideAjax wrapper, ES5 check
```

`npm run build` and `npm test` do the same.

Browser play-through, which clicks through every game and prints PASS or FAIL lines into `<pre id="test-out">`:

```
node test/make-harness.js
chrome --headless=new --virtual-time-budget=200000 --dump-dom file:///<path>/test/harness.html
```

`test/source-check.js` compares every card's page reference with the text of the white paper. It needs your own copy of the paper; the header of that file says how to prepare it.

## Security notes

- One client-callable script include with four methods. Helper functions start with `_`, which `AbstractAjaxProcessor` refuses to run from the client.
- No `GlideRecord`, no `eval`, no database writes, and nothing about the instance or its users in any reply.
- The page never assigns `innerHTML`, reads no URL parameters and, in the ServiceNow build, makes no external requests.
- Restrict both the script include and the UI page by role. Do not add the page to Public Pages.
- Scores are worked out in the browser. They are practice feedback, not assessment evidence.

Details are in [`dist/servicenow/README.md`](dist/servicenow/README.md).

## Adding cards

Edit `src/bank.js`, then run `node build.js` and `node test/engine.test.js`. Add new cards at the end of a deck, because ids are array positions.

- Sort: `[text, bin key, page ref, optional explanation, optional tag]`
- Match: `[left text, right text, page ref]`
- Order: `{ title, ref, note, steps: [in the correct order] }`

## Source and disclaimer

The facts come from the *CSDM 5 White Paper* published by ServiceNow in 2025 and are cited by page. The white paper is not included in this repository.

This is an unofficial study aid. It is not affiliated with or endorsed by ServiceNow. ServiceNow and related names are trademarks of ServiceNow, Inc.
