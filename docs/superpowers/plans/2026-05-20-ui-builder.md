# UI Builder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a pure HTML, CSS, and ES6 JavaScript drag-and-drop UI builder that exports readable `index.html`, `styles.css`, and `script.js` files.

**Architecture:** The app is a static three-file web application: `index.html`, `styles.css`, and `app.js`. `app.js` keeps a JSON page model as the source of truth and organizes code into plain objects for registry, state, model utilities, rendering, drag/drop, inspector, export, storage, and notifications.

**Tech Stack:** HTML5, CSS3, vanilla ES6 JavaScript, browser drag-and-drop APIs, localStorage, Blob downloads, Clipboard API.

---

## File Structure

- Create `index.html`: app shell with palette, canvas, inspector, code/export panel, toolbar, and notification region.
- Create `styles.css`: full app styling, responsive editor layout, canvas states, inspector controls, component preview styles, and exported component preview parity.
- Create `app.js`: all app behavior in plain ES6 without modules.
- Modify `docs/superpowers/plans/2026-05-20-ui-builder.md`: mark completed tasks during implementation.

## Task 1: Static App Shell

**Files:**
- Create: `index.html`
- Create: `styles.css`
- Create: `app.js`
- Modify: `docs/superpowers/plans/2026-05-20-ui-builder.md`

- [x] **Step 1: Create the HTML shell**

Create `index.html` with this structure:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Pure UI Builder</title>
    <link rel="stylesheet" href="styles.css">
  </head>
  <body>
    <div class="app-shell">
      <header class="topbar">
        <div>
          <p class="eyebrow">Pure HTML CSS JS</p>
          <h1>UI Builder</h1>
        </div>
        <div class="topbar-actions">
          <button id="loadSampleBtn" type="button">Sample</button>
          <button id="resetBtn" type="button">Reset</button>
          <button id="clearStorageBtn" type="button">Clear Save</button>
        </div>
      </header>

      <main class="workspace">
        <aside class="panel palette-panel" aria-label="Component palette">
          <div class="panel-header">
            <h2>Components</h2>
          </div>
          <div id="palette" class="palette"></div>
        </aside>

        <section class="canvas-column" aria-label="Builder canvas">
          <div class="canvas-toolbar">
            <div class="segmented" aria-label="Preview size">
              <button class="preview-size is-active" type="button" data-size="desktop">Desktop</button>
              <button class="preview-size" type="button" data-size="tablet">Tablet</button>
              <button class="preview-size" type="button" data-size="mobile">Mobile</button>
            </div>
            <button id="deleteNodeBtn" type="button">Delete</button>
          </div>
          <div class="canvas-frame">
            <div id="canvas" class="canvas canvas-desktop" data-drop-zone="root"></div>
          </div>
        </section>

        <aside class="panel inspector-panel" aria-label="Inspector">
          <div class="panel-header">
            <h2>Inspector</h2>
          </div>
          <div id="inspector" class="inspector empty-state">
            Select a component to edit it.
          </div>
        </aside>
      </main>

      <section class="export-panel" aria-label="Code export">
        <div class="export-header">
          <div class="code-tabs" aria-label="Code tabs">
            <button class="code-tab is-active" type="button" data-code-tab="html">HTML</button>
            <button class="code-tab" type="button" data-code-tab="css">CSS</button>
            <button class="code-tab" type="button" data-code-tab="js">JS</button>
          </div>
          <div class="export-actions">
            <button id="copyCodeBtn" type="button">Copy</button>
            <button id="downloadHtmlBtn" type="button">Download HTML</button>
            <button id="downloadCssBtn" type="button">Download CSS</button>
            <button id="downloadJsBtn" type="button">Download JS</button>
          </div>
        </div>
        <pre class="code-output"><code id="codeOutput"></code></pre>
      </section>
    </div>

    <div id="notification" class="notification" role="status" aria-live="polite"></div>
    <script src="app.js"></script>
  </body>
</html>
```

- [x] **Step 2: Add base CSS and layout**

Create `styles.css` with a polished app layout: fixed-height topbar, three-column workspace, left palette, central canvas, right inspector, export panel, buttons, segmented controls, empty states, and notification styling. Use restrained colors with good contrast and avoid a one-hue palette.

- [x] **Step 3: Add startup JavaScript placeholder**

Create `app.js` with:

```js
'use strict';

const appState = {
  pageModel: {
    id: 'root',
    type: 'page',
    props: {},
    styles: {},
    children: []
  },
  selectedNodeId: null,
  draggedComponentType: null,
  draggedNodeId: null,
  previewMode: 'desktop',
  activeCodeTab: 'html'
};

document.addEventListener('DOMContentLoaded', () => {
  console.log('UI Builder ready');
});
```

- [x] **Step 4: Verify shell loads**

Run by opening `index.html` in a browser or with the in-app browser using the local file path. Expected: the app shell renders without console errors and `UI Builder ready` appears in the console.

- [x] **Step 5: Commit shell**

Run:

```bash
git -c safe.directory=C:/Users/hjw/Documents/codex-workspace/ui-builder add index.html styles.css app.js docs/superpowers/plans/2026-05-20-ui-builder.md
git -c safe.directory=C:/Users/hjw/Documents/codex-workspace/ui-builder commit -m "Add static UI builder shell"
```

## Task 2: Model Utilities, Registry, and Palette

**Files:**
- Modify: `app.js`
- Modify: `styles.css`
- Modify: `docs/superpowers/plans/2026-05-20-ui-builder.md`

- [x] **Step 1: Define helpers and component registry**

In `app.js`, add plain objects/functions for id generation, deep clone, escaping HTML, creating nodes from registry defaults, finding nodes, and defining component metadata for all first-version component types:

```js
const componentRegistry = {
  section: { category: 'Layout', label: 'Section', defaultProps: { className: '', text: '' }, defaultStyles: { padding: '32px', backgroundColor: '#ffffff' }, allowedChildren: ['container', 'heading', 'paragraph', 'button', 'card', 'cardList', 'formGroup', 'tabs', 'accordion', 'table', 'navbar', 'columns', 'sidebarLayout', 'spacer', 'modal'] },
  container: { category: 'Layout', label: 'Container', defaultProps: { className: '' }, defaultStyles: { maxWidth: '960px', padding: '24px', backgroundColor: '#ffffff' }, allowedChildren: ['heading', 'paragraph', 'button', 'image', 'card', 'cardList', 'formGroup', 'tabs', 'accordion', 'table', 'navbar', 'columns', 'sidebarLayout', 'spacer', 'modal'] },
  columns: { category: 'Layout', label: 'Columns', defaultProps: { className: '', columns: 2 }, defaultStyles: { gap: '16px', padding: '16px' }, allowedChildren: ['heading', 'paragraph', 'button', 'image', 'card', 'formGroup', 'spacer'] },
  sidebarLayout: { category: 'Layout', label: 'Sidebar Layout', defaultProps: { className: '' }, defaultStyles: { gap: '20px', padding: '16px' }, allowedChildren: ['heading', 'paragraph', 'button', 'image', 'card', 'formGroup', 'spacer'] },
  spacer: { category: 'Layout', label: 'Spacer', defaultProps: { className: '' }, defaultStyles: { height: '32px' }, allowedChildren: [] },
  heading: { category: 'Content', label: 'Heading', defaultProps: { text: 'Heading', level: 'h2', className: '' }, defaultStyles: { color: '#101828', margin: '0 0 12px' }, allowedChildren: [] },
  paragraph: { category: 'Content', label: 'Paragraph', defaultProps: { text: 'Write a paragraph here.', className: '' }, defaultStyles: { color: '#475467', margin: '0 0 16px' }, allowedChildren: [] },
  button: { category: 'Content', label: 'Button', defaultProps: { text: 'Button', className: '', href: '#' }, defaultStyles: { backgroundColor: '#2563eb', color: '#ffffff', padding: '12px 16px', borderRadius: '8px' }, allowedChildren: [] },
  image: { category: 'Content', label: 'Image', defaultProps: { src: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=80', alt: 'Workspace', className: '' }, defaultStyles: { width: '100%', borderRadius: '8px' }, allowedChildren: [] },
  card: { category: 'Content', label: 'Card', defaultProps: { title: 'Card title', text: 'Card content', className: '' }, defaultStyles: { padding: '20px', backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #d0d5dd' }, allowedChildren: [] },
  cardList: { category: 'Content', label: 'Card List', defaultProps: { className: '', items: [{ title: 'Plan', text: 'Map the page structure.' }, { title: 'Build', text: 'Assemble components visually.' }, { title: 'Export', text: 'Download clean code.' }] }, defaultStyles: { gap: '16px' }, allowedChildren: [] },
  input: { category: 'Forms', label: 'Input', defaultProps: { label: 'Name', placeholder: 'Enter text', className: '' }, defaultStyles: { margin: '0 0 12px' }, allowedChildren: [] },
  textarea: { category: 'Forms', label: 'Textarea', defaultProps: { label: 'Message', placeholder: 'Enter message', className: '' }, defaultStyles: { margin: '0 0 12px' }, allowedChildren: [] },
  checkbox: { category: 'Forms', label: 'Checkbox', defaultProps: { label: 'I agree', className: '' }, defaultStyles: { margin: '0 0 12px' }, allowedChildren: [] },
  select: { category: 'Forms', label: 'Select', defaultProps: { label: 'Option', options: ['First', 'Second', 'Third'], className: '' }, defaultStyles: { margin: '0 0 12px' }, allowedChildren: [] },
  formGroup: { category: 'Forms', label: 'Form Group', defaultProps: { title: 'Contact form', className: '' }, defaultStyles: { padding: '20px', backgroundColor: '#f8fafc', borderRadius: '8px' }, allowedChildren: ['input', 'textarea', 'checkbox', 'select', 'button'] },
  tabs: { category: 'Interaction', label: 'Tabs', defaultProps: { className: '', tabs: [{ label: 'Overview', content: 'Overview content' }, { label: 'Details', content: 'Details content' }] }, defaultStyles: { padding: '16px', border: '1px solid #d0d5dd', borderRadius: '8px' }, allowedChildren: [] },
  accordion: { category: 'Interaction', label: 'Accordion', defaultProps: { className: '', items: [{ title: 'First item', content: 'Accordion content' }, { title: 'Second item', content: 'More content' }] }, defaultStyles: { border: '1px solid #d0d5dd', borderRadius: '8px' }, allowedChildren: [] },
  modal: { category: 'Interaction', label: 'Modal', defaultProps: { buttonText: 'Open modal', title: 'Modal title', content: 'Modal content', className: '' }, defaultStyles: { margin: '12px 0' }, allowedChildren: [] },
  table: { category: 'Data', label: 'Table', defaultProps: { className: '', columns: ['Name', 'Status'], rows: [['Project', 'Active'], ['Export', 'Ready']] }, defaultStyles: { width: '100%' }, allowedChildren: [] },
  navbar: { category: 'Data', label: 'Navbar', defaultProps: { brand: 'Brand', links: ['Home', 'Work', 'Contact'], className: '' }, defaultStyles: { padding: '16px', backgroundColor: '#101828', color: '#ffffff' }, allowedChildren: [] }
};
```

- [x] **Step 2: Render the palette from registry categories**

Add `renderPalette()` that groups registry entries by category and creates draggable buttons with `data-component-type`.

- [x] **Step 3: Style palette groups and items**

Add CSS for `.palette-group`, `.palette-title`, and `.palette-item` with stable button dimensions and clear hover/focus states.

- [x] **Step 4: Verify palette**

Open `index.html`. Expected: all registry components appear grouped as Layout, Content, Forms, Interaction, and Data.

- [x] **Step 5: Commit registry and palette**

Run:

```bash
git -c safe.directory=C:/Users/hjw/Documents/codex-workspace/ui-builder add app.js styles.css docs/superpowers/plans/2026-05-20-ui-builder.md
git -c safe.directory=C:/Users/hjw/Documents/codex-workspace/ui-builder commit -m "Add component registry and palette"
```

## Task 3: Canvas Rendering and Selection

**Files:**
- Modify: `app.js`
- Modify: `styles.css`
- Modify: `docs/superpowers/plans/2026-05-20-ui-builder.md`

- [ ] **Step 1: Implement model rendering**

Add `renderer.renderCanvas()`, `renderer.renderNode(node)`, and component-specific edit renderers. Render unknown component types as a visible unsupported placeholder. Add `data-node-id` to every rendered node.

- [ ] **Step 2: Add selection behavior**

Use event delegation on `#canvas`. When a node is clicked, set `appState.selectedNodeId`, re-render canvas, and re-render inspector. Selected nodes get `.is-selected`.

- [ ] **Step 3: Add sample model**

Add `samplePageModel()` with a section, container, navbar, heading, paragraph, button, cards, tabs, accordion, form group, table, and modal. Wire `Sample` button to load it.

- [ ] **Step 4: Style canvas components**

Add editor-only styles for rendered components, selected outline, drop-capable areas, empty canvas, preview widths, and component layout parity.

- [ ] **Step 5: Verify canvas and selection**

Open `index.html`, click `Sample`, and select each sample component. Expected: selected outline moves to the clicked component and no uncaught console errors occur.

- [ ] **Step 6: Commit canvas rendering**

Run:

```bash
git -c safe.directory=C:/Users/hjw/Documents/codex-workspace/ui-builder add app.js styles.css docs/superpowers/plans/2026-05-20-ui-builder.md
git -c safe.directory=C:/Users/hjw/Documents/codex-workspace/ui-builder commit -m "Render model-driven canvas"
```

## Task 4: Drag and Drop Editing

**Files:**
- Modify: `app.js`
- Modify: `styles.css`
- Modify: `docs/superpowers/plans/2026-05-20-ui-builder.md`

- [ ] **Step 1: Enable palette drag**

On `dragstart` from `.palette-item`, set `appState.draggedComponentType` and `dataTransfer` text to the component type.

- [ ] **Step 2: Enable canvas drop**

On canvas `dragover` and `drop`, find the closest node that can accept the component. Insert a new node into that parent. If no parent accepts it, show `Invalid drop target`.

- [ ] **Step 3: Enable basic node reordering**

Add drag handles or draggable selected nodes. On drop over a compatible sibling container, move the existing node after the target node. Prevent moving a node into itself or into its own descendant.

- [ ] **Step 4: Add delete and reset actions**

Wire `Delete`, `Reset`, and `Clear Save` buttons. `Delete` removes the selected node unless the root is selected. `Reset` loads an empty page. `Clear Save` removes localStorage and keeps the current visible page.

- [ ] **Step 5: Verify drag/drop**

Open `index.html`. Drag at least one component from every category into a section or container. Reorder two sibling components. Delete one selected component. Expected: the canvas updates, selected id stays sensible, and invalid drops produce a notification.

- [ ] **Step 6: Commit drag/drop**

Run:

```bash
git -c safe.directory=C:/Users/hjw/Documents/codex-workspace/ui-builder add app.js styles.css docs/superpowers/plans/2026-05-20-ui-builder.md
git -c safe.directory=C:/Users/hjw/Documents/codex-workspace/ui-builder commit -m "Add drag and drop editing"
```

## Task 5: Inspector and Inline Editing

**Files:**
- Modify: `app.js`
- Modify: `styles.css`
- Modify: `docs/superpowers/plans/2026-05-20-ui-builder.md`

- [ ] **Step 1: Render common inspector controls**

When a node is selected, render fields for class name, margin, padding, width, background color, text color, border, border radius, and alignment. Use `data-prop-key` and `data-style-key` attributes for event delegation.

- [ ] **Step 2: Render component-specific controls**

Add controls for heading level, text props, image src/alt, button href, form labels/placeholders, tab items, accordion items, table columns/rows, navbar brand/links, and modal content.

- [ ] **Step 3: Wire inspector updates**

On input/change/click inside `#inspector`, update the selected node in the model, then refresh canvas, inspector, export panel, and storage.

- [ ] **Step 4: Wire inline text editing**

Set `contenteditable="true"` on heading, paragraph, button text, card title/text, tab labels, accordion titles, navbar brand, and modal text where it is safe. On blur, write the edited text back to the corresponding prop.

- [ ] **Step 5: Verify inspector and inline editing**

Open `index.html`, load sample, edit text inline, change colors and spacing in the inspector, add/remove tab panes and table rows. Expected: changes persist in the canvas and survive a refresh.

- [ ] **Step 6: Commit inspector**

Run:

```bash
git -c safe.directory=C:/Users/hjw/Documents/codex-workspace/ui-builder add app.js styles.css docs/superpowers/plans/2026-05-20-ui-builder.md
git -c safe.directory=C:/Users/hjw/Documents/codex-workspace/ui-builder commit -m "Add inspector and inline editing"
```

## Task 6: Storage, Preview Modes, and Notifications

**Files:**
- Modify: `app.js`
- Modify: `styles.css`
- Modify: `docs/superpowers/plans/2026-05-20-ui-builder.md`

- [ ] **Step 1: Implement localStorage persistence**

Add `storage.save()`, `storage.load()`, `storage.clear()`, and model validation. Store under key `pure-ui-builder:model`.

- [ ] **Step 2: Add startup loading**

On DOMContentLoaded, load saved model if valid. Otherwise load an empty model and show a notification when saved data was invalid.

- [ ] **Step 3: Add preview mode switching**

Wire `.preview-size` buttons to update `appState.previewMode` and canvas width classes: `canvas-desktop`, `canvas-tablet`, and `canvas-mobile`.

- [ ] **Step 4: Implement notifications**

Add `notifications.show(message)` with a timeout that displays the message in `#notification`.

- [ ] **Step 5: Verify persistence**

Open `index.html`, make a visible edit, refresh the page, and confirm the edit remains. In the browser console, run `localStorage.setItem('pure-ui-builder:model', '{bad')`, refresh, and confirm the app recovers with a notification.

- [ ] **Step 6: Commit storage and preview**

Run:

```bash
git -c safe.directory=C:/Users/hjw/Documents/codex-workspace/ui-builder add app.js styles.css docs/superpowers/plans/2026-05-20-ui-builder.md
git -c safe.directory=C:/Users/hjw/Documents/codex-workspace/ui-builder commit -m "Add persistence and preview modes"
```

## Task 7: Exporter, Copy, and Downloads

**Files:**
- Modify: `app.js`
- Modify: `styles.css`
- Modify: `docs/superpowers/plans/2026-05-20-ui-builder.md`

- [ ] **Step 1: Generate export HTML**

Add `exporter.generateHtml()` that returns a complete HTML document referencing `styles.css` and `script.js`. It should render only user content, not builder controls.

- [ ] **Step 2: Generate export CSS**

Add `exporter.generateCss()` with base styles, component styles, responsive rules, and node-specific style classes.

- [ ] **Step 3: Generate export JS**

Add `exporter.generateJs()` with a `DOMContentLoaded` listener for tabs, accordion, and modal interactions.

- [ ] **Step 4: Wire code panel tabs**

When code tab buttons are clicked, update `appState.activeCodeTab` and render the relevant code into `#codeOutput`.

- [ ] **Step 5: Wire copy and downloads**

Use `navigator.clipboard.writeText()` for copy, with a textarea fallback. Use Blob URLs for separate `index.html`, `styles.css`, and `script.js` downloads.

- [ ] **Step 6: Verify export**

Load sample, switch between HTML/CSS/JS tabs, copy each tab, download each file, and open the downloaded `index.html` next to downloaded `styles.css` and `script.js`. Expected: exported tabs, accordion, and modal work without builder UI.

- [ ] **Step 7: Commit export**

Run:

```bash
git -c safe.directory=C:/Users/hjw/Documents/codex-workspace/ui-builder add app.js styles.css docs/superpowers/plans/2026-05-20-ui-builder.md
git -c safe.directory=C:/Users/hjw/Documents/codex-workspace/ui-builder commit -m "Add code export and downloads"
```

## Task 8: Final Polish and Manual Verification

**Files:**
- Modify: `index.html`
- Modify: `styles.css`
- Modify: `app.js`
- Modify: `docs/superpowers/plans/2026-05-20-ui-builder.md`

- [ ] **Step 1: Review UI fit across widths**

Open desktop, tablet, and mobile preview modes. Ensure labels do not overlap controls, inspector inputs fit their panel, and canvas content remains readable.

- [ ] **Step 2: Check accessibility basics**

Confirm all buttons have readable labels, the notification region uses `role="status"`, form controls in the inspector have labels, and keyboard focus states are visible.

- [ ] **Step 3: Run manual verification checklist**

Complete every check from `docs/superpowers/specs/2026-05-20-ui-builder-design.md` under `Manual Verification`.

- [ ] **Step 4: Run static file inspection**

Run:

```bash
git -c safe.directory=C:/Users/hjw/Documents/codex-workspace/ui-builder status --short
```

Expected: only intentional files are modified.

- [ ] **Step 5: Commit final polish**

Run:

```bash
git -c safe.directory=C:/Users/hjw/Documents/codex-workspace/ui-builder add index.html styles.css app.js docs/superpowers/plans/2026-05-20-ui-builder.md
git -c safe.directory=C:/Users/hjw/Documents/codex-workspace/ui-builder commit -m "Polish UI builder experience"
```
