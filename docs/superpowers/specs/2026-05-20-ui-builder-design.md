# UI Builder Design

Date: 2026-05-20

## Goal

Build a browser-based UI builder that lets users create HTML layouts and predefined components by drag and drop, edit them visually, and export pure HTML, CSS, and ES6 JavaScript. The app must not use TypeScript, JavaScript modules, bundlers, package managers, or framework runtime dependencies.

The first version should be useful as a page builder, not only a tiny prototype. It should support layout, content, form, interaction, and data-display components, while keeping the architecture simple enough to live in a static site.

## Non-Goals

- No TypeScript.
- No ES modules.
- No React, Vue, Svelte, or other frontend frameworks.
- No build step.
- No ZIP export in the first version.
- No pixel-perfect absolute-position canvas editing.
- No automatic test framework in the first version.

## User Experience

The application has four main working areas:

1. A left component palette.
2. A central canvas.
3. A right inspector panel.
4. A code/export panel with HTML, CSS, and JS tabs.

Users drag components from the palette into the canvas. They can select canvas elements, edit text inline where appropriate, and modify structure or styling through the inspector panel. The export panel updates from the same model and provides copy and download actions for `index.html`, `styles.css`, and `script.js`.

The editor should use flow-based layout rules that map cleanly to real HTML. Components should be inserted into pages, sections, containers, columns, and other allowed parent components. The first version should avoid freeform absolute positioning because it produces fragile exported code.

## Architecture

The app is a static web application made of these files:

```text
index.html
styles.css
app.js
```

The source can grow later, but the first version should remain deployable by opening `index.html` directly in a browser.

The app uses a JSON document model as the source of truth. The canvas DOM is rendered from this model. The inspector reads and writes this model. The exporter renders static HTML, CSS, and JavaScript from this model.

The application code in `app.js` is organized as plain objects and functions, without ES modules:

- `componentRegistry`: component definitions, defaults, allowed children, edit rendering, and export rendering.
- `appState`: current page model, selected node, drag state, preview mode, and active code tab.
- `modelUtils`: functions for finding, adding, removing, cloning, moving, and updating nodes.
- `renderer`: canvas rendering and selection UI.
- `dragDrop`: palette drag, canvas drop, and node reordering behavior.
- `inspector`: property controls for the selected node.
- `exporter`: readable HTML, CSS, and JS generation.
- `storage`: localStorage save, load, validation, and reset.
- `notifications`: small user-facing status messages.

## Document Model

Each node in the page model has a stable id, a type, editable props, style settings, and optional children.

```js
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
```

A typical node has this shape:

```js
{
  id: 'node_123',
  type: 'button',
  props: {
    text: 'Button'
  },
  styles: {
    padding: '12px 16px',
    backgroundColor: '#2563eb',
    color: '#ffffff'
  },
  children: []
}
```

The model must tolerate missing optional fields by normalizing nodes before render and export.

## Component Registry

The component registry defines all first-version components in one place. Each definition includes:

- `label`: display name in the palette and inspector.
- `category`: palette grouping.
- `icon`: simple display symbol or icon name.
- `defaultProps`: initial editable values.
- `defaultStyles`: initial style values.
- `allowedChildren`: child component types or category names that may be dropped inside.
- `renderEdit(node)`: canvas/editor rendering.
- `renderExport(node)`: static HTML rendering for export.
- `inspectorFields`: fields shown in the inspector for this component type.

First-version components:

Layout:

- `section`
- `container`
- `columns`
- `sidebarLayout`
- `spacer`

Content:

- `heading`
- `paragraph`
- `button`
- `image`
- `card`
- `cardList`

Forms:

- `input`
- `textarea`
- `checkbox`
- `select`
- `formGroup`

Interaction:

- `tabs`
- `accordion`
- `modal`

Data display and navigation:

- `table`
- `navbar`

## Editing Behavior

The canvas supports:

- Dragging new components from the palette.
- Selecting an existing component.
- Reordering components inside compatible parent containers.
- Deleting selected components.
- Inline editing for text-like components and labels.
- Preview mode switching for desktop, tablet, and mobile width.

The inspector supports:

- Common fields: text, class name, width, margin, padding, background, text color, border, border radius, and alignment.
- Component-specific fields for images, forms, tabs, accordions, tables, navbars, and modals.
- Add, remove, and rename controls for repeated items such as tab panes, accordion panels, table columns, and table rows.

Selection and editing controls are builder-only UI and must never appear in exported code.

## Data Flow

Every editing operation updates the JSON model first. Rendering is derived from the model.

1. User drags a palette item.
2. Drop target and allowed child rules are checked.
3. A new node is created from the registry defaults.
4. The node is inserted into `pageModel`.
5. The canvas is re-rendered.
6. The selected node is updated.
7. The inspector and code panel are refreshed.
8. The model is saved to localStorage.

The same model-first flow applies to inline text edits, inspector updates, deletion, and node reordering.

## Persistence

The app autosaves the page model to localStorage after model changes. On startup, it tries to load the saved model. If the saved model is missing or invalid, it loads a default empty page.

The app provides:

- Reset to empty page.
- Load sample page.
- Clear saved work.

If localStorage contains invalid JSON or an invalid model shape, the app shows a short notification and recovers with a default page.

## Export

The export panel provides three tabs:

- HTML
- CSS
- JS

Each tab has a copy button. The panel also offers separate download buttons for:

- `index.html`
- `styles.css`
- `script.js`

`index.html` contains the rendered page structure and references `styles.css` and `script.js`.

`styles.css` contains:

- Base reset and layout styles.
- Component default styles.
- Responsive rules.
- Node-specific styles generated from the model.

`script.js` contains only runtime behavior needed by exported interactive components:

- Tabs.
- Accordion.
- Modal open and close.

The exported JavaScript uses ES6 syntax but does not use modules. It initializes inside a `DOMContentLoaded` listener.

Exported code should be readable, indented, and stable enough for a user to continue editing manually.

## Error Handling

The app should handle bad states visibly and recoverably:

- Unknown component types render as an unsupported placeholder in the editor.
- Unknown component types export as short HTML comments.
- Invalid drop targets show a small status message.
- Invalid saved models are discarded after notifying the user.
- Missing props or styles are normalized from registry defaults when possible.

The app should not fail with an uncaught exception during normal editing, loading, or exporting.

## Manual Verification

Because the first version has no build step or test framework, verification is manual in a browser.

Required checks:

- Open `index.html` directly in a browser.
- Drag representative components from every palette category.
- Select components and edit common style properties in the inspector.
- Edit heading, paragraph, button, tab label, and accordion label text inline.
- Add and remove tab panes, accordion panels, table rows, and table columns.
- Verify tabs, accordion, and modal behavior in the editor where applicable.
- Verify generated HTML, CSS, and JS update after edits.
- Copy code from each export tab.
- Download `index.html`, `styles.css`, and `script.js`.
- Refresh the browser and confirm localStorage restores the page.
- Corrupt localStorage manually and confirm the app recovers to a default page.

## Implementation Notes

Prefer small, named functions over large event handlers. Keep DOM event delegation centralized where possible. Avoid storing editor-only DOM state outside `appState`; if state matters, put it in the model or in `appState`.

Do not introduce dependencies unless the project direction changes. The first version should remain understandable as a pure static web app.
