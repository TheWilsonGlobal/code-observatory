# Contributing to Code Observatory

Thank you for your interest in contributing to Code Observatory! This document provides guidelines and instructions for contributing.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [How Can I Contribute?](#how-can-i-contribute)
- [Setting Up Development Environment](#setting-up-development-environment)
- [Development Workflow](#development-workflow)
- [Coding Standards](#coding-standards)
- [Submitting Changes](#submitting-changes)
- [Reporting Issues](#reporting-issues)

## Code of Conduct

Please read and follow our [Code of Conduct](CODE_OF_CONDUCT.md) in all interactions with the project.

## How Can I Contribute?

### Reporting Bugs

If you find a bug, please open an issue on GitHub with:

1. **Clear title** describing the bug
2. **Description** of what happened
3. **Steps to reproduce** the issue
4. **Expected behavior** vs actual behavior
5. **Environment details**:
   - OS and version
   - VS Code version
   - Extension version
   - Relevant settings

### Suggesting Enhancements

We welcome enhancement suggestions! Please provide:

1. **Clear description** of the enhancement
2. **Use case** explaining why it would be useful
3. **Potential implementation** ideas (optional)

### Pull Requests

We accept pull requests for:
- Bug fixes
- New features
- Documentation improvements
- Performance enhancements
- Refactoring

## Setting Up Development Environment

### Prerequisites

- Node.js (v18 or later)
- npm or yarn
- Git
- Visual Studio Code

### Setup Steps

1. **Fork and clone** the repository:
   ```bash
   git clone https://github.com/your-username/code-observatory.git
   cd code-observatory
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Open in VS Code**:
   ```bash
   code .
   ```

4. **Build and run**:
   - Press F5 to launch Extension Development Host
   - Or run `npm run watch` in a terminal

## Development Workflow

1. **Create a branch** for your work:
   ```bash
   git checkout -b feature/your-feature-name
   # or
   git checkout -b fix/your-bug-fix
   ```

2. **Make your changes** following coding standards

3. **Test your changes**:
   - Manual testing in Extension Development Host
   - Add automated tests for new features

4. **Commit your changes** with clear messages:
   ```bash
   git add .
   git commit -m "feat: add sorting by comment lines"
   ```

5. **Push to your fork**:
   ```bash
   git push origin feature/your-feature-name
   ```

6. **Open a pull request** on GitHub

## Coding Standards

### TypeScript

- Use **TypeScript** for all source code
- Enable **strict mode** in tsconfig.json
- Prefer **explicit types** over inference
- Use **interfaces** for public APIs
- Use **types** for data structures

### Naming Conventions

- **Files**: `camelCase.ts` or `kebab-case.ts`
- **Classes**: `PascalCase`
- **Functions/Methods**: `camelCase`
- **Constants**: `UPPER_SNAKE_CASE`
- **Private members**: prefix with `_` or use `#` (private)

### Code Style

We use ESLint and Prettier for consistent formatting:

```bash
# Run linter
npm run lint

# Run Prettier
npx prettier --write "src/**/*.ts"
```

### Documentation

- **JSDoc comments** for all public APIs
- **Inline comments** for complex logic
- Update **README.md** for user-facing changes
- Update **CHANGELOG.md** for version changes

### Testing

- Write **unit tests** for utility functions
- Write **integration tests** for commands
- Ensure **existing tests** still pass

## Submitting Changes

### Pull Request Checklist

Before submitting, ensure:

- [ ] Code follows project style guidelines
- [ ] Tests pass locally
- [ ] Documentation is updated
- [ ] Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/)
- [ ] PR description clearly explains changes
- [ ] Only one feature/fix per PR (when possible)

### Commit Message Format

We follow Conventional Commits:

```
<type>(<scope>): <subject>

<body>

<footer>
```

**Types**: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`

**Examples**:
```
feat(dashboard): add language filter to dashboard
fix(counter): handle empty files correctly
docs(readme): update installation instructions
```

## Reporting Issues

### Before Reporting

1. **Search existing issues** to avoid duplicates
2. **Check the documentation** for solutions
3. **Try the latest version** - issue may already be fixed

### Issue Template

```markdown
## Description
[Brief description of the issue]

## Steps to Reproduce
1. Step one
2. Step two
3. ...

## Expected Behavior
[What should happen]

## Actual Behavior
[What actually happens]

## Environment
- OS: [e.g., Windows 11, macOS 14, Ubuntu 22.04]
- VS Code: [e.g., 1.85.0]
- Extension: [e.g., 0.1.0]

## Additional Context
[Logs, screenshots, or other relevant information]
```

## Getting Help

- **GitHub Issues**: For bug reports and feature requests
- **GitHub Discussions**: For questions and ideas
- **Discord/Slack**: (if available) For real-time chat

Thank you for contributing to Code Observatory!
