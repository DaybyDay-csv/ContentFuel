import { createServer } from 'node:http';
import { diagnosticoPage } from '../src/pages-funnel.js';
createServer((req, res) => {
  if (req.url.startsWith('/diagnostico') || req.url === '/') {
    res.writeHead(200, {'content-type':'text/html; charset=utf-8'});
    return res.end(diagnosticoPage());
  }
  if (req.method === 'POST' && req.url.startsWith('/api/public/quiz')) {
    res.writeHead(503, {'content-type':'application/json'});
    return res.end(JSON.stringify({error:'Vista previa sin registro'}));
  }
  res.writeHead(404); res.end();
}).listen(8898, '127.0.0.1', () => console.log('Vista previa http://127.0.0.1:8898/diagnostico'));
