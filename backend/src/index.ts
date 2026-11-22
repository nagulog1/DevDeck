import { config } from './config.js';
import { migrate } from './migrate.js';
import { createApp } from './app.js';
import { startBackgroundSync } from './sync/service.js';

await migrate();
createApp().listen(config.port, () => console.log(`devdeck API on :${config.port}`));
if (process.env.NODE_ENV !== 'test') startBackgroundSync();
