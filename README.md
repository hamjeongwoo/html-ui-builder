# Pure UI Builder

Pure UI Builder is a browser-based visual UI builder for composing HTML layouts and predefined components with drag-and-drop, click-to-insert editing, an inspector panel, responsive preview modes, and code export.

## Screenshot

![Pure UI Builder main screen](docs/assets/ui-builder-main.png)

The project is intentionally built with only:

- HTML
- CSS
- Vanilla JavaScript (ES6)

There is no TypeScript, module system, bundler, frontend framework, or package manager requirement.

## Built By AI

This UI builder framework was created from start to finish by AI through an iterative product and engineering workflow. The architecture, UI design, feature planning, implementation, export system, sample pages, and documentation were all produced in collaboration with the AI assistant during the development session.

## Features

- Component palette with searchable dropdown groups
- Drag-and-drop component placement
- Click-to-insert component placement
- JSON model-based page structure
- Canvas selection and inline text editing
- Inspector panel for props and styles
- Responsive preview modes: desktop, tablet, and mobile
- Undo and redo
- Duplicate, delete, move up, and move down controls
- Keyboard shortcuts for undo, redo, duplicate, and delete
- Columns layout with editable count and ratios such as `1fr 1fr` or `1fr 2fr`
- Layout controls for display mode, gap, alignment, and responsive overrides
- Tabs and accordion components with selectable style presets
- localStorage autosave
- Builder JSON import/export
- HTML, CSS, and JavaScript code export
- ZIP export containing `index.html`, `styles.css`, and `script.js`
- Multiple built-in sample pages

## Included Components

Layout:

- Section
- Container
- Columns
- Sidebar Layout
- Spacer

Content:

- Heading
- Paragraph
- Button
- Image
- Card
- Card List

Forms:

- Input
- Textarea
- Checkbox
- Select
- Form Group

Interaction:

- Tabs
- Accordion
- Modal

Data and Navigation:

- Table
- Navbar

## Sample Pages

The builder includes several sample pages that can be loaded from the `Sample` dropdown:

- Showcase
- SaaS Landing
- Dashboard
- Inquiry Form
- FAQ Page
- Portfolio
- Event Page
- Pricing Page

## How To Run

Open `index.html` directly in a modern browser.

```text
index.html
styles.css
app.js
```

No install step is required.

## How To Use

1. Choose a sample page or start with an empty canvas.
2. Drag components from the palette into the canvas, or click a palette item to insert it near the current selection.
3. Select a component on the canvas.
4. Edit content, layout, spacing, colors, and component-specific options in the inspector.
5. Use responsive preview controls to check desktop, tablet, and mobile layouts.
6. Open `Export Code` to copy or download generated files.

## Export Options

The export popup can generate:

- `index.html`
- `styles.css`
- `script.js`
- `ui-builder-export.zip`

The exported JavaScript is plain ES6 and does not use modules. It initializes tabs, accordions, and modals with standard DOM APIs.

## Data Model

The builder uses a JSON page model as the source of truth. The canvas, inspector, autosave, import/export, and generated code all derive from that model.

Each node follows this general shape:

```js
{
  id: 'node-id',
  type: 'componentType',
  props: {},
  styles: {},
  children: []
}
```

Responsive style overrides can also be stored on nodes:

```js
{
  tabletStyles: {},
  mobileStyles: {}
}
```

## Current Constraints

- It is a static browser app, not a packaged product.
- There is no server-side storage.
- There is no external component marketplace.
- The export output is static HTML/CSS/JS.
- Advanced layout behavior is centered around the Columns component rather than freeform absolute positioning.

## Project Philosophy

Pure UI Builder favors readable generated code and predictable layout over pixel-perfect freeform positioning. It is designed as a practical static-page builder that can be understood, modified, and extended without a build pipeline.
