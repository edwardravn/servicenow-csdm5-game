/* Node checks for the card bank, the engine and the GlideAjax wrapper (with a mocked platform). */
var fs = require('fs');
var path = require('path');
var assert = require('assert');

var SRC = path.join(__dirname, '..', 'src');
function read(name) { return fs.readFileSync(path.join(SRC, name), 'utf8'); }

/* ---- a minimal stand-in for the ServiceNow server runtime ---- */
var Class = { create: function () { return function () { this.initialize.apply(this, arguments); }; } };
Object.extendsObject = function (parent, props) {
    var proto = Object.create(parent.prototype), k;
    for (k in props) if (Object.prototype.hasOwnProperty.call(props, k)) proto[k] = props[k];
    return proto;
};
function AbstractAjaxProcessor() {}
AbstractAjaxProcessor.prototype = {
    initialize: function (params) { this._params = params || {}; },
    getParameter: function (name) {
        return Object.prototype.hasOwnProperty.call(this._params, name) ? this._params[name] : null;
    },
    /* Mirrors the platform rule: names starting with "_" cannot be called from the client. */
    process: function () {
        var fn = this.getParameter('sysparm_name');
        if (!fn || String(fn).charAt(0) === '_') return null;
        if (typeof this[fn] !== 'function') return null;
        return this[fn]();
    },
    isPublic: function () { return false; }
};
var loaded = new Function('Class', 'global',
    read('bank.js') + '\n' + read('engine.js') + '\n' + read('ajax.js') +
    '\nreturn { bank: CSDM5ArcadeBank, Engine: CSDM5ArcadeEngine, Ajax: CSDM5ArcadeAjax };'
)(Class, { AbstractAjaxProcessor: AbstractAjaxProcessor });

var bank = loaded.bank;
var Engine = loaded.Engine;
var Ajax = loaded.Ajax;
var engine = new Engine();
var REF = /^pp?\. \d+(-\d+)?(, \d+(-\d+)?)*$/;
var counts = { sort: 0, match: 0, order: 0, decks: 0 };

/* ---- 1. bank integrity ---- */
var deckIds = {};
bank.decks.forEach(function (d) {
    counts.decks++;
    assert.ok(/^[a-z0-9]{2,20}$/.test(d.id), 'deck id shape: ' + d.id);
    assert.ok(!deckIds[d.id], 'duplicate deck id ' + d.id);
    deckIds[d.id] = true;
    assert.ok(d.title && d.blurb, 'title and blurb: ' + d.id);

    if (d.game === 'sort') {
        var keys = {}, used = {}, texts = {};
        d.bins.forEach(function (b) { assert.ok(!keys[b.k], 'duplicate bin ' + b.k); keys[b.k] = true; assert.ok(b.t); });
        assert.ok(d.bins.length >= 2 && d.bins.length <= 9, 'bin count ' + d.id);
        d.items.forEach(function (it, i) {
            counts.sort++;
            assert.ok(it[0] && typeof it[0] === 'string', d.id + '#' + i + ' text');
            assert.ok(keys[it[1]], d.id + '#' + i + ' unknown bin ' + it[1]);
            assert.ok(REF.test(it[2]), d.id + '#' + i + ' bad page ref: ' + it[2]);
            assert.ok(!texts[it[0]], d.id + ' duplicate card: ' + it[0]);
            assert.ok(it.length <= 5, d.id + '#' + i + ' too many fields');
            texts[it[0]] = true;
            used[it[1]] = true;
        });
        d.bins.forEach(function (b) { assert.ok(used[b.k], d.id + ' bin never used: ' + b.t); });
    } else if (d.game === 'match') {
        var lefts = {};
        d.pairs.forEach(function (p, i) {
            counts.match++;
            assert.strictEqual(p.length, 3, d.id + '#' + i + ' pair shape');
            assert.ok(REF.test(p[2]), d.id + '#' + i + ' bad page ref: ' + p[2]);
            assert.ok(!lefts[p[0]], d.id + ' duplicate left: ' + p[0]);
            lefts[p[0]] = true;
        });
    } else if (d.game === 'order') {
        d.puzzles.forEach(function (z, i) {
            counts.order++;
            assert.ok(z.title && REF.test(z.ref), d.id + '#' + i + ' title/ref');
            assert.ok(z.steps.length >= 3, d.id + '#' + i + ' needs 3+ steps');
            var seen = {};
            z.steps.forEach(function (s) { assert.ok(!seen[s], 'duplicate step ' + s); seen[s] = true; });
        });
    } else {
        assert.fail('unknown game ' + d.game);
    }
});

/* ---- 2. engine behaviour ---- */
var menu = engine.menu();
assert.strictEqual(menu.decks.length, bank.decks.length);
assert.deepStrictEqual(engine.deal('nope', 5), { error: 'unknown_deck' });
assert.deepStrictEqual(engine.check('nope', 0, 'x'), { error: 'unknown_deck' });
assert.deepStrictEqual(engine.check('domains', 99999, 'fd'), { error: 'unknown_card' });
assert.deepStrictEqual(engine.check('domains', -1, 'fd'), { error: 'unknown_card' });
assert.deepStrictEqual(engine.check('domains', 'constructor', 'fd'), { error: 'unknown_card' });
assert.deepStrictEqual(engine.check('order', 0, 'x', 99), { error: 'bad_position' });
assert.deepStrictEqual(engine.deal('__proto__', 5), { error: 'unknown_deck' });

bank.decks.forEach(function (d) {
    var round = engine.deal(d.id, 0), r10 = engine.deal(d.id, 10), text;

    if (d.game === 'sort') {
        assert.strictEqual(round.cards.length, d.items.length);
        assert.strictEqual(r10.cards.length, Math.min(10, d.items.length));
        round.cards.forEach(function (c) {
            assert.deepStrictEqual(Object.keys(c).sort(), ['id', 'tag', 'text'], 'dealt sort card leaks fields');
            var right = d.items[c.id][1];
            var good = engine.check(d.id, c.id, right);
            assert.strictEqual(good.ok, true);
            assert.ok(good.label && good.ref);
            d.bins.forEach(function (b) {
                if (b.k !== right) assert.strictEqual(engine.check(d.id, c.id, b.k).ok, false);
            });
            var late = engine.check(d.id, c.id, '');
            assert.strictEqual(late.ok, false);
            assert.strictEqual(late.key, right);
        });
        var retry = engine.deal(d.id, 0, [0, 2, 2, 99999, -4, 'x']);
        assert.deepStrictEqual(retry.cards.map(function (c) { return c.id; }).sort(), [0, 2]);
        assert.strictEqual(engine.solve(d.id, [1]).items[0].key, d.items[1][1]);
    }

    if (d.game === 'match') {
        var total = 0;
        round.boards.forEach(function (b) {
            assert.ok(b.left.length >= 2, d.id + ' board too small');
            assert.strictEqual(b.left.length, b.right.length);
            var uniq = {};
            b.right.forEach(function (t) { assert.ok(!uniq[t], 'ambiguous board'); uniq[t] = true; });
            b.left.forEach(function (l) {
                total++;
                assert.deepStrictEqual(Object.keys(l).sort(), ['id', 'text']);
                b.right.forEach(function (t) {
                    var res = engine.check(d.id, l.id, t);
                    assert.strictEqual(res.ok, d.pairs[l.id][1] === t);
                    if (!res.ok) assert.deepStrictEqual(Object.keys(res), ['ok'], 'wrong match must not reveal');
                });
            });
        });
        assert.ok(total <= d.pairs.length && total >= d.pairs.length - 2, d.id + ' dealt ' + total);
        assert.strictEqual(engine.solve(d.id, [0]).items[0].right, d.pairs[0][1]);
    }

    if (d.game === 'order') {
        round.puzzles.forEach(function (z) {
            var truth = d.puzzles[z.id].steps;
            assert.notDeepStrictEqual(z.steps, truth, 'puzzle dealt already solved');
            assert.deepStrictEqual(z.steps.slice().sort(), truth.slice().sort());
            truth.forEach(function (s, n) {
                var res = engine.check(d.id, z.id, s, n);
                assert.strictEqual(res.ok, true);
                assert.strictEqual(res.done, n === truth.length - 1);
                var other = truth[(n + 1) % truth.length];
                var bad = engine.check(d.id, z.id, other, n);
                assert.strictEqual(bad.ok, false);
                assert.ok(!bad.ref && !bad.note, 'wrong step must not reveal');
            });
        });
        text = JSON.stringify(round);
        assert.ok(text.indexOf('"ref"') < 0 && text.indexOf('"note"') < 0, 'order deal leaks');
    }
});

/* ---- 3. GlideAjax wrapper, through the mocked platform ---- */
function call(params) { var raw = new Ajax(params).process(); return raw === null ? null : JSON.parse(raw); }

assert.strictEqual(call({ sysparm_name: 'menu' }).decks.length, bank.decks.length);
assert.strictEqual(call({ sysparm_name: 'deal', sysparm_deck: 'cicheck', sysparm_count: '5' }).cards.length, 5);
assert.strictEqual(call({ sysparm_name: 'deal', sysparm_deck: 'cicheck', sysparm_count: '-3' }).cards.length, bank.decks[1].items.length);
assert.strictEqual(call({ sysparm_name: 'deal', sysparm_deck: 'cicheck', sysparm_ids: '1,2,3' }).cards.length, 3);
assert.strictEqual(call({ sysparm_name: 'deal', sysparm_deck: 'cicheck', sysparm_ids: '1;drop table' }).cards.length, bank.decks[1].items.length);
assert.strictEqual(call({ sysparm_name: 'check', sysparm_deck: 'cicheck', sysparm_card: '0', sysparm_answer: 'op' }).ok, true);
assert.strictEqual(call({ sysparm_name: 'check', sysparm_deck: 'cicheck', sysparm_card: '0', sysparm_answer: 'no' }).ok, false);
assert.strictEqual(call({ sysparm_name: 'check', sysparm_deck: 'tables', sysparm_card: '3', sysparm_answer: 'cmdb_model' }).ok, true);
assert.strictEqual(call({ sysparm_name: 'check', sysparm_deck: 'order', sysparm_card: '1', sysparm_answer: 'Crawl', sysparm_pos: '1' }).ok, true);
assert.strictEqual(call({ sysparm_name: 'solve', sysparm_deck: 'order', sysparm_ids: '1' }).items[0].steps[4], 'Fly');
assert.strictEqual(call({ sysparm_name: 'deal', sysparm_deck: 'x<script>' }).error, 'unknown_deck');
assert.strictEqual(call({ sysparm_name: 'check' }).error, 'unknown_deck');
assert.strictEqual(call({ sysparm_name: '_engine' }), null, 'private function must not run');
assert.strictEqual(call({ sysparm_name: '_reply' }), null);
assert.strictEqual(new Ajax({}).isPublic(), false);
var long = new Array(5000).join('a');
assert.strictEqual(call({ sysparm_name: 'check', sysparm_deck: 'cicheck', sysparm_card: '0', sysparm_answer: long }).ok, false);

/* ---- 4. server files must stay ES5 (Rhino in global scope) ---- */
['bank.js', 'engine.js', 'ajax.js'].forEach(function (f) {
    var code = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/'(?:[^'\\]|\\.)*'/g, "''");
    [/=>/, /\blet\s/, /\bconst\s/, /`/, /\bclass\s/, /\.\.\./, /\.includes\(/, /\.startsWith\(/, /\.endsWith\(/,
     /Object\.assign/, /\bfor\s*\([^)]*\bof\b/, /\.find\(/, /\.repeat\(/, /\basync\b/, /\bawait\b/].forEach(function (re) {
        assert.ok(!re.test(code), f + ' uses a post-ES5 feature: ' + re);
    });
});

console.log('OK  decks=' + counts.decks + ' sortCards=' + counts.sort + ' matchPairs=' + counts.match + ' sequences=' + counts.order);
bank.decks.forEach(function (d) { console.log('    ' + d.game + '  ' + d.id + '  ' + engine._size(d)); });
