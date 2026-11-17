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
