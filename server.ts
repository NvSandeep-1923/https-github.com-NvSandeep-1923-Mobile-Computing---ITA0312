import { createApp } from './server/src/app.ts';
import { env } from './server/src/config/env.ts';

async function startServer() {
  const app = await createApp();
  app.listen(env.port, '0.0.0.0', () => {
    console.log(`TrafficConnect server running on http://0.0.0.0:${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TrafficConnect server:', err);
  process.exit(1);
});
