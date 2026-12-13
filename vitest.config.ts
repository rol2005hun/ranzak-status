import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { defineVitestProject } from '@nuxt/test-utils/config';

export default defineConfig({
  test: {
    projects: [
      {
        resolve: {
          alias: {
            '~~': fileURLToPath(new URL('.', import.meta.url))
          }
        },
        test: {
          name: 'unit',
          include: ['test/unit/*.{test,spec}.ts'],
          environment: 'node'
        }
      },
      await defineVitestProject({
        test: {
          name: 'nuxt',
          include: ['test/nuxt/*.{test,spec}.ts'],
          environment: 'nuxt',
          hookTimeout: 60000,
          testTimeout: 30000,
          environmentOptions: {
            nuxt: {
              rootDir: fileURLToPath(new URL('.', import.meta.url)),
              domEnvironment: 'happy-dom'
            }
          },
          setupFiles: ['./test/setup.ts']
        }
      })
    ],
    coverage: {
      enabled: true,
      provider: 'v8'
    }
  }
});
