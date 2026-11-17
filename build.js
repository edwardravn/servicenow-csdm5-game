/* Assembles the standalone page and the ServiceNow files from src/. Run: node build.js */
var fs = require('fs');
var path = require('path');
var SRC = path.join(__dirname, 'src');
var DIST = path.join(__dirname, 'dist');
var SN = path.join(DIST, 'servicenow');
function read(n) { return fs.readFileSync(path.join(SRC, n), 'utf8'); }
function write(p, s) { fs.writeFileSync(p, s); console.log(path.relative(__dirname, p) + '  ' + s.length + ' chars'); }

var css = read('styles.css'), bank = read('bank.js'), engine = read('engine.js'), ajax = read('ajax.js');
var ui = read('ui.js'), bootLocal = read('boot-local.js'), bootSn = read('boot-servicenow.js');

/* ---- standalone page ---- */
var script = [
    "var Class = { create: function () { return function () { this.initialize.apply(this, arguments); }; } };",
    bank, engine, ui, bootLocal
].join('\n');
if (/<\/script/i.test(script)) throw new Error('script would close its own tag');
var page = [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<title>CSDM 5 Arcade</title>',
    '<link rel="preconnect" href="https://fonts.googleapis.com">',
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&display=swap">',
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&display=swap">',
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&display=swap">',
    '<style>',
    'html, body { margin: 0; }',
    'body { background: var(--c5-paper); }',
    css,
    '</style>',
    '</head>',
    '<body>',
    '<div id="csdm5-root" class="c5"></div>',
    '<script>',
    script,
    '</script>',
    '</body>',
    '</html>',
    ''
].join('\n');
write(path.join(DIST, 'index.html'), page);

/* ---- ServiceNow ---- */
/* In the instance the theme tokens live on the game's own root element, so nothing leaks into the host page. */
var snCss = css.split(':root').join('.c5');
if (/[<&]/.test(snCss) || snCss.indexOf('${') >= 0 || snCss.indexOf('$[') >= 0) throw new Error('CSS is not safe inside Jelly');
var jelly = [
    '<?xml version="1.0" encoding="utf-8" ?>',
    '<j:jelly trim="false" xmlns:j="jelly:core" xmlns:g="glide" xmlns:j2="null" xmlns:g2="null">',
    '<style>',
    snCss,
    '</style>',
    '<div id="csdm5-root" class="c5"></div>',
    '</j:jelly>',
    ''
].join('\n');
var client = [
    '/*',
    ' * CSDM 5 Arcade: client script of the csdm5_arcade UI page.',
    ' * Set the processor name below. In a scoped application use the full API name,',
    " * for example 'x_acme_csdm5.CSDM5ArcadeAjax'.",
    ' */',
    "var CSDM5_ARCADE_PROCESSOR = 'CSDM5ArcadeAjax';",
    '',
    ui,
    bootSn
].join('\n');
if (/<\/script/i.test(client)) throw new Error('client script would close its own tag');
write(path.join(SN, 'CSDM5ArcadeBank.js'), bank);
write(path.join(SN, 'CSDM5ArcadeEngine.js'), engine);
write(path.join(SN, 'CSDM5ArcadeAjax.js'), ajax);
write(path.join(SN, 'csdm5_arcade_ui_page_html.xml'), jelly);
write(path.join(SN, 'csdm5_arcade_ui_page_client_script.js'), client);
