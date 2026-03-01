# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A **Tauri 2.0 + Vue 3 + TypeScript** desktop application for managing Claude configuration files (JSON files in the `.claude` directory). It provides a three-panel interface: config list, JSON editor, and reference panel.

## Development Commands

```bash
# Install dependencies
npm install

# Start frontend dev server (port 1420)
npm run dev

# Run Tauri in development mode (frontend + Rust backend)
npm run tauri dev

# Type check frontend
vue-tsc --noEmit

# Build production release
npm run build          # Frontend only
npm run tauri build    # Full app bundle

# Generate app icons
node generate-icons.js

# Run tests
npm run test              # Run all Vitest unit tests
npm run test:watch        # Run tests in watch mode
npm run test:coverage     # Run tests with coverage report
npm run test:e2e          # Run Playwright E2E tests
npm run test:e2e:ui       # Run E2E tests with UI
npm run test:all          # Run frontend + backend tests

# Rust backend tests
cd src-tauri && cargo test
```

## Architecture

### Frontend (Vue 3 + TypeScript)
- `src/App.vue` - Main component with three-panel layout (sidebar, editor, reference panel)
- `src/components/ConfigList.vue` - Sidebar with file list, create/delete actions
- `src/components/ConfigEditor.vue` - JSON editor with live validation
- `src/components/ReferencePanel.vue` - Side panel for viewing reference configs
- `src/composables/useConfig.ts` - Tauri IPC wrapper for backend commands
- `src/utils/logger.ts` - Structured logging utility

### Backend (Rust/Tauri)
- `src-tauri/src/lib.rs` - Tauri command handlers (thin wrappers)
- `src-tauri/src/config_manager.rs` - Core business logic (testable, pure functions)
- Key commands: `load_configs`, `save_config`, `create_config`, `delete_config`
- Uses `dirs` crate for home directory detection
- Uses `log` and `env_logger` crates for structured logging
- Stores app settings in platform-specific config directory via `app.path().app_config_dir()`

### Tauri Plugins
- `tauri-plugin-fs` - File system access
- `tauri-plugin-dialog` - Native dialogs
- `tauri-plugin-shell` - Shell commands

### Configuration Files
- `tauri.conf.json` - Tauri app config (window size, plugins, build settings)
- `vite.config.ts` - Vite bundler config (port 1420, esbuild)
- `vitest.config.ts` - Vitest test config (happy-dom, coverage)
- `playwright.config.ts` - Playwright E2E test config
- `tsconfig.json` - TypeScript strict mode enabled

## Testing

### Test Structure
```
src/
├── __tests__/
│   ├── setup.ts           # Test environment setup
│   ├── setup.test.ts      # Infrastructure verification
│   └── mocks/
│       └── tauri.ts       # Mock for @tauri-apps/api/core
├── composables/__tests__/
│   └── useConfig.test.ts  # API wrapper unit tests
└── components/__tests__/
    ├── ConfigList.test.ts     # Sidebar component tests
    ├── ConfigEditor.test.ts   # Editor component tests
    ├── ReferencePanel.test.ts # Reference panel tests
    └── App.test.ts            # Integration tests

src-tauri/src/
└── config_manager.rs      # Contains inline unit tests

e2e/
├── app.spec.ts            # E2E test scenarios
├── utils.ts               # Page Object Model helpers
└── fixtures/              # Test data files
```

### Test Counts
- Frontend unit tests: 70 tests
- Backend unit tests: 21 tests
- E2E tests: 10 scenarios

## Key Patterns

- **Frontend-Backend Communication**: Vue components call `invoke()` from `@tauri-apps/api/core`, which triggers Rust commands defined in `lib.rs`
- **ConfigFile Interface**: `{ name: string, path: string, content: Record<string, unknown> }` - shared between frontend and backend
- **Security**: All file operations validate paths are within the configured `.claude` directory
- **Testability**: Business logic extracted into `ConfigManager` struct with pure functions
- **Logging**: Structured logging with timestamps, levels, and component context
- **Styling**: CSS custom properties in App.vue define the color scheme (Catppuccin-style dark theme)