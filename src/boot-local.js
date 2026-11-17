/* Standalone page: the engine runs in the browser, so no server is needed. */
(function () {
    var engine = new CSDM5ArcadeEngine();
    var host = {
        note: '',
        menu: function (cb) { cb(null, engine.menu()); },
        deal: function (deck, count, ids, cb) { cb(null, engine.deal(deck, count, ids)); },
        check: function (deck, card, answer, pos, cb) { cb(null, engine.check(deck, card, answer, pos)); },
        solve: function (deck, ids, cb) { cb(null, engine.solve(deck, ids)); }
    };
    var root = document.getElementById('csdm5-root');
    var hot = window.claude && window.claude.hot;

    function boot(saved) {
        var app = CSDM5ArcadeUI.mount(root, host, saved);
        if (hot && typeof hot.snapshot === 'function') hot.snapshot(function () { return app.state(); });
        window.__csdm5 = app;
    }

    if (hot && typeof hot.ready === 'function') hot.ready(boot);
    else boot(hot && hot.data ? hot.data : {});
})();
