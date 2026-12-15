import { makeServer } from './server.mjs';

const port = Number(process.env.PORT || 8788);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer from 1 to 65535.');
}

const server = makeServer();
server.once('error', (error) => {
  console.error('Ledger failed to bind:', error.code || error.name);
  process.exitCode = 1;
});
server.listen(port, '0.0.0.0', () => {
  console.log('Ledger HTTP listener ready on port %d.', port);
});
