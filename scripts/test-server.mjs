import { preview } from 'astro';

// Mantén el servidor unido al proceso de Playwright incluso en terminales sin TTY.
const server = await preview({ server: { host: '127.0.0.1', port: 4329 } });
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => server.stop());
}
await server.closed();
