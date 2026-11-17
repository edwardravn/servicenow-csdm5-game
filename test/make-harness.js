/* Builds test/harness.html: the shipped page plus a driver that plays it by clicking real buttons. */
var fs = require('fs'), path = require('path');
var page = fs.readFileSync(path.join(__dirname, '..', 'dist', 'index.html'), 'utf8');
var driver = fs.readFileSync(path.join(__dirname, 'driver.js'), 'utf8');
page = page.replace('</body>', '<pre id="test-out" style="display:none"></pre>\n<script>\n' + driver + '\n</script>\n</body>');
fs.writeFileSync(path.join(__dirname, 'harness.html'), page);
console.log('harness written');
