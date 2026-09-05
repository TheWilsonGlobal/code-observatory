# VS Code Extension Development Guide

## How to Load the Extension Locally for Testing

This guide explains how to load and test the `code-observatory` extension from your local development directory.

### Prerequisites

- VS Code installed
- Node.js and pnpm installed (run `node --version` and `pnpm --version` to verify)
- The extension source code at `C:\Git\WLS-xMisc\code-observatory`

### Step 1: Install Dependencies

Open a terminal/command prompt in the extension directory and run:

```bash
cd C:\Git\WLS-xMisc\code-observatory
pnpm install
```

### Step 2: Build the Extension

```bash
pnpm run compile
```

or

```bash
pnpm run watch
```

(The `watch` command will automatically recompile when you make changes)

### Step 3: Load in VS Code

There are two ways to load the extension:

#### Method 1: From VS Code UI

1. Open VS Code
2. Press **F5** or go to **Run > Start Debugging**
   - This will launch a new "Extension Development Host" window with your extension loaded
   - Changes to the source code will require reloading the window

#### Method 2: Command Line

1. Build the extension package:
   ```bash
   pnpm run package
   ```

2. Install the packed extension:
   ```bash
   code --install-extension code-observatory-*.vsix --force
   ```

#### Method 3: Load from Source (Recommended for Development)

1. Open VS Code
2. Press **Ctrl+Shift+P** (Windows/Linux) or **Cmd+Shift+P** (Mac) to open the Command Palette
3. Type and select **"Extensions: Install from Location..."**
4. Navigate to and select the folder: `C:\Git\WLS-xMisc\code-observatory`
5. Click **"Select Folder"**

### Step 4: Verify the Extension is Loaded

In the Extension Development Host window:
1. Open the Extensions view (**Ctrl+Shift+X**)
2. Search for "code-observatory"
3. You should see your extension listed with "(under development)" badge

### Step 5: Debugging

- **Press F5** to launch the Extension Development Host with debugging enabled
- Set breakpoints in your TypeScript files
- Use the Debug Console in the main VS Code window to view logs
- Use `console.log()` statements to output to the Debug Console

### Common Commands

| Command | Description |
|---------|-------------|
| `pnpm run compile` | Compile TypeScript to JavaScript |
| `pnpm run watch` | Watch for changes and auto-compile |
| `pnpm run lint` | Run ESLint to check code quality |
| `pnpm run package` | Create a .vsix package for distribution |
| `F5` | Launch Extension Development Host |

### Reloading the Extension

After making changes:
1. In the Extension Development Host window, press **Ctrl+R** (Windows/Linux) or **Cmd+R** (Mac) to reload
2. Or press **Ctrl+Shift+P** and select **"Developer: Reload Window"**

### Uninstalling the Local Extension

1. Open the Extensions view (**Ctrl+Shift+X**)
2. Find "code-observatory" in the list
3. Click the gear icon and select **"Uninstall"**

### Troubleshooting

**Extension doesn't appear:**
- Make sure you've run `pnpm install` and `pnpm run compile`
- Check the Output panel for any error messages

**Changes not reflected:**
- Run `pnpm run compile` again
- Reload the Extension Development Host window

**TypeScript errors:**
- Ensure `@types/node` and other dependencies are installed via `pnpm install`
