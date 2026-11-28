import http from 'node:http';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { createApp } from './app.js';
import { initSocketServer } from './sockets/index.js';

async function bootstrap() {
  await connectDatabase();
  const app = createApp();
  const httpServer = http.createServer(app);
  initSocketServer(httpServer);

  httpServer.listen(env.PORT, () => {
    console.log(`CampusFlow server listening on http://localhost:${env.PORT}`);
    console.log(`Swagger API docs at http://localhost:${env.PORT}/api-docs`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start CampusFlow server:', err);
  process.exit(1);
});
