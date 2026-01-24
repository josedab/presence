import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  dts: true,
  clean: true,
  sourcemap: true,
  external: [
    'react',
    'react-dom',
    'yjs',
    'y-prosemirror',
    '@tiptap/core',
    '@tiptap/react',
    '@tiptap/pm',
    '@tiptap/starter-kit',
    '@tiptap/extension-collaboration',
    '@tiptap/extension-collaboration-cursor',
  ],
});
