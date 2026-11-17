/*
 * Cross-checks every card's page reference against the text of those white paper pages.
 *
 * The white paper is not part of this repository. To run this check, extract one text file per
 * printed page into a folder, named p1.txt, p2.txt and so on. Printed page N is PDF page N + 1:
 *     pdftotext -layout -f 15 -l 15 "CSDM 5.pdf" pages/p14.txt
 * Then run:
 *     node test/source-check.js pages
 * Cards that come from figures (Figure 5, Figure 16) are listed for a manual look, because
 * the text of a figure is not in the page text.
 */
var fs = require('fs'), path = require('path');
var Class = { create: function () { return function () {}; } };
var bank = new Function('Class', fs.readFileSync(path.join(__dirname, '..', 'src', 'bank.js'), 'utf8') + '\nreturn CSDM5ArcadeBank;')(Class);
var PAGES = process.argv[2];
function norm(s) { return s.toLowerCase().replace(/→|↔/g, ' ').replace(/[^a-z0-9_ ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function pagesOf(ref) {
    var out = [];
    ref.replace(/^pp?\. /, '').split(', ').forEach(function (part) {
        var ab = part.split('-').map(Number), n;
        for (n = ab[0]; n <= (ab[1] || ab[0]); n++) out.push(n);
    });
    return out;
}
var cache = {};
function text(ref) {
    return pagesOf(ref).map(function (n) {
        if (!cache[n]) cache[n] = norm(fs.readFileSync(path.join(PAGES, 'p' + n + '.txt'), 'utf8'));
        return cache[n];
    }).join(' ');
}
var STOP = 'the and for with that this from into each your their which what when where not are can may its has have been than then them they will also only such more most some other over under about after before'.split(' ');
function words(s) { return norm(s).split(' ').filter(function (w) { return w.length >= 4 && STOP.indexOf(w) < 0; }); }
function stem(w) { return w.replace(/(ies|es|s|ed|ing|ly)$/, ''); }
function score(phrase, hay) {
    var ws = words(phrase), hit = 0;
    if (!ws.length) return 1;
    ws.forEach(function (w) { if (hay.indexOf(w) >= 0 || (stem(w).length >= 4 && hay.indexOf(stem(w)) >= 0)) hit++; });
    return hit / ws.length;
}
var weak = [], checked = 0, exact = 0;
bank.decks.forEach(function (d) {
    if (d.game === 'sort') {
        d.items.forEach(function (it) {
            var hay = text(it[2]), s = score(it[0], hay);
            checked++;
            if (s < 0.6) weak.push([d.id, it[2], s.toFixed(2), it[0]]);
        });
    } else if (d.game === 'match') {
        d.pairs.forEach(function (p) {
            var hay = text(p[2]);
            checked++;
            if (d.mono) {
                if (hay.indexOf(norm(p[1])) >= 0) exact++; else weak.push([d.id, p[2], 'table name not on page', p[1]]);
                if (score(p[0], hay) < 0.5) weak.push([d.id, p[2], 'entity', p[0]]);
            } else if (score(p[0], hay) < 0.5 || score(p[1], hay) < 0.5) {
                weak.push([d.id, p[2], score(p[0], hay).toFixed(2) + '/' + score(p[1], hay).toFixed(2), p[0] + ' | ' + p[1]]);
            }
        });
    } else {
        d.puzzles.forEach(function (z) {
            var hay = text(z.ref), miss = z.steps.filter(function (st) { return score(st, hay) < 0.5; });
            checked++;
            if (miss.length) weak.push([d.id, z.ref, 'steps', z.title + ' :: ' + miss.join(' ; ')]);
        });
    }
});
console.log('checked ' + checked + ' cards; ' + exact + ' table names found verbatim on their cited page; ' + weak.length + ' need a manual look');
weak.forEach(function (w) { console.log('  [' + w[0] + '] ' + w[1] + ' (' + w[2] + ') ' + w[3]); });
