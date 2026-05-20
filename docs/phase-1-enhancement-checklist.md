# Phase 1 Enhancement Checklist

## Goal

Improve the UI builder from a working prototype into a more practical editing tool without adding build tools, TypeScript, modules, or external dependencies.

## Phase 1 Checklist

- [x] Palette search
  - Add a search input above the component palette.
  - Filter components by label and category.
  - Show an empty state when no components match.

- [x] Undo and redo
  - Track page model history for model-changing actions.
  - Add Undo and Redo toolbar buttons.
  - Add keyboard shortcuts for Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z.

- [x] Columns count and ratio editing
  - Add inspector controls for column count.
  - Add inspector controls for custom ratios such as `1fr 2fr 1fr`.
  - Export column layout using the configured ratio.

- [x] Duplicate and move controls
  - Add toolbar buttons for duplicate, move up, and move down.
  - Duplicate the selected node with fresh ids.
  - Move selected nodes among siblings.

- [x] JSON import and export
  - Add controls for downloading the current builder model as JSON.
  - Add controls for importing a saved builder JSON model.
  - Validate imported models before replacing the current page.

## Backlog Checklist

### UX Improvements

- [x] Palette search
- [x] Palette category collapse and expand
- [x] Convert component palette title groups into dropdown sections
- [x] Floating `+ Add` button near the selected component
- [x] Larger drop zones at the top, bottom, and inside containers
- [x] Selected element breadcrumb, such as `Page > Section > Container > Button`
- [x] Move selected element up and down
- [x] Duplicate selected element
- [x] Undo and redo
- [x] Keyboard shortcuts for delete and duplicate

### Layout Improvements

- [x] Editable `Columns` count
- [x] Editable `Columns` ratios such as `1fr 2fr 1fr`
- [x] Allow `Container` inside `Columns`
- [x] Flex/grid mode selector
- [x] Gap, align-items, and justify-content inspector controls
- [x] Breakpoint-specific style editing
- [x] Section and container padding presets

### Component Improvements

- [ ] Interactive modal open and close preview inside the editor
- [ ] Reorder tab and accordion items
- [ ] Direct table cell editing in the canvas
- [ ] Navbar link href editing
- [ ] Button variant presets
- [ ] Image upload or data URL insertion
- [ ] Icon component
- [ ] Badge component
- [ ] Alert component
- [ ] Divider component
- [ ] List component

### Export Improvements

- [ ] Custom ZIP filename
- [x] Open export preview in a new window
- [ ] Export code formatting options
- [x] Builder JSON export and import
- [ ] CSS variable theme export
- [ ] Export only CSS for used components
- [x] Single-file `index.html` export with inline CSS and JS

### Project And Storage

- [ ] Multiple saved pages or projects
- [ ] Editable page name
- [ ] localStorage project list management
- [x] JSON import and export
- [ ] Autosave status indicator
- [ ] Last saved time indicator

### Quality And Stability

- [ ] Playwright-based browser tests
- [ ] Stronger model validation
- [ ] Broken node recovery UI
- [ ] Exported HTML validation
- [ ] Better editor UX on mobile screens
- [ ] Render performance optimization for large pages
