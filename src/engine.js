/*
 * CSDM5ArcadeEngine
 * Deals cards and grades answers for the CSDM 5 Arcade training game.
 *
 * Server-side only. Do NOT tick "Glide AJAX enabled" / "Client callable" on this script include.
 * The browser reaches it only through CSDM5ArcadeAjax, which validates every parameter first.
 *
 * Design notes
 *   - Stateless: nothing is stored between calls and nothing is written to the database.
 *   - deal() never returns an answer. check() and solve() are the only methods that do.
 *   - No GlideRecord, no eval, no dynamic property access driven by caller input:
 *     decks are found by looping over the bank, cards by a validated integer index.
 *   - Written in ES5 so it runs in global or scoped applications on any release.
 */
var CSDM5ArcadeEngine = Class.create();
CSDM5ArcadeEngine.prototype = {

    initialize: function (bank, rng) {
        this.bank = bank || CSDM5ArcadeBank;
        this.rng = rng || Math.random;
    },

    /* List the decks. Titles and sizes only. */
    menu: function () {
        var decks = [], i, d;
        for (i = 0; i < this.bank.decks.length; i++) {
            d = this.bank.decks[i];
            decks.push({
                id: d.id,
                game: d.game,
                title: d.title,
                blurb: d.blurb,
                size: this._size(d),
                bins: d.game === 'sort' ? d.bins.length : 0
            });
        }
        return { source: this.bank.source, decks: decks };
    },

    /*
     * Deal a round.
     *   count: how many cards (0 = the whole deck)
     *   ids  : optional array of card ids to deal instead (sort decks only; used by "retry misses")
     */
    deal: function (deckId, count, ids) {
        var d = this._deck(deckId);
        if (!d) return { error: 'unknown_deck' };
        count = this._whole(count, 0);
        if (count < 0) count = 0;
        if (d.game === 'sort') return this._dealSort(d, count, ids);
        if (d.game === 'match') return this._dealMatch(d, count);
        return this._dealOrder(d, count);
    },

    /*
     * Grade one answer.
     *   sort : answer = bin key              -> always reveals the right bin
     *   match: answer = text of right tile   -> reveals nothing when wrong
     *   order: answer = step text, pos = slot being filled (0-based) -> reveals nothing when wrong
     */
    check: function (deckId, cardId, answer, pos) {
        var d = this._deck(deckId), id = this._whole(cardId, -1), it, n, done;
        if (!d) return { error: 'unknown_deck' };
        answer = (answer === null || typeof answer === 'undefined') ? '' : String(answer);

        if (d.game === 'sort') {
            if (id < 0 || id >= d.items.length) return { error: 'unknown_card' };
            it = d.items[id];
            return { ok: it[1] === answer, key: it[1], label: this._binLabel(d, it[1]), why: it[3] || '', ref: it[2] };
        }

        if (d.game === 'match') {
            if (id < 0 || id >= d.pairs.length) return { error: 'unknown_card' };
            it = d.pairs[id];
            return it[1] === answer ? { ok: true, ref: it[2] } : { ok: false };
        }

        if (id < 0 || id >= d.puzzles.length) return { error: 'unknown_card' };
        it = d.puzzles[id];
        n = this._whole(pos, -1);
        if (n < 0 || n >= it.steps.length) return { error: 'bad_position' };
        if (it.steps[n] !== answer) return { ok: false, done: false };
        done = n === it.steps.length - 1;
        return done ? { ok: true, done: true, ref: it.ref, note: it.note || '' } : { ok: true, done: false };
    },

    /* Reveal the answers for the given card ids. Used for the end-of-round review. */
    solve: function (deckId, ids) {
        var d = this._deck(deckId), out = [], picks, i, id, it;
        if (!d) return { error: 'unknown_deck' };
        picks = this._pickIds(ids, this._size(d));
        for (i = 0; i < picks.length; i++) {
            id = picks[i];
            if (d.game === 'sort') {
                it = d.items[id];
                out.push({ id: id, text: it[0], key: it[1], label: this._binLabel(d, it[1]), why: it[3] || '', ref: it[2] });
            } else if (d.game === 'match') {
                it = d.pairs[id];
                out.push({ id: id, left: it[0], right: it[1], ref: it[2] });
            } else {
                it = d.puzzles[id];
                out.push({ id: id, title: it.title, steps: it.steps.slice(0), ref: it.ref, note: it.note || '' });
            }
        }
        return { deck: d.id, game: d.game, items: out };
    },

    /* ------------------------------------------------------------ private */

    _dealSort: function (d, count, ids) {
        var picks, cards = [], bins = [], i, it;
        if (ids && ids.length) {
            picks = this._shuffle(this._pickIds(ids, d.items.length));
        } else {
            picks = this._sample(d.items.length, count);
        }
        for (i = 0; i < picks.length; i++) {
            it = d.items[picks[i]];
            cards.push({ id: picks[i], text: it[0], tag: it[4] || '' });
        }
        for (i = 0; i < d.bins.length; i++) {
            bins.push({ k: d.bins[i].k, t: d.bins[i].t, h: d.bins[i].h || '' });
        }
        return { deck: d.id, game: 'sort', title: d.title, bins: bins, cards: cards };
    },

    _dealMatch: function (d, count) {
        var order = this._sample(d.pairs.length, 0), seen = {}, picks = [], boards = [], out = [];
        var per = d.board || 5, i, j, p, tail, left, right;

        /* Two entities can share one table. Keep a board unambiguous: one use per right-hand text. */
        for (i = 0; i < order.length; i++) {
            p = d.pairs[order[i]];
            if (seen['k:' + p[1]]) continue;
            seen['k:' + p[1]] = true;
            picks.push(order[i]);
            if (count > 0 && picks.length >= count) break;
        }

        for (i = 0; i < picks.length; i += per) boards.push(picks.slice(i, i + per));
        if (boards.length > 1 && boards[boards.length - 1].length < 3) {
            tail = boards.pop();
            boards[boards.length - 1] = boards[boards.length - 1].concat(tail);
        }

        for (i = 0; i < boards.length; i++) {
            left = [];
            right = [];
            for (j = 0; j < boards[i].length; j++) {
                p = d.pairs[boards[i][j]];
                left.push({ id: boards[i][j], text: p[0] });
                right.push(p[1]);
            }
            out.push({ left: this._shuffle(left), right: this._shuffle(right) });
        }
        return {
            deck: d.id, game: 'match', title: d.title,
            leftLabel: d.leftLabel || 'Left', rightLabel: d.rightLabel || 'Right', mono: !!d.mono,
            boards: out
        };
    },

    _dealOrder: function (d, count) {
        var picks = this._sample(d.puzzles.length, count), out = [], i, z;
        for (i = 0; i < picks.length; i++) {
            z = d.puzzles[picks[i]];
            out.push({ id: picks[i], title: z.title, steps: this._scramble(z.steps) });
        }
        return { deck: d.id, game: 'order', title: d.title, puzzles: out };
    },

    _deck: function (deckId) {
        var i, want = (deckId === null || typeof deckId === 'undefined') ? '' : String(deckId);
        for (i = 0; i < this.bank.decks.length; i++) {
            if (this.bank.decks[i].id === want) return this.bank.decks[i];
        }
        return null;
    },

    _size: function (d) {
        if (d.game === 'sort') return d.items.length;
        if (d.game === 'match') return d.pairs.length;
        return d.puzzles.length;
    },

    _binLabel: function (d, key) {
        var i;
        for (i = 0; i < d.bins.length; i++) {
            if (d.bins[i].k === key) return d.bins[i].t;
        }
        return '';
    },

    _whole: function (value, fallback) {
        var n = parseInt(value, 10);
        return isNaN(n) ? fallback : n;
    },

    /* Keep only whole numbers inside the deck, once each, 200 at most. */
    _pickIds: function (ids, total) {
        var out = [], seen = {}, i, n;
        if (!ids || typeof ids.length !== 'number') return out;
        for (i = 0; i < ids.length && out.length < 200; i++) {
            n = this._whole(ids[i], -1);
            if (n < 0 || n >= total || seen['n' + n]) continue;
            seen['n' + n] = true;
            out.push(n);
        }
        return out;
    },

    _sample: function (total, count) {
        var all = [], i;
        for (i = 0; i < total; i++) all.push(i);
        all = this._shuffle(all);
        return (count > 0 && count < total) ? all.slice(0, count) : all;
    },

    _shuffle: function (list) {
        var a = list.slice(0), i, j, t;
        for (i = a.length - 1; i > 0; i--) {
            j = Math.floor(this.rng() * (i + 1));
            t = a[i];
            a[i] = a[j];
            a[j] = t;
        }
        return a;
    },

    /* Shuffle, but never hand back the solved order. */
    _scramble: function (steps) {
        var tries = 0, a, i, same;
        do {
            a = this._shuffle(steps);
            same = true;
            for (i = 0; i < a.length; i++) {
                if (a[i] !== steps[i]) { same = false; break; }
            }
            tries++;
        } while (same && tries < 12 && steps.length > 1);
        if (same && steps.length > 1) a = steps.slice(1).concat([steps[0]]);
        return a;
    },

    type: 'CSDM5ArcadeEngine'
};
