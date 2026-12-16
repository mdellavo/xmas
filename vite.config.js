import { defineConfig } from 'vite';

export default defineConfig({
  // relative URLs so the build works from any path (GitHub Pages, a sub-folder, file servers)
  base: './',
  build: {
    target: 'es2022',
    // three.js alone is ~700 kB minified; keep it in its own long-cached chunk
    chunkSizeWarningLimit: 1000,
    // keep bundles apart from the models and HDRIs that public/assets copies to dist/assets
    assetsDir: 'static',
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'three', test: /node_modules[\\/]three[\\/]/ }],
        },
      },
    },
  },
});
