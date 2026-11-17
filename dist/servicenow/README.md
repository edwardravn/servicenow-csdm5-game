# CSDM 5 Arcade for ServiceNow

A training game on the CSDM 5 white paper: 15 decks, 346 facts, three games (sort, match, order).
The cards and the grading live in script includes. The UI page is a thin client that never holds an answer until the server has graded it.

**Status: tested outside ServiceNow only.** The three script includes pass an automated suite in Node against a mocked `AbstractAjaxProcessor`, and the page was played end to end in Chrome against the same engine code. Nothing here has run on an instance yet, so install it on a PDI or sub-production instance first.

## Files and the records they become

| File | Record | Settings |
|---|---|---|
| `CSDM5ArcadeBank.js` | Script include `CSDM5ArcadeBank` | Glide AJAX enabled: **off**. Card data only. |
| `CSDM5ArcadeEngine.js` | Script include `CSDM5ArcadeEngine` | Glide AJAX enabled: **off**. Deals rounds and grades answers. |
| `CSDM5ArcadeAjax.js` | Script include `CSDM5ArcadeAjax` | Glide AJAX enabled: **on**. The only entry point from the browser. |
| `csdm5_arcade_ui_page_html.xml` | UI page `csdm5_arcade`, **HTML** field | Styles and one empty `div`. No Jelly expressions. |
| `csdm5_arcade_ui_page_client_script.js` | UI page `csdm5_arcade`, **Client script** field | Draws the game and calls the script include through GlideAjax. |

"Glide AJAX enabled" is the newer label of the "Client callable" checkbox.

## Install (global scope)

1. **System Definition > Script Includes > New**, three times. The record name must match the file name without `.js`. Paste the file into **Script**.
2. On `CSDM5ArcadeAjax` only, tick **Glide AJAX enabled**. On save the platform asks for a role and creates an access control of type `client_callable_script_include`, operation `execute`. Pick the role your players hold. A dedicated role such as `csdm5_arcade_user` is cleaner than reusing `itil`.
3. **System UI > UI Pages > New**. Name it `csdm5_arcade`. Paste the two UI page files into **HTML** and **Client script**. Leave **Direct** unticked and **Processing script** empty.
4. Give the page an access control. Recent releases prompt for a role when you save a new UI page. Otherwise create one by hand: type `ui_page`, operation `read`, name `csdm5_arcade`, same role as step 2. Without its own rule the page falls back to the wildcard UI page rule.
5. Open `https://<instance>/csdm5_arcade.do`. To add it to the navigator, create a module with link type **URL (from Arguments)** and argument `csdm5_arcade.do`.

### Scoped application instead

Create the same five records inside your scope, then change three things:

- In the client script, set `CSDM5_ARCADE_PROCESSOR` to the full API name, for example `x_acme_csdm5.CSDM5ArcadeAjax`.
- The page address becomes `x_acme_csdm5_csdm5_arcade.do`, and the `ui_page` access control uses that fully scoped name.
- Set **Accessible from** to *This application scope only* on all three script includes.

The server code is ES5, so it runs with or without the ES2021 mode of scoped applications.

### Quick check in Scripts - Background

```js
var e = new CSDM5ArcadeEngine();
gs.info(e.menu().decks.length);                           // 15
gs.info(JSON.stringify(e.check('cicheck', 0, 'op')));     // {"ok":true,"key":"op",...}
gs.info(e.deal('order', 0).puzzles.length);               // 8
gs.info(JSON.stringify(e.check('nope', 0, 'x')));         // {"error":"unknown_deck"}
```

## How a round works

1. The page calls `menu`, then `deal` for the deck the player picks. `deal` returns card text only.
2. Each answer goes to `check`. A sort card always gets the right bin back, with the explanation and page number. A wrong match or a wrong sequence step gets only "no", so the puzzle stays unsolved.
3. At the end, `solve` returns the answers for whatever was missed, for the review list.

The server keeps no state between calls and writes nothing to the database.

## Security review notes

**Attack surface.** One client-callable script include with four methods: `menu`, `deal`, `check`, `solve`. Every other function name starts with `_`, which `AbstractAjaxProcessor` refuses to run from the client. Bank and Engine are not client callable.

**Input handling.** Each parameter is cut to a maximum length and coerced to its type before use: deck id up to 40 characters, answer up to 300, numbers digits-only and range-bound, id lists digits and commas only with at most 200 entries. Deck ids are found by comparing against the bank, never by using caller text as a property name. There is no `eval`, no `GlideRecord` and no query built from input.

**Data exposure.** The script includes return white paper facts and nothing about the instance, its users or its configuration. A wrongly broad access control would therefore expose only study material. Still restrict both access controls to a role, and do not add the page to Public Pages. `isPublic()` returns false.

**Cross-site scripting.** The page builds everything with `createElement` and text nodes. It never assigns `innerHTML`, never reads a URL parameter, and the HTML field contains no `${}` or `$[]` Jelly expressions, so there is nothing for a crafted link to reflect.

**Cross-site request forgery.** All calls go through `GlideAjax`, which carries the session token.

**External calls.** None. No web fonts, no CDN scripts, no images. The page works under a strict content security policy for external hosts and falls back to system fonts.

**Browser storage.** `localStorage` holds the player's mode, round length and best scores under the key `csdm5arcade.v1`. The game works when storage is blocked.

**Scores are not evidence.** Scoring runs in the browser, and nothing stops a player from asking `solve` for answers before playing. That is fine for practice. Do not use these scores for assessment or compliance. A trustworthy leaderboard needs server-side round state: issue the cards for a round, accept one answer per card, score on the server, and write to a table that players cannot write to directly.

**Load.** One small transaction per answer, so a 20-card round is about 22 calls. Loops are bounded by the limits above.

**Upgrade and scan impact.** All five records are new and no baseline record is changed. Security scan checks commonly flag a UI page that relies on the wildcard access control, which step 4 avoids.

## Changing the cards

Edit `CSDM5ArcadeBank` only. A card's id is its position in its array, so add new cards at the end of a deck and avoid reordering. Shapes:

- Sort: `[text, bin key, page ref, optional explanation, optional tag]`
- Match: `[left text, right text, page ref]`
- Order: `{ title, ref, note, steps: [in the correct order] }`

Two right-hand texts may repeat inside a match deck. The engine keeps them off the same board.

## Two places where the white paper disagrees with itself

- **Tag-based application service table.** Page 39 lists `cmdb_ci_service_tags`. Figure 15 on page 47 lists `cmdb_ci_service_by_tags`. The game uses the Figure 15 name.
- **Business Application to Application Service.** Figure 16 on page 48 labels the relationship `Uses :: Used by`. The paragraph under the figure says the business application "consumes" the application service. The game uses the Figure 16 label and says so on the card.
