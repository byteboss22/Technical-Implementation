// Local deterministic upstream for the course drill. No real MLS data or secrets.
import { createServer } from 'node:http';
createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json');
  if (req.url === '/500') {
    res.writeHead(500).end(JSON.stringify({ error: 'Intentional upstream failure for chaos drill' }));
    return;
  }
  if (req.url === '/Property') {
    res.end(JSON.stringify({ value: [{ ListingKey: 'fixture-101', ListPrice: 1250000 }] }));
    return;
  }
  res.writeHead(404).end(JSON.stringify({ error: 'Not found' }));
}).listen(8081, '0.0.0.0', () => console.log('Local RESO fixture listening on 8081'));
