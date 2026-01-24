# Contributing to Presence

Thank you for your interest in contributing to Presence! This document provides guidelines and instructions for contributing.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** >= 18.0.0
- **pnpm** >= 9.0.0

## Development Setup

1. **Fork and clone the repository**

   ```bash
   git clone https://github.com/YOUR_USERNAME/presence.git
   cd presence
   ```

2. **Install dependencies**

   ```bash
   pnpm install
   ```

3. **Build all packages**

   ```bash
   pnpm build
   ```

4. **Run tests to verify setup**

   ```bash
   pnpm test
   ```

## Project Structure

```
presence/
├── apps/
│   └── server/              # WebSocket backend service
├── packages/
│   ├── core/                # Core SDK (framework-agnostic)
│   ├── react/               # React SDK
│   ├── vue/                  # Vue SDK
│   ├── svelte/              # Svelte SDK
│   ├── shared/              # Protocol definitions
│   ├── eslint-config/       # Shared ESLint config
│   └── typescript-config/   # Shared TypeScript config
└── examples/                # Example applications
```

For detailed architecture information, see [CLAUDE.md](./CLAUDE.md).

## Development Workflow

### Making Changes

1. Create a new branch from `main`:

   ```bash
   git checkout -b feature/your-feature-name
   ```

2. Make your changes and ensure they follow our coding standards.

3. Run the development server (if needed):

   ```bash
   pnpm dev
   ```

4. Run tests:

   ```bash
   pnpm test
   ```

5. Run type checking:

   ```bash
   pnpm typecheck
   ```

6. Run linting:

   ```bash
   pnpm lint
   ```

### Commit Guidelines

We use [Changesets](https://github.com/changesets/changesets) for versioning. When making changes that affect published packages:

1. Run `pnpm changeset` to create a changeset
2. Select the packages affected by your change
3. Choose the appropriate version bump (patch, minor, major)
4. Write a summary of your changes

### Pull Request Process

1. Ensure all tests pass and there are no linting errors
2. Update documentation if needed
3. Create a pull request with a clear description
4. Link any related issues
5. Wait for review and address feedback

## Coding Standards

### TypeScript

- Strict mode is enabled across all packages
- Use explicit types for function parameters and return values
- Prefer interfaces over type aliases for object types
- Use `const` assertions where appropriate

### Formatting

- We use Prettier for code formatting
- Run `pnpm format` to format all files
- Format on save is recommended (see VS Code settings)

### Linting

- ESLint is configured with strict rules
- Run `pnpm lint` to check for issues
- Fix auto-fixable issues with `pnpm lint --fix`

## Testing Guidelines

### Writing Tests

- Place tests in a `tests/` directory alongside source code
- Use descriptive test names that explain the expected behavior
- Test both success and error cases
- Mock external dependencies (WebSocket, network requests)

### Running Tests

```bash
# Run all tests
pnpm test

# Run tests for a specific package
pnpm --filter @presence/core test

# Run tests in watch mode
pnpm --filter @presence/core test:watch

# Run tests with coverage
pnpm test:coverage
```

## Package-Specific Guidelines

### Core Package (`@presence/core`)

- All public APIs should be exported from `src/index.ts`
- Use the event subscription pattern (return unsubscribe functions)
- Throttle high-frequency updates (cursors, presence)

### Framework SDKs (`@presence/react`, `@presence/vue`, `@presence/svelte`)

- Follow framework-specific conventions
- Use proper reactivity primitives
- Hooks/composables should handle cleanup automatically

### Server (`@presence/server`)

- Use Fastify plugins for modular functionality
- Validate all incoming messages with Zod schemas
- Handle WebSocket errors gracefully

## Getting Help

- Check existing [issues](https://github.com/presence/presence/issues) for similar questions
- Open a [discussion](https://github.com/presence/presence/discussions) for general questions
- Create an issue for bug reports or feature requests

## Code of Conduct

Be respectful and inclusive. We welcome contributions from everyone regardless of experience level.

## License

By contributing to Presence, you agree that your contributions will be licensed under the MIT License.
