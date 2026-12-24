// Write a static copy of the demo, for hosts such as GitHub Pages.
//
//   node scripts/build-static.js <output folder>
//   BASE_PATH=/blockchain-demo node scripts/build-static.js <output folder>
//
// BASE_PATH is the folder the site is served from, empty at the root of a domain.
var crypto = require('crypto');
var fs = require('fs');
var http = require('http');
var path = require('path');
var app = require('../app');

var pages = ['index', 'registre', 'hash', 'block', 'blockchain', 'distributed', 'cryptographie'];
var base = (process.env.BASE_PATH || '').replace(/\/+$/, '');
var out = path.resolve(process.argv[2] || 'dist');

fs.cpSync(path.join(__dirname, '..', 'public'), out, { recursive: true });

// Browsers keep these files for a while: a new address each time their content changes,
// so that a new page is never shown with an old stylesheet or script.
function withVersion(file) {
  var content = fs.readFileSync(path.join(__dirname, '..', 'public', file));
  return file + '?v=' + crypto.createHash('sha256').update(content).digest('hex').slice(0, 10);
}

var server = http.createServer(app).listen(0, '127.0.0.1', async function() {
  try {
    for (const page of pages) {
      const url = 'http://127.0.0.1:' + server.address().port + '/' + (page === 'index' ? '' : page);
      const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
      if (!res.ok) throw new Error(url + ' answered ' + res.status);
      const html = (await res.text())
        .replace(/(?<=(?:href|src)=")\/(?:stylesheets|javascripts)\/[^"?]+\.(?:css|js)(?=")/g, withVersion)
        .replace(/(href|src)="\/(?!\/)/g, '$1="' + base + '/');
      fs.writeFileSync(path.join(out, page + '.html'), html);
    }
    console.log(pages.length + ' pages written to ' + out);
  } catch (err) {
    console.error(err);
    process.exitCode = 1;
  }
  server.close();
  server.closeAllConnections();
});
