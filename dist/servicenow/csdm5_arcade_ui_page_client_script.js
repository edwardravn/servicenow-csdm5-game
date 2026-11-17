/*
 * CSDM 5 Arcade: client script of the csdm5_arcade UI page.
 * Set the processor name below. In a scoped application use the full API name,
 * for example 'x_acme_csdm5.CSDM5ArcadeAjax'.
 */
var CSDM5_ARCADE_PROCESSOR = 'CSDM5ArcadeAjax';

/*
 * CSDM5ArcadeUI
 * Browser side of the CSDM 5 Arcade training game. Draws the menu, the three games and the results.
 *
 * It holds no cards and no answers. It asks a "host" object for them:
 *   host.menu(cb)                           -> list of decks
 *   host.deal(deckId, count, ids, cb)       -> a round, without answers
 *   host.check(deckId, cardId, answer, pos, cb) -> right or wrong
 *   host.solve(deckId, ids, cb)             -> answers for the end-of-round review
 * Each callback is cb(error, data).
 *
 * Security notes
 *   - Everything is drawn with createElement and text nodes. Nothing from the host is ever
 *     parsed as HTML, so a tampered reply cannot inject markup or script.
 *   - No network calls of its own, no eval, no cookies. localStorage keeps only the player's
 *     mode, round length and best scores, and the game works without it.
 *   - Scores are worked out in the browser. Treat them as practice feedback, not as evidence.
 */
var CSDM5ArcadeUI = (function () {
    'use strict';

    var STORE_KEY = 'csdm5arcade.v1';
    var GAMES = [
        { id: 'sort', code: 'S', name: 'Sort', unit: 'cards', desc: 'A card comes up. Send it to the right bin. Number keys work too.' },
        { id: 'match', code: 'M', name: 'Match', unit: 'pairs', desc: 'Pick one tile on each side to make a pair.' },
        { id: 'order', code: 'O', name: 'Order', unit: 'sequences', desc: 'Tap the steps in the right sequence.' }
    ];

    var root, view, live, host, S;
    var timer = null, later = null, bound = false, wantFocus = null;

    /* ------------------------------------------------------------ helpers */

    function el(tag, attrs, kids) {
        var n = document.createElement(tag), k, v, i, c;
        if (attrs) {
            for (k in attrs) {
                if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
                v = attrs[k];
                if (v === null || typeof v === 'undefined' || v === false) continue;
                if (k === 'cls') n.className = v;
                else if (k === 'text') n.appendChild(document.createTextNode(String(v)));
                else if (k === 'click') n.addEventListener('click', v);
                else if (k === 'disabled') n.disabled = true;
                else n.setAttribute(k, String(v));
            }
        }
        if (kids) {
            for (i = 0; i < kids.length; i++) {
                c = kids[i];
                if (c === null || typeof c === 'undefined' || c === false) continue;
                n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
            }
        }
        return n;
    }

    function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
    function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
    function anno(text) { return el('span', { cls: 'c5-anno', text: text }); }
    function say(text) { if (live) live.textContent = text; }
    function clock(secs) { var m = Math.floor(secs / 60), s = secs % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
    function isCode(t) { return /^[a-z0-9_]+$/.test(t) && t.indexOf('_') > 0; }
    function multOf(streak) { return streak >= 10 ? 3 : (streak >= 5 ? 2 : 1); }

    function button(cls, label, onClick, id, off) {
        return el('button', { type: 'button', cls: cls, id: id, disabled: off ? true : false, click: onClick, text: label });
    }

    function stat(label, value) {
        return el('div', { cls: 'c5-stat' }, [anno(label), el('b', { text: value })]);
    }

    /* ------------------------------------------------------------- state */

    function blank() {
        return { screen: 'menu', mode: 'challenge', size: 10, menu: null, best: {}, r: null, err: '', loading: '' };
    }

    /*
     * Preferences are stored as plain lines, not JSON: "v1", mode, round length, then "key=score" lines.
     * Older ServiceNow pages load a library that alters JSON.stringify, so this avoids it altogether.
     */
    function loadPrefs() {
        var raw, lines, i, cut, score, size;
        try {
            raw = window.localStorage.getItem(STORE_KEY);
            if (!raw) return;
            lines = String(raw).split('\n');
            if (lines[0] !== 'v1') return;
            if (lines[1] === 'challenge' || lines[1] === 'practice') S.mode = lines[1];
            size = parseInt(lines[2], 10);
            if (size === 10 || size === 20 || size === 0) S.size = size;
            for (i = 3; i < lines.length && i < 500; i++) {
                cut = lines[i].lastIndexOf('=');
                score = parseInt(lines[i].slice(cut + 1), 10);
                if (cut > 0 && cut <= 60 && !isNaN(score) && score > 0) S.best[lines[i].slice(0, cut)] = score;
            }
        } catch (e) { /* storage is optional */ }
    }

    function savePrefs() {
        var lines = ['v1', S.mode, String(S.size)], k;
        try {
            for (k in S.best) {
                if (Object.prototype.hasOwnProperty.call(S.best, k)) lines.push(k + '=' + S.best[k]);
            }
            window.localStorage.setItem(STORE_KEY, lines.join('\n'));
        } catch (e) { /* storage is optional */ }
    }

    function bestKey(deckId, game, mode, size) {
        return deckId + '|' + mode + '|' + (game === 'order' ? 0 : size);
    }

    function stopAll() {
        if (timer) { clearTimeout(timer); timer = null; }
        if (later) { clearTimeout(later); later = null; }
    }

    function newRound(data, retry) {
        var r = {
            deck: data.deck, game: data.game, title: data.title, mode: S.mode, size: S.size, retry: retry,
            score: 0, streak: 0, bestStreak: 0, lives: 3, right: 0, wrong: 0,
            busy: false, fb: null, enter: true, t0: Date.now(), secs: 0, ended: '', newBest: false,
            misses: [], missIds: [], review: null
        };
        var i;
        if (data.game === 'sort') {
            r.bins = data.bins; r.cards = data.cards; r.i = 0; r.picked = ''; r.tEnd = 0; r.tLen = 0; r.frac = 1;
        } else if (data.game === 'match') {
            r.boards = data.boards; r.b = 0; r.selL = null; r.selR = null; r.doneL = {}; r.doneR = {}; r.flash = null;
            r.leftLabel = data.leftLabel; r.rightLabel = data.rightLabel; r.mono = !!data.mono;
            r.matched = 0; r.total = 0;
            for (i = 0; i < data.boards.length; i++) r.total += data.boards[i].left.length;
        } else {
            r.puzzles = data.puzzles; r.p = 0; r.placed = []; r.flash = '';
        }
        return r;
    }

    function roundSize(data) {
        if (!data) return 0;
        if (data.game === 'sort') return data.cards ? data.cards.length : 0;
        if (data.game === 'match') return data.boards ? data.boards.length : 0;
        return data.puzzles ? data.puzzles.length : 0;
    }

    function award(r, base, bonus) {
        var pts;
        r.streak++;
        r.right++;
        if (r.streak > r.bestStreak) r.bestStreak = r.streak;
        pts = (base + bonus) * multOf(r.streak);
        r.score += pts;
        return pts;
    }

    function miss(r) {
        r.streak = 0;
        r.wrong++;
        if (r.mode === 'challenge') r.lives--;
    }

    function outOfLives(r) { return r.mode === 'challenge' && r.lives <= 0; }

    /* ------------------------------------------------------- round flow */

    function loadMenu() {
        S.err = '';
        host.menu(function (err, data) {
            if (err || !data || !data.decks) S.err = 'menu'; else S.menu = data;
            render();
        });
    }

    function start(deckId, ids) {
        if (S.loading) return;
        stopAll();
        S.err = '';
        S.loading = deckId;
        render();
        host.deal(deckId, S.size, ids || [], function (err, data) {
            S.loading = '';
            if (err || !data || data.error || !roundSize(data)) {
                S.err = 'deal'; S.screen = 'menu'; S.r = null;
                render();
                return;
            }
            S.r = newRound(data, !!(ids && ids.length));
            S.screen = 'play';
            startTimer();
            render();
            try { view.focus(); } catch (e) { /* focus is a nicety */ }
        });
    }

    function quit() {
        stopAll();
        S.r = null; S.screen = 'menu'; S.err = '';
        render();
    }

    function finish() {
        var r = S.r, key, prev, b, i, z;
        if (!r) return;
        stopAll();
        r.ended = outOfLives(r) ? 'lives' : 'done';
        r.secs = Math.round((Date.now() - r.t0) / 1000);
        r.fb = null; r.busy = false;

        /* When lives run out, whatever was left on the table joins the review. */
        if (r.ended === 'lives' && r.game === 'match') {
            b = r.boards[r.b];
            for (i = 0; b && i < b.left.length; i++) {
                if (!r.doneL['i' + b.left[i].id] && r.missIds.indexOf(b.left[i].id) < 0) r.missIds.push(b.left[i].id);
            }
        }
        if (r.ended === 'lives' && r.game === 'order') {
            z = r.puzzles[r.p];
            if (z && r.missIds.indexOf(z.id) < 0) r.missIds.push(z.id);
        }

        if (!r.retry) {
            key = bestKey(r.deck, r.game, r.mode, r.size);
            prev = S.best[key] || 0;
            if (r.score > prev) { S.best[key] = r.score; r.newBest = true; savePrefs(); }
        }

        S.screen = 'done';
        if (r.game !== 'sort' && r.missIds.length) {
            r.review = null;
            render();
            host.solve(r.deck, r.missIds, function (err, res) {
                if (S.r !== r) return;
                r.review = (!err && res && res.items) ? res.items : [];
                render();
            });
        } else {
            r.review = [];
            render();
        }
        say((r.ended === 'lives' ? 'Out of lives. ' : 'Round complete. ') + 'Score ' + r.score + '.');
        try { view.focus(); } catch (e) { /* focus is a nicety */ }
    }

    /* ---- sort ---- */

    function timeFor(r, card) {
        return 6 + 1.2 * r.bins.length + Math.max(0, card.text.length - 30) * 0.05;
    }

    function startTimer() {
        var r = S.r, ms;
        if (timer) { clearTimeout(timer); timer = null; }
        if (!r || r.game !== 'sort' || r.mode !== 'challenge' || r.fb || r.busy) return;
        ms = Math.round(timeFor(r, r.cards[r.i]) * 1000);
        r.tLen = ms;
        r.tEnd = Date.now() + ms;
        r.frac = 1;
        timer = setTimeout(function () { timer = null; pick('', true); }, ms);
    }

    function binLabel(r, key) {
        var i;
        for (i = 0; i < r.bins.length; i++) if (r.bins[i].k === key) return r.bins[i].t;
        return '';
    }

    function pick(key, timedOut) {
        var r = S.r, card, frac = 0;
        if (!r || S.screen !== 'play' || r.game !== 'sort' || r.busy || r.fb) return;
        card = r.cards[r.i];
        if (timer) { clearTimeout(timer); timer = null; }
        if (r.mode === 'challenge' && r.tLen && !timedOut) frac = Math.max(0, Math.min(1, (r.tEnd - Date.now()) / r.tLen));
        r.frac = frac;
        r.busy = true;
        r.picked = key;
        S.err = '';
        render();
        host.check(r.deck, card.id, key, 0, function (err, res) {
            var pts;
            if (S.r !== r) return;
            r.busy = false;
            if (err || !res || res.error) {
                S.err = 'check'; r.picked = '';
                startTimer();
                render();
                return;
            }
            if (res.ok) {
                pts = award(r, 100, Math.round(50 * frac));
                r.fb = { ok: true, key: res.key, picked: key, pts: pts };
                say('Correct. ' + res.label + '.');
                render();
                later = setTimeout(next, 700);
            } else {
                miss(r);
                r.misses.push({ id: card.id, text: card.text, label: res.label, why: res.why, ref: res.ref, picked: timedOut ? '' : binLabel(r, key) });
                r.fb = { ok: false, key: res.key, picked: key, label: res.label, why: res.why, ref: res.ref, timedOut: !!timedOut };
                say((timedOut ? 'Time ran out. ' : 'Not that bin. ') + 'It belongs in ' + res.label + '.');
                render();
            }
        });
    }

    function next() {
        var r = S.r;
        if (later) { clearTimeout(later); later = null; }
        if (!r || S.screen !== 'play' || r.game !== 'sort' || !r.fb) return;
        r.fb = null; r.picked = '';
        r.i++;
        if (outOfLives(r) || r.i >= r.cards.length) { finish(); return; }
        r.enter = true;
        startTimer();
        render();
    }

    /* ---- match ---- */

    function boardDone(r) {
        var b = r.boards[r.b], i;
        for (i = 0; i < b.left.length; i++) if (!r.doneL['i' + b.left[i].id]) return false;
        return true;
    }

    function nextBoard() {
        var r = S.r;
        later = null;
        if (!r || S.screen !== 'play' || r.game !== 'match') return;
        r.b++;
        if (r.b >= r.boards.length) { finish(); return; }
        render();
    }

    function tryPair() {
        var r = S.r, l, t;
        if (r.selL === null || r.selR === null) { render(); return; }
        l = r.selL; t = r.selR;
        r.busy = true; S.err = '';
        render();
        host.check(r.deck, l, t, 0, function (err, res) {
            if (S.r !== r) return;
            r.busy = false; r.selL = null; r.selR = null;
            if (err || !res || res.error) { S.err = 'check'; render(); return; }
            if (res.ok) {
                award(r, 100, 0);
                r.doneL['i' + l] = true; r.doneR['k:' + t] = true; r.matched++;
                say('Pair made.');
                render();
                if (boardDone(r)) later = setTimeout(nextBoard, 700);
            } else {
                miss(r);
                if (r.missIds.indexOf(l) < 0) r.missIds.push(l);
                r.flash = { l: l, t: t };
                say('Not a pair.');
                render();
                later = setTimeout(function () {
                    later = null;
                    if (S.r !== r) return;
                    r.flash = null;
                    if (outOfLives(r)) finish(); else render();
                }, 650);
            }
        });
    }

    function tapLeft(id) {
        return function () {
            var r = S.r;
            if (!r || r.busy || r.flash) return;
            r.selL = (r.selL === id) ? null : id;
            tryPair();
        };
    }

    function tapRight(text) {
        return function () {
            var r = S.r;
            if (!r || r.busy || r.flash) return;
            r.selR = (r.selR === text) ? null : text;
            tryPair();
        };
    }

    /* ---- order ---- */

    function tapStep(text) {
        return function () {
            var r = S.r, z;
            if (!r || r.busy || r.flash || (r.fb && r.fb.done)) return;
            z = r.puzzles[r.p];
            r.busy = true; S.err = '';
            render();
            host.check(r.deck, z.id, text, r.placed.length, function (err, res) {
                if (S.r !== r) return;
                r.busy = false;
                if (err || !res || res.error) { S.err = 'check'; render(); return; }
                if (res.ok) {
                    award(r, 50, 0);
                    r.placed.push(text);
                    if (res.done) { r.fb = { done: true, ref: res.ref, note: res.note }; say('Sequence complete.'); }
                    render();
                } else {
                    miss(r);
                    if (r.missIds.indexOf(z.id) < 0) r.missIds.push(z.id);
                    r.flash = text;
                    say('Not the next step.');
                    render();
                    later = setTimeout(function () {
                        later = null;
                        if (S.r !== r) return;
                        r.flash = '';
                        if (outOfLives(r)) finish(); else render();
                    }, 650);
                }
            });
        };
    }

    function nextPuzzle() {
        var r = S.r;
        if (!r || S.screen !== 'play' || r.game !== 'order' || !r.fb) return;
        r.fb = null; r.placed = [];
        r.p++;
        if (r.p >= r.puzzles.length) { finish(); return; }
        render();
    }

    /* ------------------------------------------------------------- views */

    function alertBox() {
        var msg = S.err === 'menu' ? 'The deck list did not load.'
                : S.err === 'deal' ? 'That deck did not load.'
                : 'That answer could not be checked. Try it again.';
        if (host.help) msg += ' ' + host.help;
        return el('div', { cls: 'c5-alert', role: 'alert' }, [
            el('p', { text: msg }),
            S.err === 'menu' ? button('c5-btn ghost', 'Try again', loadMenu, 'c5-retry-menu') : null
        ]);
    }

    function seg(labelId, options, current, onPick, idPrefix) {
        var kids = [], i;
        for (i = 0; i < options.length; i++) {
            kids.push(el('button', {
                type: 'button', id: idPrefix + options[i][0],
                'aria-pressed': options[i][0] === current ? 'true' : 'false',
                click: (function (v) { return function () { onPick(v); }; })(options[i][0]),
                text: options[i][1]
            }));
        }
        return el('div', { cls: 'c5-seg', role: 'group', 'aria-labelledby': labelId }, kids);
    }

    function setMode(v) { S.mode = v; savePrefs(); render(); }
    function setSize(v) { S.size = v; savePrefs(); render(); }

    function deckTile(d, game, n) {
        var best = S.best[bestKey(d.id, d.game, S.mode, S.size)];
        return el('button', {
            type: 'button', cls: 'c5-deck', id: 'c5-deck-' + d.id, disabled: S.loading ? true : false,
            click: function () { start(d.id); }
        }, [
            el('span', { cls: 'c5-deck-top c5-anno' }, [
                el('span', { cls: 'c5-deck-code', text: game.code + '-' + (n < 10 ? '0' : '') + n }),
                el('span', { text: d.size + ' ' + game.unit + (d.bins ? ' / ' + d.bins + ' bins' : '') })
            ]),
            el('span', { cls: 'c5-deck-title', text: d.title }),
            el('span', { cls: 'c5-deck-blurb', text: d.blurb }),
            el('span', { cls: 'c5-deck-best c5-anno', text: best ? 'Best ' + fmt(best) : 'Not played yet' })
        ]);
    }

    function menuView() {
        var out = [], decks = S.menu ? S.menu.decks : [], facts = 0, i, g, list, n;
        for (i = 0; i < decks.length; i++) facts += decks[i].size;

        out.push(el('header', { cls: 'c5-head' }, [
            el('div', null, [
                el('p', { cls: 'c5-anno', text: 'Source: ' + (S.menu ? S.menu.source : 'CSDM 5 White Paper') }),
                el('h1', { cls: 'c5-title' }, ['CSDM ', el('span', { text: '5' }), ' Arcade']),
                el('p', { cls: 'c5-lede', text: 'Sort, match and sequence the Common Service Data Model until the domains, tables and rules stick. Every answer cites its page in the white paper.' })
            ]),
            el('dl', { cls: 'c5-block' }, [
                el('dt', { text: 'Decks' }), el('dd', { text: decks.length ? String(decks.length) : '-' }),
                el('dt', { text: 'Facts' }), el('dd', { text: facts ? String(facts) : '-' }),
                el('dt', { text: 'Games' }), el('dd', { text: 'Sort / Match / Order' }),
                el('dt', { text: 'Mode' }), el('dd', { text: S.mode })
            ])
        ]));

        out.push(el('section', { cls: 'c5-settings', 'aria-label': 'Game settings' }, [
            el('div', { cls: 'c5-set' }, [
                el('span', { cls: 'c5-anno', id: 'c5-mode-label', text: 'Mode' }),
                seg('c5-mode-label', [['challenge', 'Challenge'], ['practice', 'Practice']], S.mode, setMode, 'c5-mode-'),
                el('p', { cls: 'c5-set-note', text: S.mode === 'challenge' ? 'A clock on every sort card and three lives per round.' : 'No clock and no lives. Take your time.' })
            ]),
            el('div', { cls: 'c5-set' }, [
                el('span', { cls: 'c5-anno', id: 'c5-size-label', text: 'Round length' }),
                seg('c5-size-label', [[10, '10'], [20, '20'], [0, 'All']], S.size, setSize, 'c5-size-'),
                el('p', { cls: 'c5-set-note', text: 'Cards or pairs dealt per round.' })
            ])
        ]));

        if (S.err) out.push(alertBox());
        if (!S.menu && !S.err) out.push(el('p', { cls: 'c5-anno', text: 'Loading decks' }));

        for (g = 0; g < GAMES.length; g++) {
            list = []; n = 0;
            for (i = 0; i < decks.length; i++) {
                if (decks[i].game !== GAMES[g].id) continue;
                n++;
                list.push(deckTile(decks[i], GAMES[g], n));
            }
            if (!list.length) continue;
            out.push(el('section', { cls: 'c5-sec' }, [
                el('div', { cls: 'c5-sec-head' }, [el('h2', { text: GAMES[g].name }), el('p', { text: GAMES[g].desc })]),
                el('div', { cls: 'c5-decks' }, list)
            ]));
        }

        out.push(el('p', { cls: 'c5-foot', text: 'Best scores are kept in this browser only, one per deck, mode and round length.' + (host.note ? ' ' + host.note : '') }));
        return out;
    }

    function hud(r) {
        var label = r.game === 'sort' ? 'Card' : (r.game === 'match' ? 'Pairs' : 'Sequence');
        var prog = r.game === 'sort' ? (Math.min(r.i + 1, r.cards.length) + ' / ' + r.cards.length)
                 : r.game === 'match' ? (r.matched + ' / ' + r.total)
                 : ((r.p + 1) + ' / ' + r.puzzles.length);
        var mult = multOf(r.streak), lives = [], i, kids;
        kids = [
            el('div', { cls: 'c5-hud-title' }, [
                anno((r.mode === 'challenge' ? 'Challenge' : 'Practice') + (r.retry ? ' / retry of misses' : '')),
                el('h1', { text: r.title })
            ]),
            stat(label, prog),
            stat('Score', fmt(r.score)),
            stat('Streak', r.streak + (mult > 1 ? ' ×' + mult : ''))
        ];
        if (r.mode === 'challenge') {
            for (i = 0; i < 3; i++) lives.push(el('span', { cls: 'c5-life' + (i < r.lives ? '' : ' off') }));
            kids.push(el('div', { cls: 'c5-stat' }, [
                anno('Lives'),
                el('span', { cls: 'c5-lives', role: 'img', 'aria-label': Math.max(0, r.lives) + ' of 3 lives left' }, lives)
            ]));
        }
        kids.push(button('c5-quit', 'Quit round', quit, 'c5-quit'));
        return el('div', { cls: 'c5-hud' }, kids);
    }

    function timerBar(r) {
        var fill = el('div', { cls: 'c5-timer-fill' }), left;
        if (!r.fb && !r.busy && r.tLen) {
            left = Math.max(0, r.tEnd - Date.now());
            fill.className += ' run';
            fill.style.animationDuration = r.tLen + 'ms';
            fill.style.animationDelay = (-(r.tLen - left)) + 'ms';
        } else {
            fill.style.transform = 'scaleX(' + (r.frac || 0) + ')';
        }
        return el('div', { cls: 'c5-timer', role: 'img', 'aria-label': 'Time left for this card' }, [fill]);
    }

    function sortStage(r) {
        var card = r.cards[r.i], fb = r.fb, kids = [], bins = [], locked = r.busy || !!fb, i, b, cls, go, last;
        var tcls = 'c5-card-text' + (isCode(card.text) ? ' code' : (card.text.length > 34 ? ' long' : ''));

        if (r.mode === 'challenge') kids.push(timerBar(r));

        kids.push(el('div', { cls: 'c5-card' + (r.enter ? ' enter' : '') }, [
            el('span', { cls: 'c5-card-count c5-anno', text: 'Card ' + (r.i + 1) + ' of ' + r.cards.length }),
            card.tag ? el('span', { cls: 'c5-tag c5-anno', text: card.tag }) : null,
            el('p', { cls: tcls, text: card.text }),
            (fb && fb.ok) ? el('span', { cls: 'c5-card-pts', text: '+' + fb.pts }) : null
        ]));

        if (fb && !fb.ok) {
            last = outOfLives(r) || r.i >= r.cards.length - 1;
            go = button('c5-btn', last ? 'See results' : 'Next card', next, 'c5-next');
            wantFocus = go;
            kids.push(el('div', { cls: 'c5-fb' }, [
                el('p', { cls: 'c5-fb-head', text: fb.timedOut ? 'Time ran out' : 'Not that bin' }),
                el('p', null, ['It belongs in ', el('strong', { text: fb.label }), '.', fb.why ? ' ' + fb.why : '']),
                el('span', { cls: 'c5-ref', text: 'White paper ' + fb.ref }),
                go
            ]));
        }

        for (i = 0; i < r.bins.length; i++) {
            b = r.bins[i];
            cls = 'c5-bin';
            if (fb) cls += (b.k === fb.key) ? ' good' : ((b.k === fb.picked && !fb.ok) ? ' bad' : ' dim');
            else if (r.busy && b.k !== r.picked) cls += ' dim';
            bins.push(el('button', {
                type: 'button', cls: cls, id: 'c5-bin-' + b.k, disabled: locked,
                click: (function (k) { return function () { pick(k, false); }; })(b.k)
            }, [
                el('span', { cls: 'c5-bin-key', 'aria-hidden': 'true', text: String(i + 1) }),
                el('span', { cls: 'c5-bin-label' }, [b.t, b.h ? el('span', { cls: 'c5-bin-hint', text: b.h }) : null])
            ]));
        }
        kids.push(el('div', { cls: 'c5-bins' + (r.bins.length > 4 ? ' many' : ''), role: 'group', 'aria-label': 'Bins' }, bins));

        return el('div', { cls: 'c5-stage' }, kids);
    }

    function matchStage(r) {
        var b = r.boards[r.b], L = [anno(r.leftLabel)], R = [anno(r.rightLabel)], i, id, t, cls, done;
        for (i = 0; i < b.left.length; i++) {
            id = b.left[i].id;
            done = !!r.doneL['i' + id];
            cls = 'c5-tile' + (done ? ' done' : ((r.flash && r.flash.l === id) ? ' flash' : (r.selL === id ? ' sel' : '')));
            L.push(el('button', {
                type: 'button', cls: cls, id: 'c5-left-' + id, disabled: done || r.busy,
                'aria-pressed': r.selL === id ? 'true' : 'false', click: tapLeft(id), text: b.left[i].text
            }));
        }
        for (i = 0; i < b.right.length; i++) {
            t = b.right[i];
            done = !!r.doneR['k:' + t];
            cls = 'c5-tile' + (r.mono ? ' mono' : '') + (done ? ' done' : ((r.flash && r.flash.t === t) ? ' flash' : (r.selR === t ? ' sel' : '')));
            R.push(el('button', {
                type: 'button', cls: cls, id: 'c5-right-' + i, disabled: done || r.busy,
                'aria-pressed': r.selR === t ? 'true' : 'false', click: tapRight(t), text: t
            }));
        }
        return el('div', { cls: 'c5-stage' }, [
            el('p', { cls: 'c5-prompt', text: 'Pick one tile on each side to pair them. Board ' + (r.b + 1) + ' of ' + r.boards.length + '.' }),
            el('div', { cls: 'c5-match' }, [el('div', { cls: 'c5-col' }, L), el('div', { cls: 'c5-col' }, R)])
        ]);
    }

    function orderStage(r) {
        var z = r.puzzles[r.p], done = !!(r.fb && r.fb.done), slots = [], pool, i, t, go;
        for (i = 0; i < z.steps.length; i++) {
            if (i < r.placed.length) {
                slots.push(el('li', { cls: 'c5-slot full' }, [el('span', { cls: 'c5-slot-n', text: String(i + 1) }), r.placed[i]]));
            } else {
                slots.push(el('li', { cls: 'c5-slot' + (i === r.placed.length ? ' next' : '') }, [
                    el('span', { cls: 'c5-slot-n', text: String(i + 1) }),
                    i === r.placed.length ? anno('Next step goes here') : null
                ]));
            }
        }
        if (done) {
            go = button('c5-btn', r.p >= r.puzzles.length - 1 ? 'See results' : 'Next sequence', nextPuzzle, 'c5-next');
            wantFocus = go;
            pool = [anno('Complete'), el('div', { cls: 'c5-fb good' }, [
                el('p', { cls: 'c5-fb-head', text: 'Sequence complete' }),
                r.fb.note ? el('p', { text: r.fb.note }) : null,
                el('span', { cls: 'c5-ref', text: 'White paper ' + r.fb.ref }),
                go
            ])];
        } else {
            pool = [anno('Steps to place')];
            for (i = 0; i < z.steps.length; i++) {
                t = z.steps[i];
                if (r.placed.indexOf(t) >= 0) continue;
                pool.push(el('button', {
                    type: 'button', cls: 'c5-tile' + (r.flash === t ? ' flash' : ''), id: 'c5-step-' + i,
                    disabled: r.busy, click: tapStep(t), text: t
                }));
            }
        }
        return el('div', { cls: 'c5-stage' }, [
            el('p', { cls: 'c5-prompt' }, [el('strong', { text: z.title })]),
            el('div', { cls: 'c5-order' }, [
                el('div', { cls: 'c5-col' }, [anno('Your sequence'), el('ol', { cls: 'c5-slots' }, slots)]),
                el('div', { cls: 'c5-col' }, pool)
            ])
        ]);
    }

    function playView() {
        var r = S.r, out = [hud(r)];
        if (S.err) out.push(alertBox());
        out.push(r.game === 'sort' ? sortStage(r) : (r.game === 'match' ? matchStage(r) : orderStage(r)));
        return out;
    }

    function reviewList(r) {
        var items = [], i, m, steps, j;
        if (r.game === 'sort') {
            for (i = 0; i < r.misses.length; i++) {
                m = r.misses[i];
                items.push(el('li', null, [
                    el('span', { cls: 'c5-review-q', text: m.text }),
                    el('span', { cls: 'c5-review-a', text: 'Belongs in: ' + m.label }),
                    el('span', { cls: 'c5-review-x', text: (m.picked ? 'You chose ' + m.picked + '.' : 'Time ran out.') + (m.why ? ' ' + m.why : '') }),
                    el('span', { cls: 'c5-ref', text: 'White paper ' + m.ref })
                ]));
            }
        } else if (r.review) {
            for (i = 0; i < r.review.length; i++) {
                m = r.review[i];
                if (r.game === 'match') {
                    items.push(el('li', null, [
                        el('span', { cls: 'c5-review-q', text: m.left }),
                        el('span', { cls: 'c5-review-a' + (r.mono ? ' mono' : ''), text: m.right }),
                        el('span', { cls: 'c5-ref', text: 'White paper ' + m.ref })
                    ]));
                } else {
                    steps = [];
                    for (j = 0; j < m.steps.length; j++) steps.push(el('li', { text: m.steps[j] }));
                    items.push(el('li', null, [
                        el('span', { cls: 'c5-review-q', text: m.title }),
                        el('ol', null, steps),
                        m.note ? el('span', { cls: 'c5-review-x', text: m.note }) : null,
                        el('span', { cls: 'c5-ref', text: 'White paper ' + m.ref })
                    ]));
                }
            }
        }
        return items;
    }

    function doneView() {
        var r = S.r, total = r.right + r.wrong, acc = total ? Math.round(100 * r.right / total) : 0;
        var out = [], items = reviewList(r), ids = [], i, again;

        out.push(el('header', { cls: 'c5-done-head' }, [
            anno(r.title + ' / ' + (r.mode === 'challenge' ? 'Challenge' : 'Practice') + (r.retry ? ' / retry of misses' : '')),
            el('h1', { text: r.ended === 'lives' ? 'Out of lives' : 'Round complete' })
        ]));

        out.push(el('div', { cls: 'c5-score-row' }, [
            el('div', null, [
                anno('Score'),
                el('p', { cls: 'c5-score', text: fmt(r.score) }),
                r.newBest ? el('span', { cls: 'c5-score-note c5-anno', text: 'New best for this deck' }) : null
            ]),
            el('div', { cls: 'c5-stats' }, [
                stat('Accuracy', acc + '%'),
                stat('Right', String(r.right)),
                stat('Missed', String(r.wrong)),
                stat('Best streak', String(r.bestStreak)),
                stat('Time', clock(r.secs))
            ])
        ]));

        again = button('c5-btn', 'Play again', function () { start(r.deck); }, 'c5-again', !!S.loading);
        for (i = 0; i < r.misses.length; i++) ids.push(r.misses[i].id);
        out.push(el('div', { cls: 'c5-actions' }, [
            again,
            (r.game === 'sort' && ids.length) ? button('c5-btn ghost', 'Retry the ' + ids.length + ' you missed', function () { start(r.deck, ids); }, 'c5-retry', !!S.loading) : null,
            button('c5-btn ghost', 'All decks', quit, 'c5-menu')
        ]));
        if (S.err) out.push(alertBox());

        if (r.game !== 'sort' && r.review === null) {
            out.push(el('p', { cls: 'c5-anno', text: 'Loading the answers' }));
        } else if (items.length) {
            out.push(el('section', { cls: 'c5-sec' }, [
                el('h2', { cls: 'c5-review-head', text: r.game === 'order' ? 'Sequences to review' : 'Review what you missed' }),
                el('ol', { cls: 'c5-review' }, items)
            ]));
        } else if (r.ended === 'done') {
            out.push(el('p', { cls: 'c5-prompt', text: 'Nothing to review. Every answer landed first time.' }));
        }
        return out;
    }

    function render() {
        var parts, i;
        wantFocus = null;
        clear(view);
        parts = S.screen === 'play' && S.r ? playView() : (S.screen === 'done' && S.r ? doneView() : menuView());
        for (i = 0; i < parts.length; i++) if (parts[i]) view.appendChild(parts[i]);
        if (S.r) S.r.enter = false;
        if (wantFocus) { try { wantFocus.focus(); } catch (e) { /* focus is a nicety */ } }
    }

    /* -------------------------------------------------------------- keys */

    function onKey(e) {
        var r = S.r, tag, n;
        if (S.screen !== 'play' || !r || e.ctrlKey || e.metaKey || e.altKey) return;
        tag = e.target && e.target.tagName ? String(e.target.tagName).toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (r.game !== 'sort') return;
        if (r.fb && !r.fb.ok) {
            /* A focused button handles Enter and Space by itself. */
            if ((e.key === 'Enter' || e.key === ' ') && tag !== 'BUTTON') { e.preventDefault(); next(); }
            return;
        }
        n = parseInt(e.key, 10);
        if (!isNaN(n) && n >= 1 && n <= r.bins.length && !r.busy && !r.fb) {
            e.preventDefault();
            pick(r.bins[n - 1].k, false);
        }
    }

    /* ------------------------------------------------------------- mount */

    function restore(saved) {
        var best = S.best;
        if (saved.screen !== 'menu' && saved.screen !== 'play' && saved.screen !== 'done') return;
        if (saved.screen !== 'menu' && !saved.r) return;
        S = saved;
        S.best = best;
        S.loading = ''; S.err = '';
    }

    function resume() {
        var r = S.r;
        if (S.screen !== 'play' || !r) return;
        r.busy = false;
        if (r.game === 'sort') {
            if (r.fb && r.fb.ok) { next(); return; }
            if (!r.fb) startTimer();
        } else if (r.game === 'match') {
            r.flash = null; r.selL = null; r.selR = null;
            if (boardDone(r)) { nextBoard(); return; }
        } else {
            r.flash = '';
        }
        render();
    }

    function mount(rootEl, hostObj, saved) {
        root = rootEl;
        host = hostObj;
        stopAll();
        S = blank();
        loadPrefs();
        if (saved && saved.screen && saved.menu) restore(saved);

        clear(root);
        view = el('div', { cls: 'c5-view', tabindex: '-1' });
        live = el('div', { cls: 'c5-sr', 'aria-live': 'polite' });
        root.appendChild(el('div', { cls: 'c5-wrap' }, [view, live]));

        if (!bound) { document.addEventListener('keydown', onKey); bound = true; }
        render();
        if (!S.menu) loadMenu(); else resume();
        return { state: function () { return S; } };
    }

    return { mount: mount };
})();

/*
 * CSDM 5 Arcade: boot code for the ServiceNow UI page.
 * Connects the page to the CSDM5ArcadeAjax script include through GlideAjax.
 * GlideAjax sends the session token for you, so the calls are covered by the platform's CSRF check.
 */
(function () {
    function glideHost(processor) {
        function call(fn, params, cb) {
            var ga, k;
            try {
                ga = new GlideAjax(processor);
                ga.addParam('sysparm_name', fn);
                for (k in params) {
                    if (Object.prototype.hasOwnProperty.call(params, k)) ga.addParam('sysparm_' + k, String(params[k]));
                }
                ga.getXMLAnswer(function (answer) {
                    var data = null;
                    try { data = JSON.parse(answer); } catch (e) { data = null; }
                    if (!data || data.error) cb(new Error(data && data.error ? String(data.error) : 'no_answer'));
                    else cb(null, data);
                });
            } catch (e) {
                cb(e);
            }
        }
        return {
            note: 'Cards and answers are served by the ' + processor + ' script include.',
            help: 'If this keeps happening, your session may have expired, or your role is missing from the access control on the ' + processor + ' script include.',
            menu: function (cb) { call('menu', {}, cb); },
            deal: function (deck, count, ids, cb) { call('deal', { deck: deck, count: count, ids: (ids || []).join(',') }, cb); },
            check: function (deck, card, answer, pos, cb) { call('check', { deck: deck, card: card, answer: answer, pos: pos }, cb); },
            solve: function (deck, ids, cb) { call('solve', { deck: deck, ids: (ids || []).join(',') }, cb); }
        };
    }

    var started = false;
    function boot() {
        var root = document.getElementById('csdm5-root');
        if (started || !root) return;
        started = true;
        CSDM5ArcadeUI.mount(root, glideHost(CSDM5_ARCADE_PROCESSOR));
    }

    if (document.getElementById('csdm5-root')) boot();
    else if (typeof addLoadEvent === 'function') addLoadEvent(boot);
    else window.addEventListener('load', boot);
})();
