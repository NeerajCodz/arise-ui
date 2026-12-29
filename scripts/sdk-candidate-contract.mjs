import path from 'node:path';

// These belong to the app server or build tooling, not the UI runtime.
export const excludedSdkPackages = Object.freeze(['@google/genai', 'dotenv', 'express', '@tailwindcss/vite', '@vitejs/plugin-react', 'vite']);
const excluded = new Set(excludedSdkPackages);
const fontImport = "@import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;700;900&family=Rajdhani:wght@300;400;500;600;700&display=swap');\n";

export function filterCandidateCss(source) {
  if (!source.startsWith(fontImport) || source.slice(fontImport.length).includes('fonts.googleapis.com')) {
    throw new Error('SDK font import contract changed; review the stylesheet before building.');
  }
  // Keep the app's theme/utility rules and local font fallbacks, but no remote font import.
  return source.slice(fontImport.length);
}

export function createCandidateOptions(root, packageJson) {
  const runtime = new Set([
    ...Object.keys(packageJson.dependencies).filter(name => !excluded.has(name)),
    // Direct source import; currently only transitive in the root lock (1.1.1).
    // The eventual standalone manifest must declare it explicitly.
    '@radix-ui/react-direction',
    'react',
    'react-dom',
  ]);
  const external = id => [...runtime].some(name => id === name || id.startsWith(name + '/'));
  return {
    publicDir: false,
    resolve: {
      alias: {
        '@': path.join(root, 'src'),
        '@arise-ui/ui': path.join(root, 'packages/ui/src/index.ts'),
      },
    },
    build: {
      outDir: path.join(root, 'build/arise-sdk-preview/dist'),
      lib: {
        entry: path.join(root, 'packages/ui/src/sdk-entry.ts'),
        formats: ['es'],
        fileName: 'index',
        cssFileName: 'styles',
      },
      rollupOptions: { external },
    },
  };
}
