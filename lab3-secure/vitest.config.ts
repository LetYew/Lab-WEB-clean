import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  resolve: {
    alias: {
      'server-only': fileURLToPath(new URL('./src/test/server-only.ts', import.meta.url)),
    },
  },
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'jsdom',
    coverage: {
      include: [
        'src/domain/*.ts',
        'src/application/*.ts',
        'src/server/{mutation,login,normalize}.ts',
        'src/shared/cartQuery.ts',
        'src/shared/dto-validation.ts',
        'src/server/{auth,session,api,cart-service,overlay,overlay-pagination,dto-validation}.ts',
        'src/components/CartForm.tsx',
        'src/components/CartList.tsx',
      ],
    },
  },
});
