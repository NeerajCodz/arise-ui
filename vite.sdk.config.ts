import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { createCandidateOptions, filterCandidateCss } from './scripts/sdk-candidate-contract.mjs';
import { assertSdkSystemStyles, createArtifactInventory, inventoryName } from './scripts/sdk-artifact-inspection.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const packageJson = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
const appCss = path.join(root, 'src/index.css');
const candidate = createCandidateOptions(root, packageJson);

export default defineConfig({
  ...candidate,
  publicDir: false,
  build: {
    ...candidate.build,
    lib: { ...candidate.build.lib, formats: ['es'] },
  },
  plugins: [
    {
      name: 'arise-sdk-opt-in-styles',
      enforce: 'pre',
      transform(source, id) {
        if (path.normalize(id.split('?')[0]) !== appCss) return null;
        return filterCandidateCss(source);
      },
    },
    react(),
    tailwindcss(),
    {
      name: 'arise-sdk-artifact-inventory',
      generateBundle: {
        order: 'post',
        handler(_options, bundle) {
          const css = bundle['styles.css'];
          if (!css || css.type !== 'asset') throw new Error('Missing SDK stylesheet styles.css');
          // Observe the actual final CSS before creating the inventory. Log
          // only marker counts and byte length, not the stylesheet contents.
          const styles = typeof css.source === 'string' ? css.source : Buffer.from(css.source).toString('utf8');
          console.log('SDK System stylesheet markers:', assertSdkSystemStyles(styles));
          this.emitFile({
            type: 'asset',
            fileName: inventoryName,
            source: JSON.stringify(createArtifactInventory(bundle), null, 2),
          });
        },
      },
    },
  ],
});
