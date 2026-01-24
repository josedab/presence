.PHONY: install build test test-e2e test-visual lint typecheck clean dev release format docs size help

# Default target
.DEFAULT_GOAL := help

# Install dependencies
install:
	pnpm install

# Build all packages
build:
	pnpm build

# Run tests
test:
	pnpm test

# Run tests with coverage
test-coverage:
	pnpm test:coverage

# Run E2E tests
test-e2e:
	pnpm test:e2e

# Run E2E tests in UI mode
test-e2e-ui:
	pnpm exec playwright test --ui

# Run visual regression tests
test-visual:
	pnpm test:visual

# Run linter
lint:
	pnpm lint

# Fix linting issues
lint-fix:
	pnpm lint --fix

# Run type checking
typecheck:
	pnpm typecheck

# Format code
format:
	pnpm format

# Check formatting
format-check:
	pnpm format --check

# Clean build artifacts
clean:
	pnpm clean

# Start development mode
dev:
	pnpm dev

# Start server in development mode
dev-server:
	pnpm --filter @presence/server dev

# Generate API documentation
docs:
	pnpm docs

# Generate and watch API documentation
docs-watch:
	pnpm docs:watch

# Check bundle sizes
size:
	pnpm size

# Check bundle sizes (JSON output)
size-check:
	pnpm size:check

# Create a changeset
changeset:
	pnpm changeset

# Version packages
version:
	pnpm version-packages

# Release packages
release:
	pnpm release

# Run all checks (lint, typecheck, test)
check: lint typecheck test

# Help target
help:
	@echo "Presence - Real-time Collaboration Engine"
	@echo ""
	@echo "Usage: make [target]"
	@echo ""
	@echo "Targets:"
	@echo "  install        Install dependencies"
	@echo "  build          Build all packages"
	@echo "  test           Run tests"
	@echo "  test-coverage  Run tests with coverage"
	@echo "  test-e2e       Run E2E tests"
	@echo "  test-e2e-ui    Run E2E tests in UI mode"
	@echo "  test-visual    Run visual regression tests"
	@echo "  lint           Run linter"
	@echo "  lint-fix       Fix linting issues"
	@echo "  typecheck      Run type checking"
	@echo "  format         Format code"
	@echo "  format-check   Check code formatting"
	@echo "  clean          Clean build artifacts"
	@echo "  dev            Start development mode"
	@echo "  dev-server     Start server in development mode"
	@echo "  docs           Generate API documentation"
	@echo "  docs-watch     Generate and watch API documentation"
	@echo "  size           Check bundle sizes"
	@echo "  size-check     Check bundle sizes (JSON output)"
	@echo "  changeset      Create a changeset"
	@echo "  version        Version packages"
	@echo "  release        Release packages"
	@echo "  check          Run all checks (lint, typecheck, test)"
	@echo "  help           Show this help message"
