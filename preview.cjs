const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, 'dist');

http
  .createServer((req, res) => {
    const p = path.join(
      root,
      decodeURIComponent(
        req.url.split('?')[0] === '/'
          ? '/index.html'
          : req.url.split('?')[0]
      )
    );

    if (!p.startsWith(root + path.sep)) {
      res.writeHead(403).end();
      return;
    }

    fs.readFile(p, (e, b) => {
      if (e) {
        res.writeHead(404).end();
        return;
      }

      res.setHeader(
        'Content-Type',
        {
          '.html': 'text/html; charset=utf-8',
          '.css': 'text/css',
          '.js': 'text/javascript',
          '.png': 'image/png',
          '.svg': 'image/svg+xml',
          '.ico': 'image/x-icon',
          '.webp': 'image/webp',
          '.jpg': 'image/jpeg',
          '.woff2': 'font/woff2',
          '.pdf': 'application/pdf'
        }[path.extname(p)] || 'application/octet-stream'
      );

      res.end(b);
    });
  })
  .listen(4173, '127.0.0.1', () => {
    console.log('http://127.0.0.1:4173');
  });
