# ADR-0004: Monorepo with pnpm and Turborepo

## Status

Accepted

## Context

The Presence project consists of multiple packages that need to work together:

- `@presence/shared` - Protocol definitions and constants
- `@presence/core` - Framework-agnostic SDK
- `@presence/react`, `@presence/vue`, `@presence/svelte` - Framework bindings
- `@presence/tiptap` - Rich text editor integration
- `@presence/server` - Backend server
- Multiple example applications

We needed to decide how to organize these packages:

1. **Separate Repositories**: Each package in its own repo with independent versioning. Used by projects like Babel (pre-monorepo).

2. **Monorepo with npm/yarn workspaces**: Single repo with native workspace support. Used by many projects but has limitations.

3. **Monorepo with pnpm + Turborepo**: Single repo with strict dependency isolation (pnpm) and intelligent build orchestration (Turborepo).

4. **Monorepo with Nx**: Enterprise-grade monorepo tool with extensive features but steeper learning curve.

Key requirements:
- Atomic commits across packages (e.g., protocol change + SDK update)
- Shared configuration (TypeScript, ESLint, Prettier)
- Fast CI builds (only rebuild what changed)
- Strict dependency boundaries (no phantom dependencies)
- Simple local development experience

## Decision

We will use a **monorepo** structure managed by **pnpm** for package management and **Turborepo** for build orchestration.

Directory structure:
```
presence/
├── apps/
│   └── server/           # Backend server
├── packages/
│   ├── shared/           # Protocol definitions
│   ├── core/             # Framework-agnostic SDK
│   ├── react/            # React bindings
│   ├── vue/              # Vue bindings
│   ├── svelte/           # Svelte bindings
│   ├── tiptap/           # Tiptap integration
│   ├── typescript-config/ # Shared TS configs
│   └── eslint-config/    # Shared ESLint configs
├── examples/             # Example applications
├── pnpm-workspace.yaml   # Workspace definition
├── turbo.json            # Turborepo config
└── package.json          # Root scripts
```

### Why pnpm

1. **Strict Dependency Isolation**: pnpm uses a content-addressable store with symlinks. Packages can only access dependencies they explicitly declare, preventing "phantom dependency" bugs.

2. **Disk Space Efficiency**: Shared dependencies are stored once and linked, saving significant disk space.

3. **Fast Installation**: pnpm's architecture makes installs faster than npm/yarn, especially in CI.

4. **Built-in Workspace Support**: `pnpm-workspace.yaml` cleanly defines which directories are packages.

### Why Turborepo

1. **Task Dependency Graph**: Define that `test` depends on `build`, and Turborepo runs them in correct order.

2. **Incremental Builds**: Only rebuild packages whose inputs changed. Uses content hashing.

3. **Remote Caching**: CI builds can share cache, dramatically reducing build times.

4. **Parallel Execution**: Runs independent tasks in parallel automatically.

## Consequences

### Positive

- **Atomic Changes**: A protocol change and corresponding SDK update ship in one commit. No version coordination dance.

- **Shared Configuration**: One `tsconfig.base.json`, one ESLint config. Changes propagate automatically.

- **Fast CI**: Turborepo caching means most PRs only build/test changed packages. CI time dropped from ~10min to ~2min for typical changes.

- **No Phantom Dependencies**: pnpm's strictness caught several issues early where packages accidentally relied on transitive dependencies.

- **Simple Versioning**: We can version all packages together or independently using changesets.

- **Developer Experience**: `pnpm dev` starts everything. `pnpm test` runs all tests. No context switching between repos.

### Negative

- **Learning Curve**: New contributors must understand pnpm and Turborepo. We mitigate with documentation and simple scripts.

- **Repository Size**: The repo is larger than individual repos would be. Git operations are slightly slower.

- **Tooling Compatibility**: Some tools expect single-package repos. We occasionally need workarounds (e.g., for VS Code workspace settings).

- **Release Complexity**: Publishing multiple packages atomically requires tooling (we use changesets).

### Neutral

- **CI Configuration**: GitHub Actions needs to handle workspace-aware caching. We've invested in good CI config.

## Implementation Details

### pnpm-workspace.yaml

```yaml
packages:
  - 'packages/*'
  - 'apps/*'
  - 'examples/*'
```

### turbo.json

```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**"]
    },
    "test": {
      "dependsOn": ["build"]
    },
    "lint": {
      "dependsOn": ["^build"]
    },
    "typecheck": {
      "dependsOn": ["^build"]
    }
  }
}
```

### Package Dependencies

```
@presence/shared (no internal deps)
    ↓
@presence/core (depends on shared)
    ↓
@presence/react (depends on core)
@presence/vue (depends on core)
@presence/svelte (depends on core)
@presence/tiptap (depends on core, react)

@presence/server (depends on shared)
```

### Common Commands

```bash
# Install all dependencies
pnpm install

# Build all packages (respects dependency order)
pnpm build

# Run all tests
pnpm test

# Run tests for specific package
pnpm --filter @presence/core test

# Add dependency to specific package
pnpm --filter @presence/react add lodash

# Run dev mode for all packages
pnpm dev
```

## References

- [pnpm Documentation](https://pnpm.io/)
- [Turborepo Documentation](https://turbo.build/repo/docs)
- Related files:
  - `pnpm-workspace.yaml` - Workspace definition
  - `turbo.json` - Build orchestration config
  - `package.json` - Root scripts
