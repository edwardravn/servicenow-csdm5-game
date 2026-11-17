/*
 * CSDM5ArcadeAjax
 * The only server entry point of the CSDM 5 Arcade training game.
 *
 * Script include settings
 *   Glide AJAX enabled (Client callable): true
 *   Access control: client_callable_script_include / execute, limited to the role that may play
 *
 * Security notes
 *   - Four callable methods: menu, deal, check, solve. Every other function name starts with "_",
 *     which AbstractAjaxProcessor refuses to run from the client.
 *   - Every parameter is cut to a maximum length and coerced to its expected type before use.
 *     Deck ids are matched against the bank by comparison; card ids are bounded whole numbers.
 *   - Read-only: no GlideRecord, no writes, no eval, no data about users or the instance leaves here.
 *   - isPublic() returns false, so a session is always required. Do not add the UI page to
 *     Public Pages.
 *   - Replies are JSON text. The page renders them with textContent, never innerHTML.
 */
var CSDM5ArcadeAjax = Class.create();
CSDM5ArcadeAjax.prototype = Object.extendsObject(global.AbstractAjaxProcessor, {

    /* ----------------------------------------------- callable from client */

    menu: function () {
        return this._reply(this._engine().menu());
    },

    deal: function () {
        return this._reply(this._engine().deal(
            this._text('sysparm_deck', 40),
            this._whole('sysparm_count', 0, 500),
            this._idList('sysparm_ids')
        ));
    },

    check: function () {
        return this._reply(this._engine().check(
            this._text('sysparm_deck', 40),
            this._whole('sysparm_card', 0, 9999),
            this._text('sysparm_answer', 300),
            this._whole('sysparm_pos', 0, 99)
        ));
    },

    solve: function () {
        return this._reply(this._engine().solve(
            this._text('sysparm_deck', 40),
            this._idList('sysparm_ids')
        ));
    },

    isPublic: function () {
        return false;
    },

    /* ------------------------------------------------------------ private */

    _engine: function () {
        return new CSDM5ArcadeEngine();
    },

    _reply: function (data) {
        return JSON.stringify(data);
    },

    /* Parameter as a JavaScript string, never longer than maxLen. */
    _text: function (name, maxLen) {
        var raw = this.getParameter(name), s;
        if (raw === null || typeof raw === 'undefined') return '';
        s = String(raw);
        return s.length > maxLen ? s.substring(0, maxLen) : s;
    },

    /* Parameter as a whole number inside [min, max]. Anything else becomes min. */
    _whole: function (name, min, max) {
        var s = this._text(name, 6), n;
        if (!/^[0-9]+$/.test(s)) return min;
        n = parseInt(s, 10);
        if (n < min) return min;
        return n > max ? max : n;
    },

    /* "3,17,22" -> [3, 17, 22]. Digits and commas only, 200 ids at most. */
    _idList: function (name) {
        var s = this._text(name, 1200), parts, out = [], i;
        if (!s || !/^[0-9,]+$/.test(s)) return out;
        parts = s.split(',');
        for (i = 0; i < parts.length && out.length < 200; i++) {
            if (parts[i] !== '') out.push(parseInt(parts[i], 10));
        }
        return out;
    },

    type: 'CSDM5ArcadeAjax'
});
