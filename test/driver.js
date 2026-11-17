(function () {
  var out = [], errors = [];
  window.addEventListener('error', function (e) { errors.push(String(e.message)); });
  window.addEventListener('unhandledrejection', function (e) { errors.push('rejection: ' + (e.reason && e.reason.message ? e.reason.message : e.reason)); });
  function $(id) { return document.getElementById(id); }
  function st() { return window.__csdm5.state(); }
  function wait(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }
  function click(id) { var n = $(id); if (!n) throw new Error('missing #' + id); if (n.disabled) throw new Error('disabled #' + id); n.click(); }
  function deck(id) { return CSDM5ArcadeBank.decks.filter(function (d) { return d.id === id; })[0]; }
  function byText(sel, text) {
    var list = document.querySelectorAll(sel), i;
    for (i = 0; i < list.length; i++) if (list[i].textContent === text) return list[i];
    throw new Error('no ' + sel + ' with text ' + text);
  }
  function expect(cond, msg) { out.push((cond ? 'PASS ' : 'FAIL ') + msg); }

  async function playSort(deckId, wrongWhen, stopAfter) {
    click('c5-deck-' + deckId); await wait(5);
    var d = deck(deckId), n = 0;
    while (st().screen === 'play') {
      if (stopAfter !== undefined && n >= stopAfter) return;
      var r = st().r, card = r.cards[r.i], right = d.items[card.id][1];
      var wrongKey = d.bins.filter(function (b) { return b.k !== right; })[0].k;
      var bad = wrongWhen(n);
      click('c5-bin-' + (bad ? wrongKey : right)); await wait(5);
      if (bad) {
        if (stopAfter !== undefined && n === stopAfter - 1) return;
        click('c5-next'); await wait(5);
      } else { await wait(800); }
      if (++n > 400) throw new Error('sort loop ran away');
    }
  }

  async function playMatch(deckId, wrongFirst, stopAfterPairs) {
    click('c5-deck-' + deckId); await wait(5);
    var d = deck(deckId), made = 0, didWrong = false;
    while (st().screen === 'play') {
      var r = st().r, b = r.boards[r.b];
      var open = b.left.filter(function (l) { return !r.doneL['i' + l.id]; });
      if (!open.length) { await wait(900); continue; }
      var l = open[0], rightText = d.pairs[l.id][1];
      if (wrongFirst && !didWrong) {
        var other = b.right.filter(function (t) { return t !== rightText && !r.doneR['k:' + t]; })[0];
        click('c5-left-' + l.id); await wait(5);
        byText('.c5-match .c5-col:last-child .c5-tile', other).click(); await wait(900);
        didWrong = true; continue;
      }
      /* alternate which side is tapped first */
      if (made % 2) { byText('.c5-match .c5-col:last-child .c5-tile', rightText).click(); await wait(5); click('c5-left-' + l.id); }
      else { click('c5-left-' + l.id); await wait(5); byText('.c5-match .c5-col:last-child .c5-tile', rightText).click(); }
      await wait(5); made++;
      if (stopAfterPairs !== undefined && made >= stopAfterPairs) return;
      if (made > 400) throw new Error('match loop ran away');
    }
  }

  async function playOrder(wrongFirst, stopAfterSteps) {
    click('c5-deck-order'); await wait(5);
    var d = deck('order'), didWrong = false, taps = 0;
    while (st().screen === 'play') {
      var r = st().r, z = r.puzzles[r.p], truth = d.puzzles[z.id].steps;
      if (r.fb && r.fb.done) { click('c5-next'); await wait(5); continue; }
      if (wrongFirst && !didWrong) {
        byText('.c5-order .c5-col:last-child .c5-tile', truth[truth.length - 1]).click(); await wait(900);
        didWrong = true; continue;
      }
      byText('.c5-order .c5-col:last-child .c5-tile', truth[r.placed.length]).click(); await wait(5);
      taps++;
      if (stopAfterSteps !== undefined && taps >= stopAfterSteps) return;
      if (taps > 400) throw new Error('order loop ran away');
    }
  }

  async function runAll() {
    await wait(20);
    expect(document.querySelectorAll('.c5-deck').length === 15, 'menu shows 15 decks');
    expect(document.querySelector('.c5-block').textContent.indexOf('346') > 0, 'title block shows 346 facts');

    click('c5-mode-practice'); await wait(5);
    click('c5-size-10'); await wait(5);
    expect(st().mode === 'practice' && st().size === 10, 'settings switch to practice / 10');

    await playSort('cicheck', function (n) { return n % 3 === 0; });
    var r = st().r;
    expect(st().screen === 'done' && r.right === 6 && r.wrong === 4, 'practice sort: 6 right, 4 wrong (got ' + r.right + '/' + r.wrong + ')');
    expect(document.querySelectorAll('.c5-review > li').length === 4, 'review lists the 4 misses');
    expect(r.score > 0 && document.querySelector('.c5-score').textContent.length > 0, 'score shown: ' + r.score);
    expect(!document.querySelector('.c5-lives'), 'no lives shown in practice');
    expect($('c5-retry').textContent.indexOf('4') >= 0, 'retry button counts the misses');

    click('c5-retry'); await wait(5);
    expect(st().r.retry === true && st().r.cards.length === 4, 'retry deals exactly the 4 missed cards');
    click('c5-quit'); await wait(5);
    click('c5-deck-cicheck'); await wait(5); click('c5-quit'); await wait(5);
    expect(st().screen === 'menu' && st().r === null, 'quit returns to the menu');
    expect($('c5-deck-cicheck').textContent.indexOf('Best') >= 0, 'menu tile shows the best score');
    var stored = ''; try { stored = localStorage.getItem('csdm5arcade.v1') || ''; } catch (e) { stored = 'unavailable'; }
    expect(stored === 'unavailable' || /^v1\npractice\n10\ncicheck\|practice\|10=600$/.test(stored), 'preferences stored as plain lines: ' + JSON.stringify(stored));

    await playMatch('tables', true);
    r = st().r;
    expect(st().screen === 'done' && r.matched === 10 && r.wrong === 1, 'match: 10 pairs, 1 wrong (got ' + r.matched + '/' + r.wrong + ')');
    expect(document.querySelectorAll('.c5-review > li').length === 1, 'match review shows the missed pair');
    click('c5-menu'); await wait(5);

    await playMatch('strategy', false);
    expect(st().screen === 'done' && st().r.matched === 8 && st().r.boards.length === 1, 'strategy deck: one board of 8');
    expect(document.querySelector('.c5-view').textContent.indexOf('Nothing to review') >= 0, 'clean round says nothing to review');
    click('c5-menu'); await wait(5);

    await playOrder(true);
    r = st().r;
    expect(st().screen === 'done' && r.wrong === 1 && r.puzzles.length === 8, 'order: 8 sequences, 1 wrong tap');
    expect(document.querySelectorAll('.c5-review > li').length === 1 && document.querySelectorAll('.c5-review ol li').length >= 3, 'order review shows the full sequence');
    click('c5-menu'); await wait(5);

    click('c5-size-0'); await wait(5);
    click('c5-deck-layers'); await wait(5);
    expect(st().r.cards.length === 17, 'size All deals the whole deck');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '2', bubbles: true })); await wait(5);
    expect(st().r.busy === false && st().r.fb !== null, 'number key answers the card');
    click('c5-quit'); await wait(5);

    click('c5-mode-challenge'); await wait(5);
    click('c5-size-10'); await wait(5);
    await playSort('rules', function () { return true; });
    r = st().r;
    expect(st().screen === 'done' && r.ended === 'lives' && r.lives === 0 && r.wrong === 3, 'challenge: three misses end the round');
    expect(document.querySelector('.c5-done-head h1').textContent === 'Out of lives', 'results say Out of lives');
    click('c5-again'); await wait(5);
    expect(st().screen === 'play' && !!document.querySelector('.c5-timer-fill.run'), 'challenge round shows a running clock');
    await wait(40000);
    r = st().r;
    expect(r.fb && r.fb.timedOut === true && r.lives === 2, 'clock runs out, costs a life, reveals the answer');
    expect(document.querySelector('.c5-fb-head').textContent === 'Time ran out', 'feedback says Time ran out');
    click('c5-next'); await wait(5);
    click('c5-quit'); await wait(5);

    click('c5-deck-renames'); await wait(5);
    var wrongs = 0;
    while (st().screen === 'play' && wrongs < 3) {
      r = st().r; var b = r.boards[r.b], l = b.left[0], good = deck('renames').pairs[l.id][1];
      var other = b.right.filter(function (t) { return t !== good; })[0];
      click('c5-left-' + l.id); await wait(5);
      byText('.c5-match .c5-col:last-child .c5-tile', other).click(); await wait(900); wrongs++;
    }
    expect(st().screen === 'done' && st().r.ended === 'lives', 'match in challenge ends when lives run out');
    expect(document.querySelectorAll('.c5-review > li').length === 7, 'unfinished pairs all appear in the review');
    click('c5-menu'); await wait(5);

    expect(document.querySelectorAll('[id]').length === new Set(Array.prototype.map.call(document.querySelectorAll('[id]'), function (n) { return n.id; })).size, 'element ids are unique');
    expect(errors.length === 0, 'no script errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  }

  async function shot(name) {
    var dark = /-dark$/.test(name);
    if (dark) { document.documentElement.setAttribute('data-theme', 'dark'); name = name.replace(/-dark$/, ''); }
    else document.documentElement.setAttribute('data-theme', 'light');
    await wait(20);
    if (name === 'menu') return;
    if (name === 'sort') { click('c5-mode-practice'); await wait(5); await playSort('domains', function () { return false; }, 0); return; }
    if (name === 'sortwrong') { click('c5-mode-practice'); await wait(5); await playSort('cicheck', function (n) { return n === 2; }, 3); return; }
    if (name === 'rels') { click('c5-mode-practice'); await wait(5); await playSort('rels', function () { return false; }, 0); return; }
    if (name === 'match') { click('c5-mode-practice'); await wait(5); await playMatch('tables', false, 2); var r = st().r, b = r.boards[r.b]; click('c5-left-' + b.left.filter(function (l) { return !r.doneL['i' + l.id]; })[0].id); return; }
    if (name === 'strategy') { click('c5-mode-practice'); await wait(5); await playMatch('strategy', false, 1); return; }
    if (name === 'order') { click('c5-mode-practice'); await wait(5); await playOrder(false, 2); return; }
    if (name === 'orderdone') { click('c5-mode-practice'); await wait(5); await playOrder(false, 3); var z = st().r; while (!(st().r.fb && st().r.fb.done)) { var d = deck('order'), q = st().r.puzzles[st().r.p]; byText('.c5-order .c5-col:last-child .c5-tile', d.puzzles[q.id].steps[st().r.placed.length]).click(); await wait(5); } return; }
    if (name === 'done') { click('c5-mode-practice'); await wait(5); await playSort('cicheck', function (n) { return n % 4 === 1; }); return; }
    if (name === 'challenge') { await playSort('rules', function () { return false; }, 0); return; }
  }

  var mode = location.hash.replace(/^#/, '');
  var job = mode.indexOf('shot-') === 0 ? shot(mode.slice(5)) : runAll();
  job.catch(function (e) { out.push('FAIL driver crashed: ' + e.message); }).then(function () {
    if (errors.length && mode.indexOf('shot-') === 0) out.push('FAIL errors: ' + errors.join(' | '));
    $('test-out').textContent = out.join('\n') + '\nDONE';
  });
})();
