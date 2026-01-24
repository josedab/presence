# Presence Examples

This directory contains example applications demonstrating how to use Presence with different frameworks.

## Available Examples

| Example | Framework | Description | Status |
|---------|-----------|-------------|--------|
| [react-basic](./react-basic) | React | Basic cursor tracking and presence | ✅ Ready |
| [vue-basic](./vue-basic) | Vue | Basic cursor tracking and presence | ✅ Ready |
| [svelte-basic](./svelte-basic) | Svelte | Basic cursor tracking and presence | ✅ Ready |
| react-text-editor | React | Collaborative text editing | 🚧 Coming Soon |
| react-whiteboard | React | Collaborative whiteboard | 🚧 Coming Soon |
| nextjs-full | Next.js | Full-featured Next.js integration | 🚧 Coming Soon |

> **Note:** Examples marked as "Coming Soon" are planned but not yet implemented. Contributions welcome!

## Running Examples

### Prerequisites

From the monorepo root, install dependencies and build packages:

```bash
pnpm install
pnpm build
```

### Start an Example

```bash
# Using pnpm filter
pnpm --filter react-basic dev

# Or navigate to the example directory
cd examples/react-basic
pnpm dev
```

### Running with the Backend

For a complete experience with real-time sync:

1. Start the server:

   ```bash
   pnpm --filter @presence/server dev
   ```

2. Start your example (in a separate terminal):

   ```bash
   pnpm --filter react-basic dev
   ```

3. Open multiple browser tabs to see collaboration in action

## Creating a New Example

1. Create a new directory under `examples/`
2. Add a `package.json` with the appropriate Presence package dependency
3. Add a `README.md` explaining the example
4. The example will be automatically included in the pnpm workspace
