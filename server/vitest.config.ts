import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    testTimeout: 60_000,
    hookTimeout: 120_000,
    fileParallelism: false,
    env: {
      NODE_ENV: 'test',
      JWT_SECRET: 'test-secret-test-secret-test-secret-123',
      PUBLIC_MENU_URL: 'https://menu.mokkahouse.example',
      UPLOAD_DIR: '.data/test-uploads',
    },
  },
});
