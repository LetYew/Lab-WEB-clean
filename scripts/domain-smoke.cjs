const { execFileSync } = require('node:child_process');
const path = require('node:path');
for (const lab of ['lab1-react', 'lab2-next', 'lab3-secure']) {
  const cwd = path.resolve(__dirname, '..', lab);
  execFileSync(
    process.execPath,
    [path.join(cwd, 'node_modules/vitest/vitest.mjs'), 'run', 'src/domain/cart.test.ts'],
    { cwd, stdio: 'inherit' },
  );
}
