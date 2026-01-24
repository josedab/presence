# Examples

Learn by example with these complete implementations.

## Available Examples

### Basic Examples

| Example | Framework | Features | Link |
|---------|-----------|----------|------|
| [React Basic](/examples/react-basic) | React | Presence, Cursors | [View Code](https://github.com/presence/presence/tree/main/examples/react-basic) |
| [Vue Basic](/examples/vue-basic) | Vue 3 | Presence, Cursors | [View Code](https://github.com/presence/presence/tree/main/examples/vue-basic) |
| [Svelte Basic](/examples/svelte-basic) | Svelte | Presence, Cursors | [View Code](https://github.com/presence/presence/tree/main/examples/svelte-basic) |

### Advanced Examples (Coming Soon)

| Example | Framework | Features | Status |
|---------|-----------|----------|--------|
| Text Editor | React | Rich text, Undo/Redo | 🚧 In Progress |
| Whiteboard | React | Canvas, Drawing | 🚧 In Progress |
| Next.js Full | Next.js | SSR, Auth | 🚧 In Progress |

## Running Examples

### Prerequisites

From the monorepo root:

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build
```

### Start an Example

```bash
# Using pnpm filter
pnpm --filter react-basic dev

# Or navigate directly
cd examples/react-basic
pnpm dev
```

### With the Backend

1. Start the server:
   ```bash
   pnpm --filter @presence/server dev
   ```

2. Start the example (separate terminal):
   ```bash
   pnpm --filter react-basic dev
   ```

3. Open multiple browser tabs to see collaboration

## Example Structure

Each example follows this structure:

```
examples/react-basic/
├── src/
│   ├── App.tsx          # Main app component
│   ├── components/      # UI components
│   └── main.tsx         # Entry point
├── index.html
├── package.json
├── README.md
└── vite.config.ts
```

## Creating Your Own Example

1. Create a directory in `examples/`
2. Add `package.json` with Presence dependency
3. Implement your example
4. Add a `README.md`

The example will be automatically included in the pnpm workspace.
