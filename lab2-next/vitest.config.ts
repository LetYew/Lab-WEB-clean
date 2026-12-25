import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: {
    alias: {
      'server-only': fileURLToPath(new URL('./src/test/server-only.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: [
        'src/domain/*.ts',
        'src/application/*.ts',
        'src/server/{mutation,login,normalize}.ts',
        'src/shared/cartQuery.ts',
        'src/shared/dto-validation.ts',
        'src/server/{auth,session,api,cart-service,overlay,overlay-pagination,dto-validation}.ts',
        'src/server/{dto-validation,overlay-pagination}.ts',
      ],
    },
  },
});
