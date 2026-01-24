# Changesets

This project uses [Changesets](https://github.com/changesets/changesets) for version management.

## Adding a Changeset

When you make changes that should be released:

```bash
pnpm changeset
```

This will prompt you to:
1. Select the packages that changed
2. Choose the type of version bump (major/minor/patch)
3. Write a summary of the changes

## Releasing

To release new versions:

```bash
# Update versions based on changesets
pnpm version-packages

# Build and publish
pnpm release
```
