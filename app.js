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
  paletteSearch: '',
  paletteOpenGroups: {},
  history: [],
  future: [],
  lastModelSnapshot: null,
  previewMode: 'desktop',
  activeCodeTab: 'html'
};

const STORAGE_KEY = 'pure-ui-builder:model';
const ROOT_ALLOWED_CHILDREN = ['section'];
const PREVIEW_MODES = ['desktop', 'tablet', 'mobile'];

const componentRegistry = {
  section: { category: 'Layout', label: 'Section', defaultProps: { className: '', text: '' }, defaultStyles: { padding: '32px', backgroundColor: '#ffffff' }, allowedChildren: ['container', 'heading', 'paragraph', 'button', 'card', 'cardList', 'formGroup', 'tabs', 'accordion', 'table', 'navbar', 'columns', 'sidebarLayout', 'spacer', 'modal'] },
  container: { category: 'Layout', label: 'Container', defaultProps: { className: '' }, defaultStyles: { maxWidth: '960px', padding: '24px', backgroundColor: '#ffffff' }, allowedChildren: ['heading', 'paragraph', 'button', 'image', 'card', 'cardList', 'formGroup', 'tabs', 'accordion', 'table', 'navbar', 'columns', 'sidebarLayout', 'spacer', 'modal'] },
  columns: { category: 'Layout', label: 'Columns', defaultProps: { className: '', columns: 2, ratios: '' }, defaultStyles: { gap: '16px', padding: '16px' }, allowedChildren: ['container', 'heading', 'paragraph', 'button', 'image', 'card', 'formGroup', 'spacer'] },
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
  tabs: { category: 'Interaction', label: 'Tabs', defaultProps: { className: '', styleVariant: 'soft', tabs: [{ label: 'Overview', content: 'Overview content' }, { label: 'Details', content: 'Details content' }] }, defaultStyles: { padding: '16px', border: '1px solid #d0d5dd', borderRadius: '8px' }, allowedChildren: [] },
  accordion: { category: 'Interaction', label: 'Accordion', defaultProps: { className: '', styleVariant: 'soft', items: [{ title: 'First item', content: 'Accordion content' }, { title: 'Second item', content: 'More content' }] }, defaultStyles: { border: '1px solid #d0d5dd', borderRadius: '8px' }, allowedChildren: [] },
  modal: { category: 'Interaction', label: 'Modal', defaultProps: { buttonText: 'Open modal', title: 'Modal title', content: 'Modal content', className: '' }, defaultStyles: { margin: '12px 0' }, allowedChildren: [] },
  table: { category: 'Data', label: 'Table', defaultProps: { className: '', columns: ['Name', 'Status'], rows: [['Project', 'Active'], ['Export', 'Ready']] }, defaultStyles: { width: '100%' }, allowedChildren: [] },
  navbar: { category: 'Data', label: 'Navbar', defaultProps: { brand: 'Brand', links: ['Home', 'Work', 'Contact'], className: '' }, defaultStyles: { padding: '16px', backgroundColor: '#101828', color: '#ffffff' }, allowedChildren: [] }
};

function generateId(prefix = 'node') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function createNodeFromRegistryDefaults(type) {
  const registryEntry = componentRegistry[type];

  if (!registryEntry) {
    throw new Error(`Unknown component type: ${type}`);
  }

  return {
    id: generateId(type),
    type,
    props: deepClone(registryEntry.defaultProps),
    styles: deepClone(registryEntry.defaultStyles),
    children: []
  };
}

function createNode(type, overrides = {}) {
  const node = createNodeFromRegistryDefaults(type);

  return {
    ...node,
    id: overrides.id || node.id,
    props: { ...node.props, ...(overrides.props || {}) },
    styles: { ...node.styles, ...(overrides.styles || {}) },
    children: overrides.children || node.children
  };
}

function emptyPageModel() {
  return {
    id: 'root',
    type: 'page',
    props: {},
    styles: {},
    children: []
  };
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isValidModelNode(node, parentNode = null, seenIds = new Set()) {
  if (!isPlainObject(node) || typeof node.id !== 'string' || !node.id.trim()) {
    return false;
  }

  if (seenIds.has(node.id)) {
    return false;
  }

  seenIds.add(node.id);

  if (!isPlainObject(node.props) || !isPlainObject(node.styles) || !Array.isArray(node.children)) {
    return false;
  }

  if (!parentNode) {
    if (node.id !== 'root' || node.type !== 'page') {
      return false;
    }
  } else if (!componentRegistry[node.type] || !nodeCanAccept(parentNode, node.type)) {
    return false;
  }

  return node.children.every((childNode) => isValidModelNode(childNode, node, seenIds));
}

function isValidPageModel(model) {
  return isValidModelNode(model);
}

const storage = {
  save(model = appState.pageModel) {
    if (!isValidPageModel(model)) {
      return false;
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(model));
      return true;
    } catch (error) {
      notifications.show('Could not save page');
      return false;
    }
  },

  load() {
    let rawModel = null;

    try {
      rawModel = window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      return { model: null, invalid: true };
    }

    if (!rawModel) {
      return { model: null, invalid: false };
    }

    try {
      const parsedModel = JSON.parse(rawModel);

      if (!isValidPageModel(parsedModel)) {
        return { model: null, invalid: true };
      }

      return { model: parsedModel, invalid: false };
    } catch (error) {
      return { model: null, invalid: true };
    }
  },

  clear() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      return true;
    } catch (error) {
      notifications.show('Could not clear saved page');
      return false;
    }
  }
};

function findNode(nodeId, currentNode = appState.pageModel) {
  if (!currentNode || currentNode.id === nodeId) {
    return currentNode || null;
  }

  for (const childNode of currentNode.children || []) {
    const foundNode = findNode(nodeId, childNode);

    if (foundNode) {
      return foundNode;
    }
  }

  return null;
}

function findNodeParent(nodeId, currentNode = appState.pageModel, parentNode = null) {
  if (!currentNode) {
    return null;
  }

  if (currentNode.id === nodeId) {
    return parentNode;
  }

  for (const childNode of currentNode.children || []) {
    const foundParent = findNodeParent(nodeId, childNode, currentNode);

    if (foundParent) {
      return foundParent;
    }
  }

  return null;
}

function nodeCanAccept(parentNode, childType) {
  if (!parentNode || !childType) {
    return false;
  }

  const allowedChildren = parentNode.id === 'root'
    ? ROOT_ALLOWED_CHILDREN
    : componentRegistry[parentNode.type]?.allowedChildren;

  return Array.isArray(allowedChildren) && allowedChildren.includes(childType);
}

function isDescendantNode(parentNodeId, possibleDescendantId) {
  const parentNode = findNode(parentNodeId);

  if (!parentNode) {
    return false;
  }

  return (parentNode.children || []).some((childNode) => (
    childNode.id === possibleDescendantId || isDescendantNode(childNode.id, possibleDescendantId)
  ));
}

function removeNode(nodeId) {
  const parentNode = findNodeParent(nodeId);

  if (!parentNode) {
    return null;
  }

  const childIndex = (parentNode.children || []).findIndex((childNode) => childNode.id === nodeId);

  if (childIndex < 0) {
    return null;
  }

  const [removedNode] = parentNode.children.splice(childIndex, 1);
  return removedNode;
}

function insertNode(parentNode, node, index = null) {
  if (!parentNode || !node) {
    return;
  }

  if (!Array.isArray(parentNode.children)) {
    parentNode.children = [];
  }

  if (Number.isInteger(index)) {
    parentNode.children.splice(Math.max(0, index), 0, node);
    return;
  }

  parentNode.children.push(node);
}

function cloneNodeWithFreshIds(node) {
  const clone = deepClone(node);

  function refreshIds(currentNode) {
    currentNode.id = generateId(currentNode.type || 'node');
    (currentNode.children || []).forEach(refreshIds);
  }

  refreshIds(clone);
  return clone;
}

function findClosestAcceptingParent(startElement, childType, options = {}) {
  const canvas = document.querySelector('#canvas');
  let currentElement = startElement?.closest?.('[data-node-id]');

  while (currentElement && canvas?.contains(currentElement)) {
    const nodeId = currentElement.dataset.nodeId;
    const candidateNode = findNode(nodeId);

    if (
      nodeCanAccept(candidateNode, childType) &&
      nodeId !== options.excludeNodeId &&
      !isDescendantNode(options.excludeNodeId, nodeId)
    ) {
      return candidateNode;
    }

    currentElement = currentElement.parentElement?.closest?.('[data-node-id]');
  }

  if (nodeCanAccept(appState.pageModel, childType)) {
    return appState.pageModel;
  }

  return null;
}

function refreshApp() {
  renderer.renderCanvas();
  renderInspector();
  exporter.renderCodePanel();
  syncHistoryButtons();
}

function savePageIfPresent() {
  if (typeof storage !== 'undefined' && storage && typeof storage.save === 'function') {
    storage.save(appState.pageModel);
  }
}

function snapshotCurrentModel() {
  return deepClone(appState.pageModel);
}

function restoreModelSnapshot(snapshot) {
  appState.pageModel = deepClone(snapshot);

  if (appState.selectedNodeId && !findNode(appState.selectedNodeId)) {
    appState.selectedNodeId = null;
  }
}

function rememberHistory() {
  appState.history.push(deepClone(appState.lastModelSnapshot || appState.pageModel));

  if (appState.history.length > 60) {
    appState.history.shift();
  }

  appState.future = [];
}

function refreshAfterModelEdit(options = {}) {
  if (!options.skipHistory) {
    rememberHistory();
  }

  refreshApp();
  savePageIfPresent();
  appState.lastModelSnapshot = snapshotCurrentModel();
}

function undoChange() {
  if (!appState.history.length) {
    notifications.show('Nothing to undo');
    return;
  }

  appState.future.push(snapshotCurrentModel());
  restoreModelSnapshot(appState.history.pop());
  refreshAfterModelEdit({ skipHistory: true });
  appState.lastModelSnapshot = snapshotCurrentModel();
  notifications.show('Undone');
}

function redoChange() {
  if (!appState.future.length) {
    notifications.show('Nothing to redo');
    return;
  }

  appState.history.push(snapshotCurrentModel());
  restoreModelSnapshot(appState.future.pop());
  refreshAfterModelEdit({ skipHistory: true });
  appState.lastModelSnapshot = snapshotCurrentModel();
  notifications.show('Redone');
}

function syncHistoryButtons() {
  const undoButton = document.querySelector('#undoBtn');
  const redoButton = document.querySelector('#redoBtn');

  if (undoButton) {
    undoButton.disabled = !appState.history.length;
  }

  if (redoButton) {
    redoButton.disabled = !appState.future.length;
  }
}

function scrollSelectedNodeIntoView() {
  window.requestAnimationFrame(() => {
    const selectedElement = document.querySelector('.builder-node.is-selected');
    selectedElement?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  });
}

function addComponentFromPalette(componentType) {
  const registryEntry = componentRegistry[componentType];

  if (!registryEntry) {
    notifications.show('Unknown component');
    return;
  }

  const selectedNode = findNode(appState.selectedNodeId);
  let parentNode = null;
  let insertIndex = null;

  if (selectedNode && nodeCanAccept(selectedNode, componentType)) {
    parentNode = selectedNode;
  } else if (selectedNode) {
    const selectedParent = findNodeParent(selectedNode.id);

    if (selectedParent && nodeCanAccept(selectedParent, componentType)) {
      parentNode = selectedParent;
      insertIndex = selectedParent.children.findIndex((childNode) => childNode.id === selectedNode.id) + 1;
    }
  }

  if (!parentNode && nodeCanAccept(appState.pageModel, componentType)) {
    parentNode = appState.pageModel;
  }

  if (!parentNode && componentType !== 'section' && nodeCanAccept(appState.pageModel, 'section')) {
    const sectionNode = createNode('section');
    const newNode = createNode(componentType);
    insertNode(sectionNode, newNode);
    insertNode(appState.pageModel, sectionNode);
    appState.selectedNodeId = newNode.id;
    refreshAfterModelEdit();
    scrollSelectedNodeIntoView();
    notifications.show(`Added ${registryEntry.label} in a new section`);
    return;
  }

  if (!parentNode) {
    notifications.show(`Select a container that accepts ${registryEntry.label}`);
    return;
  }

  const newNode = createNode(componentType);
  insertNode(parentNode, newNode, insertIndex);
  appState.selectedNodeId = newNode.id;
  refreshAfterModelEdit();
  scrollSelectedNodeIntoView();
  notifications.show(`Added ${registryEntry.label}`);
}

function addComponentToParent(parentNodeId, componentType) {
  const parentNode = findNode(parentNodeId);
  const registryEntry = componentRegistry[componentType];

  if (!parentNode || !registryEntry || !nodeCanAccept(parentNode, componentType)) {
    notifications.show('Invalid quick add target');
    return;
  }

  const newNode = createNode(componentType);
  insertNode(parentNode, newNode);
  appState.selectedNodeId = newNode.id;
  refreshAfterModelEdit();
  scrollSelectedNodeIntoView();
  notifications.show(`Added ${registryEntry.label}`);
}

function refreshAfterInspectorEdit(sourceElement) {
  const focusSelector = inspectorFocusSelector(sourceElement);
  const selectionRange = inspectorSelectionRange(sourceElement);

  refreshAfterModelEdit();

  if (!focusSelector) {
    return;
  }

  const nextElement = document.querySelector(focusSelector);

  if (!nextElement) {
    return;
  }

  nextElement.focus();

  if (selectionRange && 'setSelectionRange' in nextElement) {
    try {
      nextElement.setSelectionRange(selectionRange.start, selectionRange.end);
    } catch (error) {
      // Non-text inputs, such as color pickers, can be focused but not ranged.
    }
  }
}

function inspectorSelectionRange(element) {
  if (!element || !('selectionStart' in element)) {
    return null;
  }

  try {
    return {
      start: element.selectionStart,
      end: element.selectionEnd
    };
  } catch (error) {
    return null;
  }
}

function inspectorFocusSelector(element) {
  if (!element || !element.dataset) {
    return '';
  }

  const selectors = ['#inspector'];

  ['propKey', 'styleKey', 'arrayKey', 'itemIndex', 'itemField', 'tableKey', 'rowIndex', 'columnIndex'].forEach((key) => {
    if (element.dataset[key] !== undefined) {
      selectors.push(`[data-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}="${cssEscapeValue(element.dataset[key])}"]`);
    }
  });

  return selectors.length > 1 ? selectors.join(' ') : '';
}

function cssEscapeValue(value) {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(value);
  }

  return String(value).replaceAll('\\', '\\\\').replaceAll('"', '\\"');
}

const notifications = {
  timeoutId: null,

  show(message) {
    const notification = document.querySelector('#notification');

    if (!notification) {
      return;
    }

    notification.textContent = message;
    notification.classList.add('is-visible');
    window.clearTimeout(this.timeoutId);
    this.timeoutId = window.setTimeout(() => {
      notification.classList.remove('is-visible');
    }, 2400);
  }
};

function stylesToString(styles = {}) {
  return Object.entries(styles)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}: ${value}`)
    .join('; ');
}

function nodeStylesForPreview(node) {
  const styles = { ...(node.styles || {}) };

  if (appState.previewMode === 'tablet') {
    Object.assign(styles, node.tabletStyles || {});
  }

  if (appState.previewMode === 'mobile') {
    Object.assign(styles, node.tabletStyles || {}, node.mobileStyles || {});
  }

  return styles;
}

function toKebabCase(value) {
  return String(value || '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
}

function normalizeClassName(value) {
  return String(value || '')
    .split(/\s+/)
    .map((className) => className.trim())
    .filter(Boolean)
    .map(escapeHtml)
    .join(' ');
}

function nodeShell(node, classNames, content, options = {}) {
  const variantClass = ['tabs', 'accordion'].includes(node.type)
    ? `builder-variant-${toKebabCase(node.props?.styleVariant || 'soft')}`
    : '';
  const classes = [
    'builder-node',
    `builder-${node.type}`,
    variantClass,
    ...classNames.filter(Boolean),
    normalizeClassName(node.props && node.props.className),
    appState.selectedNodeId === node.id ? 'is-selected' : ''
  ].filter(Boolean);
  const style = stylesToString(nodeStylesForPreview(node));
  const attributes = [
    `class="${classes.join(' ')}"`,
    `data-node-id="${escapeHtml(node.id)}"`,
    'draggable="true"',
    options.dropZone ? `data-drop-zone="${escapeHtml(options.dropZone)}"` : '',
    style ? `style="${escapeHtml(style)}"` : ''
  ].filter(Boolean);

  const quickAdd = options.dropZone && appState.selectedNodeId === node.id ? renderQuickAddMenu(node) : '';

  return `<${options.tag || 'div'} ${attributes.join(' ')}>${quickAdd}${content}</${options.tag || 'div'}>`;
}

function columnTemplateFromProps(node) {
  const ratioText = String(node.props?.ratios || '').trim();

  if (ratioText) {
    return ratioText;
  }

  const count = Math.max(1, Math.min(12, Number(node.props?.columns) || 2));
  return `repeat(${count}, minmax(0, 1fr))`;
}

function applyColumnTemplate(node) {
  if (!node || node.type !== 'columns') {
    return;
  }

  node.styles.gridTemplateColumns = columnTemplateFromProps(node);
}

function editableText(content, attributes = {}) {
  const datasetAttributes = Object.entries(attributes)
    .map(([key, value]) => `${key}="${escapeHtml(value)}"`)
    .join(' ');

  return `<span class="inline-editable" contenteditable="true" spellcheck="true" ${datasetAttributes}>${escapeHtml(content)}</span>`;
}

function renderChildren(node) {
  return (node.children || []).map((childNode) => renderer.renderNode(childNode)).join('');
}

function renderEmptyDropHint(node) {
  return `<div class="builder-empty-drop">Drop components in ${escapeHtml(componentRegistry[node.type]?.label || node.type)}</div>`;
}

function renderQuickAddMenu(node) {
  const allowedChildren = componentRegistry[node.type]?.allowedChildren || [];

  if (!allowedChildren.length) {
    return '';
  }

  const options = allowedChildren.map((type) => {
    const label = componentRegistry[type]?.label || type;
    return `<button type="button" data-quick-add-type="${escapeHtml(type)}">${escapeHtml(label)}</button>`;
  }).join('');

  return `
    <div class="builder-quick-add">
      <button class="builder-quick-add-toggle" type="button" data-quick-add-toggle="true">+ Add</button>
      <div class="builder-quick-add-menu" role="menu">${options}</div>
    </div>
  `;
}

const renderer = {
  renderCanvas() {
    const canvas = document.querySelector('#canvas');

    if (!canvas) {
      return;
    }

    updateCanvasPreviewMode(canvas);
    canvas.classList.toggle('is-empty', !(appState.pageModel.children || []).length);
    canvas.innerHTML = renderChildren(appState.pageModel);
  },

  renderNode(node) {
    const render = this.editRenderers[node.type];

    if (!render) {
      return this.renderUnsupported(node);
    }

    return render.call(this, node);
  },

  renderUnsupported(node) {
    return nodeShell(
      node,
      ['builder-unsupported'],
      `<strong>Unsupported component</strong><span>${escapeHtml(node.type)}</span>`
    );
  },

  editRenderers: {
    section(node) {
      const content = renderChildren(node) || renderEmptyDropHint(node);
      return nodeShell(node, ['builder-drop-capable'], content, { tag: 'section', dropZone: node.id });
    },

    container(node) {
      const content = renderChildren(node) || renderEmptyDropHint(node);
      return nodeShell(node, ['builder-drop-capable'], content, { dropZone: node.id });
    },

    columns(node) {
      applyColumnTemplate(node);
      const count = Math.max(1, Number(node.props.columns) || 2);
      const children = renderChildren(node) || Array.from({ length: count }, (_, index) => (
        `<div class="builder-column-placeholder">Column ${index + 1}</div>`
      )).join('');

      return nodeShell(node, ['builder-drop-capable'], children, { dropZone: node.id });
    },

    sidebarLayout(node) {
      const children = renderChildren(node) || '<div class="builder-sidebar-preview">Sidebar</div><div class="builder-main-preview">Content</div>';
      return nodeShell(node, ['builder-drop-capable'], children, { dropZone: node.id });
    },

    spacer(node) {
      return nodeShell(node, [], '<span class="builder-spacer-label">Spacer</span>');
    },

    heading(node) {
      const level = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(node.props.level) ? node.props.level : 'h2';
      return nodeShell(node, [], editableText(node.props.text || 'Heading', { 'data-inline-prop-key': 'text' }), { tag: level });
    },

    paragraph(node) {
      return nodeShell(node, [], editableText(node.props.text || 'Write a paragraph here.', { 'data-inline-prop-key': 'text' }), { tag: 'p' });
    },

    button(node) {
      return nodeShell(node, [], editableText(node.props.text || 'Button', { 'data-inline-prop-key': 'text' }), { tag: 'a' });
    },

    image(node) {
      const alt = escapeHtml(node.props.alt || '');
      const src = escapeHtml(node.props.src || '');
      return nodeShell(node, [], `<img src="${src}" alt="${alt}">`);
    },

    card(node) {
      return nodeShell(
        node,
        [],
        `<h3>${editableText(node.props.title || 'Card title', { 'data-inline-prop-key': 'title' })}</h3><p>${editableText(node.props.text || 'Card content', { 'data-inline-prop-key': 'text' })}</p>`
      );
    },

    cardList(node) {
      const items = Array.isArray(node.props.items) ? node.props.items : [];
      const cards = items.map((item, index) => (
        `<article class="builder-card-list-item"><h3>${editableText(item.title || 'Card title', { 'data-inline-array-key': 'items', 'data-inline-index': index, 'data-inline-field': 'title' })}</h3><p>${editableText(item.text || '', { 'data-inline-array-key': 'items', 'data-inline-index': index, 'data-inline-field': 'text' })}</p></article>`
      )).join('');

      return nodeShell(node, [], cards || '<div class="builder-empty-drop">No cards yet</div>');
    },

    input(node) {
      return nodeShell(
        node,
        [],
        `<label>${escapeHtml(node.props.label || 'Input')}</label><input type="text" placeholder="${escapeHtml(node.props.placeholder || '')}" readonly tabindex="-1">`
      );
    },

    textarea(node) {
      return nodeShell(
        node,
        [],
        `<label>${escapeHtml(node.props.label || 'Textarea')}</label><textarea placeholder="${escapeHtml(node.props.placeholder || '')}" readonly tabindex="-1"></textarea>`
      );
    },

    checkbox(node) {
      return nodeShell(
        node,
        [],
        `<label class="builder-checkbox-label"><input type="checkbox" tabindex="-1"> <span>${escapeHtml(node.props.label || 'Checkbox')}</span></label>`
      );
    },

    select(node) {
      const options = (Array.isArray(node.props.options) ? node.props.options : []).map((option) => (
        `<option>${escapeHtml(option)}</option>`
      )).join('');

      return nodeShell(
        node,
        [],
        `<label>${escapeHtml(node.props.label || 'Select')}</label><select tabindex="-1">${options}</select>`
      );
    },

    formGroup(node) {
      const content = `<h3>${editableText(node.props.title || 'Form group', { 'data-inline-prop-key': 'title' })}</h3>${renderChildren(node) || renderEmptyDropHint(node)}`;
      return nodeShell(node, ['builder-drop-capable'], content, { tag: 'form', dropZone: node.id });
    },

    tabs(node) {
      const tabs = Array.isArray(node.props.tabs) ? node.props.tabs : [];
      const tabButtons = tabs.map((tab, index) => (
        `<button type="button" class="${index === 0 ? 'is-active' : ''}" tabindex="-1">${editableText(tab.label || `Tab ${index + 1}`, { 'data-inline-array-key': 'tabs', 'data-inline-index': index, 'data-inline-field': 'label' })}</button>`
      )).join('');
      const activeContent = tabs[0]?.content || 'Tab content';

      return nodeShell(
        node,
        [],
        `<div class="builder-tabs-list">${tabButtons}</div><div class="builder-tab-panel">${editableText(activeContent, { 'data-inline-array-key': 'tabs', 'data-inline-index': 0, 'data-inline-field': 'content' })}</div>`
      );
    },

    accordion(node) {
      const items = Array.isArray(node.props.items) ? node.props.items : [];
      const content = items.map((item, index) => (
        `<details ${index === 0 ? 'open' : ''}><summary>${editableText(item.title || `Item ${index + 1}`, { 'data-inline-array-key': 'items', 'data-inline-index': index, 'data-inline-field': 'title' })}</summary><p>${editableText(item.content || '', { 'data-inline-array-key': 'items', 'data-inline-index': index, 'data-inline-field': 'content' })}</p></details>`
      )).join('');

      return nodeShell(node, [], content || '<div class="builder-empty-drop">No accordion items</div>');
    },

    modal(node) {
      return nodeShell(
        node,
        [],
        `<button type="button" tabindex="-1">${editableText(node.props.buttonText || 'Open modal', { 'data-inline-prop-key': 'buttonText' })}</button><div class="builder-modal-preview"><h3>${editableText(node.props.title || 'Modal title', { 'data-inline-prop-key': 'title' })}</h3><p>${editableText(node.props.content || 'Modal content', { 'data-inline-prop-key': 'content' })}</p></div>`
      );
    },

    table(node) {
      const columns = Array.isArray(node.props.columns) ? node.props.columns : [];
      const rows = Array.isArray(node.props.rows) ? node.props.rows : [];
      const headers = columns.map((column) => `<th>${escapeHtml(column)}</th>`).join('');
      const bodyRows = rows.map((row) => (
        `<tr>${columns.map((_, index) => `<td>${escapeHtml(row[index] || '')}</td>`).join('')}</tr>`
      )).join('');

      return nodeShell(node, [], `<table><thead><tr>${headers}</tr></thead><tbody>${bodyRows}</tbody></table>`);
    },

    navbar(node) {
      const links = (Array.isArray(node.props.links) ? node.props.links : []).map((link, index) => (
        `<a href="#">${editableText(link, { 'data-inline-array-key': 'links', 'data-inline-index': index })}</a>`
      )).join('');

      return nodeShell(node, [], `<strong>${editableText(node.props.brand || 'Brand', { 'data-inline-prop-key': 'brand' })}</strong><nav>${links}</nav>`, { tag: 'header' });
    }
  }
};

const exporter = {
  codeByTab: {
    html: () => exporter.generateHtml(),
    css: () => exporter.generateCss(),
    js: () => exporter.generateJs()
  },

  generateHtml() {
    const content = this.renderChildren(appState.pageModel);

    return [
      '<!doctype html>',
      '<html lang="en">',
      '  <head>',
      '    <meta charset="utf-8">',
      '    <meta name="viewport" content="width=device-width, initial-scale=1">',
      '    <title>Exported Page</title>',
      '    <link rel="stylesheet" href="styles.css">',
      '  </head>',
      '  <body>',
      '    <main class="ui-page">',
      content ? this.indent(content, 6) : '      ',
      '    </main>',
      '    <script src="script.js"></script>',
      '  </body>',
      '</html>'
    ].join('\n');
  },

  generateSingleFileHtml() {
    const content = this.renderChildren(appState.pageModel);

    return [
      '<!doctype html>',
      '<html lang="en">',
      '  <head>',
      '    <meta charset="utf-8">',
      '    <meta name="viewport" content="width=device-width, initial-scale=1">',
      '    <title>Exported Page</title>',
      '    <style>',
      this.indent(this.generateCss(), 6),
      '    </style>',
      '  </head>',
      '  <body>',
      '    <main class="ui-page">',
      content ? this.indent(content, 6) : '      ',
      '    </main>',
      '    <script>',
      this.indent(this.generateJs(), 6),
      '    </script>',
      '  </body>',
      '</html>'
    ].join('\n');
  },

  generateCss() {
    const nodes = this.collectNodes(appState.pageModel).filter((node) => node.id !== 'root');
    const nodeRules = nodes
      .filter((node) => stylesToString(node.styles))
      .map((node) => this.rule(`.${this.nodeClass(node)}`, node.styles))
      .join('\n\n');
    const tabletRules = nodes
      .filter((node) => stylesToString(node.tabletStyles))
      .map((node) => this.rule(`.${this.nodeClass(node)}`, node.tabletStyles))
      .join('\n\n');
    const mobileRules = nodes
      .filter((node) => stylesToString(node.mobileStyles))
      .map((node) => this.rule(`.${this.nodeClass(node)}`, node.mobileStyles))
      .join('\n\n');

    return [
      ':root {',
      '  color-scheme: light;',
      '  --ui-bg: #f6f8fb;',
      '  --ui-surface: #ffffff;',
      '  --ui-border: #d0d5dd;',
      '  --ui-text: #101828;',
      '  --ui-muted: #475467;',
      '  --ui-accent: #2563eb;',
      '  --ui-accent-soft: #dbeafe;',
      '  --ui-shadow: 0 18px 40px rgba(16, 24, 40, 0.12);',
      '}',
      '',
      '* {',
      '  box-sizing: border-box;',
      '}',
      '',
      'body {',
      '  margin: 0;',
      '  background: var(--ui-bg);',
      '  color: var(--ui-text);',
      '  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;',
      '  line-height: 1.5;',
      '}',
      '',
      'img {',
      '  max-width: 100%;',
      '  height: auto;',
      '}',
      '',
      'button,',
      'input,',
      'textarea,',
      'select {',
      '  font: inherit;',
      '}',
      '',
      'button,',
      '.ui-button {',
      '  min-height: 40px;',
      '  border: 1px solid var(--ui-border);',
      '  border-radius: 8px;',
      '  background: var(--ui-surface);',
      '  color: var(--ui-text);',
      '  cursor: pointer;',
      '}',
      '',
      '.ui-page {',
      '  min-height: 100vh;',
      '}',
      '',
      '.ui-section {',
      '  display: grid;',
      '  gap: 18px;',
      '}',
      '',
      '.ui-container {',
      '  display: grid;',
      '  gap: 18px;',
      '  margin: 0 auto;',
      '}',
      '',
      '.ui-columns {',
      '  display: grid;',
      '  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));',
      '}',
      '',
      '.ui-columns > .ui-container {',
      '  width: 100%;',
      '  max-width: none !important;',
      '  margin: 0 !important;',
      '  justify-self: stretch;',
      '}',
      '',
      '.ui-sidebar-layout {',
      '  display: grid;',
      '  grid-template-columns: minmax(160px, 0.35fr) minmax(220px, 1fr);',
      '}',
      '',
      '.ui-heading,',
      '.ui-paragraph {',
      '  overflow-wrap: anywhere;',
      '}',
      '',
      '.ui-button {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  width: fit-content;',
      '  text-decoration: none;',
      '  font-weight: 800;',
      '}',
      '',
      '.ui-image img {',
      '  display: block;',
      '  width: 100%;',
      '  border-radius: inherit;',
      '}',
      '',
      '.ui-card h3,',
      '.ui-card-list-item h3,',
      '.ui-form-group h3,',
      '.ui-modal-dialog h3 {',
      '  margin: 0 0 8px;',
      '  font-size: 18px;',
      '  line-height: 1.25;',
      '}',
      '',
      '.ui-card p,',
      '.ui-card-list-item p,',
      '.ui-modal-dialog p {',
      '  margin: 0;',
      '  color: var(--ui-muted);',
      '}',
      '',
      '.ui-card-list {',
      '  display: grid;',
      '  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));',
      '}',
      '',
      '.ui-card-list-item {',
      '  padding: 18px;',
      '  border: 1px solid var(--ui-border);',
      '  border-radius: 8px;',
      '  background: var(--ui-surface);',
      '}',
      '',
      '.ui-form-group {',
      '  display: grid;',
      '  gap: 12px;',
      '}',
      '',
      '.ui-input,',
      '.ui-textarea,',
      '.ui-select {',
      '  display: grid;',
      '  gap: 6px;',
      '}',
      '',
      '.ui-input label,',
      '.ui-textarea label,',
      '.ui-select label,',
      '.ui-checkbox-label {',
      '  font-size: 13px;',
      '  font-weight: 800;',
      '}',
      '',
      '.ui-input input,',
      '.ui-textarea textarea,',
      '.ui-select select {',
      '  width: 100%;',
      '  min-height: 40px;',
      '  padding: 9px 11px;',
      '  border: 1px solid var(--ui-border);',
      '  border-radius: 7px;',
      '  background: var(--ui-surface);',
      '  color: var(--ui-text);',
      '}',
      '',
      '.ui-textarea textarea {',
      '  min-height: 88px;',
      '  resize: vertical;',
      '}',
      '',
      '.ui-checkbox-label {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '}',
      '',
      '.ui-tabs {',
      '  display: grid;',
      '  gap: 14px;',
      '  padding: 4px;',
      '}',
      '',
      '.ui-tabs-list {',
      '  display: inline-flex;',
      '  flex-wrap: wrap;',
      '  gap: 4px;',
      '  width: fit-content;',
      '  max-width: 100%;',
      '  padding: 4px;',
      '  border: 1px solid var(--ui-border);',
      '  border-radius: 999px;',
      '  background: #eef4ff;',
      '}',
      '',
      '.ui-tabs-list button {',
      '  min-height: 34px;',
      '  padding: 0 14px;',
      '  border: 0;',
      '  border-radius: 999px;',
      '  background: transparent;',
      '  color: #41526a;',
      '  box-shadow: none;',
      '}',
      '',
      '.ui-tabs-list button.is-active {',
      '  background: #ffffff;',
      '  color: #1d4ed8;',
      '  box-shadow: 0 8px 18px rgba(37, 99, 235, 0.16);',
      '}',
      '',
      '.ui-tabs.ui-variant-underline .ui-tabs-list {',
      '  width: 100%;',
      '  gap: 18px;',
      '  padding: 0;',
      '  border: 0;',
      '  border-bottom: 1px solid var(--ui-border);',
      '  border-radius: 0;',
      '  background: transparent;',
      '}',
      '',
      '.ui-tabs.ui-variant-underline .ui-tabs-list button {',
      '  min-height: 38px;',
      '  padding: 0 2px;',
      '  border-radius: 0;',
      '  border-bottom: 3px solid transparent;',
      '}',
      '',
      '.ui-tabs.ui-variant-underline .ui-tabs-list button.is-active {',
      '  background: transparent;',
      '  border-bottom-color: var(--ui-accent);',
      '  box-shadow: none;',
      '}',
      '',
      '.ui-tabs.ui-variant-underline .ui-tab-panel {',
      '  border: 0;',
      '  border-radius: 0;',
      '  background: transparent;',
      '  box-shadow: none;',
      '  padding: 14px 0 0;',
      '}',
      '',
      '.ui-tabs.ui-variant-minimal .ui-tabs-list {',
      '  padding: 0;',
      '  border: 0;',
      '  background: transparent;',
      '}',
      '',
      '.ui-tabs.ui-variant-minimal .ui-tabs-list button {',
      '  border: 1px solid var(--ui-border);',
      '  background: #ffffff;',
      '}',
      '',
      '.ui-tabs.ui-variant-minimal .ui-tabs-list button.is-active {',
      '  border-color: var(--ui-text);',
      '  color: var(--ui-text);',
      '  box-shadow: none;',
      '}',
      '',
      '.ui-tabs.ui-variant-minimal .ui-tab-panel {',
      '  border-style: dashed;',
      '  box-shadow: none;',
      '}',
      '',
      '.ui-tab-panel {',
      '  padding: 18px;',
      '  border: 1px solid var(--ui-border);',
      '  border-radius: 10px;',
      '  background: linear-gradient(180deg, #ffffff 0%, #f8fbff 100%);',
      '  box-shadow: 0 10px 24px rgba(16, 24, 40, 0.08);',
      '}',
      '',
      '.ui-accordion {',
      '  display: grid;',
      '  gap: 10px;',
      '}',
      '',
      '.ui-accordion-item + .ui-accordion-item {',
      '  border-top: 0;',
      '}',
      '',
      '.ui-accordion-item {',
      '  overflow: hidden;',
      '  border: 1px solid var(--ui-border);',
      '  border-radius: 10px;',
      '  background: var(--ui-surface);',
      '  box-shadow: 0 8px 20px rgba(16, 24, 40, 0.06);',
      '}',
      '',
      '.ui-accordion-trigger {',
      '  width: 100%;',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 12px;',
      '  padding: 14px 16px;',
      '  border: 0;',
      '  border-radius: 0;',
      '  text-align: left;',
      '  font-weight: 800;',
      '}',
      '',
      '.ui-accordion-trigger::after {',
      '  content: "+";',
      '  display: grid;',
      '  place-items: center;',
      '  width: 24px;',
      '  height: 24px;',
      '  flex: 0 0 auto;',
      '  border-radius: 999px;',
      '  background: var(--ui-accent-soft);',
      '  color: #1d4ed8;',
      '}',
      '',
      '.ui-accordion-trigger.is-active {',
      '  color: #1d4ed8;',
      '}',
      '',
      '.ui-accordion-trigger.is-active::after {',
      '  content: "-";',
      '}',
      '',
      '.ui-accordion-panel {',
      '  padding: 0 16px 16px;',
      '  color: var(--ui-muted);',
      '}',
      '',
      '.ui-accordion-panel p {',
      '  margin: 0;',
      '}',
      '',
      '.ui-accordion.ui-variant-underline {',
      '  gap: 0;',
      '}',
      '',
      '.ui-accordion.ui-variant-underline .ui-accordion-item {',
      '  border-width: 0 0 1px;',
      '  border-radius: 0;',
      '  box-shadow: none;',
      '}',
      '',
      '.ui-accordion.ui-variant-underline .ui-accordion-trigger.is-active {',
      '  color: #1d4ed8;',
      '}',
      '',
      '.ui-accordion.ui-variant-minimal {',
      '  gap: 6px;',
      '}',
      '',
      '.ui-accordion.ui-variant-minimal .ui-accordion-item {',
      '  border: 1px dashed var(--ui-border);',
      '  box-shadow: none;',
      '}',
      '',
      '.ui-accordion.ui-variant-minimal .ui-accordion-trigger::after {',
      '  background: transparent;',
      '}',
      '',
      '.ui-modal {',
      '  display: grid;',
      '  justify-items: start;',
      '  gap: 12px;',
      '}',
      '',
      '.ui-modal-backdrop {',
      '  position: fixed;',
      '  inset: 0;',
      '  display: grid;',
      '  place-items: center;',
      '  padding: 24px;',
      '  background: rgba(16, 24, 40, 0.5);',
      '  z-index: 20;',
      '}',
      '',
      '.ui-modal-backdrop[hidden],',
      '.ui-tab-panel[hidden],',
      '.ui-accordion-panel[hidden] {',
      '  display: none;',
      '}',
      '',
      '.ui-modal-dialog {',
      '  width: min(100%, 520px);',
      '  padding: 22px;',
      '  border-radius: 8px;',
      '  background: var(--ui-surface);',
      '  box-shadow: var(--ui-shadow);',
      '}',
      '',
      '.ui-modal-close {',
      '  margin-top: 16px;',
      '  padding: 0 12px;',
      '}',
      '',
      '.ui-table {',
      '  overflow: auto;',
      '}',
      '',
      '.ui-table table {',
      '  width: 100%;',
      '  border-collapse: collapse;',
      '  background: var(--ui-surface);',
      '}',
      '',
      '.ui-table th,',
      '.ui-table td {',
      '  padding: 11px 12px;',
      '  border: 1px solid var(--ui-border);',
      '  text-align: left;',
      '}',
      '',
      '.ui-table th {',
      '  background: #f8fafc;',
      '  font-size: 13px;',
      '}',
      '',
      '.ui-navbar {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 18px;',
      '  border-radius: 8px;',
      '}',
      '',
      '.ui-navbar strong {',
      '  font-size: 18px;',
      '}',
      '',
      '.ui-navbar nav {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  gap: 12px;',
      '}',
      '',
      '.ui-navbar a {',
      '  color: inherit;',
      '  text-decoration: none;',
      '  font-weight: 800;',
      '}',
      '',
      '@media (max-width: 760px) {',
      '  .ui-sidebar-layout {',
      '    grid-template-columns: 1fr;',
      '  }',
      '',
      '  .ui-navbar {',
      '    align-items: flex-start;',
      '    flex-direction: column;',
      '  }',
      '}',
      nodeRules ? `\n${nodeRules}` : '',
      tabletRules ? `\n@media (max-width: 900px) {\n${this.indent(tabletRules, 2)}\n}` : '',
      mobileRules ? `\n@media (max-width: 560px) {\n${this.indent(mobileRules, 2)}\n}` : ''
    ].join('\n').trimEnd();
  },

  generateJs() {
    return [
      "document.addEventListener('DOMContentLoaded', () => {",
      "  document.querySelectorAll('.ui-tabs').forEach((tabs) => {",
      "    const buttons = Array.from(tabs.querySelectorAll('[data-tab-index]'));",
      "    const panels = Array.from(tabs.querySelectorAll('.ui-tab-panel'));",
      '',
      "    buttons.forEach((button) => {",
      "      button.addEventListener('click', () => {",
      "        const index = button.dataset.tabIndex;",
      '',
      "        buttons.forEach((item) => {",
      "          const active = item.dataset.tabIndex === index;",
      "          item.classList.toggle('is-active', active);",
      "          item.setAttribute('aria-selected', active ? 'true' : 'false');",
      '        });',
      '',
      "        panels.forEach((panel) => {",
      "          panel.hidden = panel.dataset.tabPanel !== index;",
      '        });',
      '      });',
      '    });',
      '  });',
      '',
      "  document.querySelectorAll('.ui-accordion').forEach((accordion) => {",
      "    accordion.querySelectorAll('.ui-accordion-trigger').forEach((trigger) => {",
      "      trigger.addEventListener('click', () => {",
      "        const panel = trigger.nextElementSibling;",
      "        const expanded = trigger.getAttribute('aria-expanded') === 'true';",
      "        trigger.setAttribute('aria-expanded', expanded ? 'false' : 'true');",
      "        trigger.classList.toggle('is-active', !expanded);",
      '',
      "        if (panel) {",
      "          panel.hidden = expanded;",
      '        }',
      '      });',
      '    });',
      '  });',
      '',
      "  document.querySelectorAll('.ui-modal').forEach((modal) => {",
      "    const openButton = modal.querySelector('[data-modal-open]');",
      "    const backdrop = modal.querySelector('.ui-modal-backdrop');",
      "    const closeButtons = modal.querySelectorAll('[data-modal-close]');",
      '',
      "    const closeModal = () => {",
      "      if (backdrop) {",
      "        backdrop.hidden = true;",
      '      }',
      '    };',
      '',
      "    if (openButton) {",
      "      openButton.addEventListener('click', () => {",
      "        if (backdrop) {",
      "          backdrop.hidden = false;",
      '        }',
      '      });',
      '    }',
      '',
      "    closeButtons.forEach((button) => button.addEventListener('click', closeModal));",
      '',
      "    if (backdrop) {",
      "      backdrop.addEventListener('click', (event) => {",
      "        if (event.target === backdrop) {",
      "          closeModal();",
      '        }',
      '      });',
      '    }',
      '  });',
      '});'
    ].join('\n');
  },

  renderCodePanel() {
    const codeOutput = document.querySelector('#codeOutput');

    if (!codeOutput) {
      return;
    }

    if (!this.codeByTab[appState.activeCodeTab]) {
      appState.activeCodeTab = 'html';
    }

    codeOutput.textContent = this.codeByTab[appState.activeCodeTab]();
    document.querySelectorAll('.code-tab').forEach((button) => {
      const isActive = button.dataset.codeTab === appState.activeCodeTab;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
  },

  copyActiveCode() {
    const code = this.codeByTab[appState.activeCodeTab]?.() || this.generateHtml();

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(code)
        .then(() => notifications.show('Code copied'))
        .catch(() => this.copyWithTextareaFallback(code));
      return;
    }

    this.copyWithTextareaFallback(code);
  },

  copyWithTextareaFallback(code) {
    const textarea = document.createElement('textarea');
    textarea.value = code;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    document.body.append(textarea);
    textarea.select();

    let copied = false;

    try {
      copied = document.execCommand('copy');
    } catch (error) {
      copied = false;
    }

    textarea.remove();
    notifications.show(copied ? 'Code copied' : 'Copy failed');
  },

  download(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notifications.show(`Downloaded ${filename}`);
  },

  downloadHtml() {
    this.download('index.html', this.generateHtml(), 'text/html;charset=utf-8');
  },

  downloadSingleHtml() {
    this.download('index.html', this.generateSingleFileHtml(), 'text/html;charset=utf-8');
  },

  downloadCss() {
    this.download('styles.css', this.generateCss(), 'text/css;charset=utf-8');
  },

  downloadJs() {
    this.download('script.js', this.generateJs(), 'text/javascript;charset=utf-8');
  },

  downloadZip() {
    const files = [
      { name: 'index.html', content: this.generateHtml() },
      { name: 'styles.css', content: this.generateCss() },
      { name: 'script.js', content: this.generateJs() }
    ];
    const blob = this.createZipBlob(files);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ui-builder-export.zip';
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notifications.show('Downloaded ui-builder-export.zip');
  },

  openPreviewWindow() {
    const blob = new Blob([this.generateSingleFileHtml()], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const previewWindow = window.open(url, '_blank', 'noopener,noreferrer');

    if (!previewWindow) {
      URL.revokeObjectURL(url);
      notifications.show('Preview window was blocked');
      return;
    }

    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    notifications.show('Preview opened');
  },

  createZipBlob(files) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    files.forEach((file) => {
      const nameBytes = encoder.encode(file.name);
      const contentBytes = encoder.encode(file.content);
      const crc = this.crc32(contentBytes);
      const localHeader = this.zipHeader([
        0x04034b50,
        20,
        0,
        0,
        0,
        0,
        crc,
        contentBytes.length,
        contentBytes.length,
        nameBytes.length,
        0
      ], [4, 2, 2, 2, 2, 2, 4, 4, 4, 2, 2]);
      const centralHeader = this.zipHeader([
        0x02014b50,
        20,
        20,
        0,
        0,
        0,
        0,
        crc,
        contentBytes.length,
        contentBytes.length,
        nameBytes.length,
        0,
        0,
        0,
        0,
        0,
        offset
      ], [4, 2, 2, 2, 2, 2, 2, 4, 4, 4, 2, 2, 2, 2, 2, 4, 4]);

      localParts.push(localHeader, nameBytes, contentBytes);
      centralParts.push(centralHeader, nameBytes);
      offset += localHeader.length + nameBytes.length + contentBytes.length;
    });

    const centralSize = centralParts.reduce((total, part) => total + part.length, 0);
    const endRecord = this.zipHeader([
      0x06054b50,
      0,
      0,
      files.length,
      files.length,
      centralSize,
      offset,
      0
    ], [4, 2, 2, 2, 2, 4, 4, 2]);

    return new Blob([...localParts, ...centralParts, endRecord], { type: 'application/zip' });
  },

  zipHeader(values, byteSizes) {
    const size = byteSizes.reduce((total, byteSize) => total + byteSize, 0);
    const bytes = new Uint8Array(size);
    const view = new DataView(bytes.buffer);
    let cursor = 0;

    values.forEach((value, index) => {
      const byteSize = byteSizes[index];

      if (byteSize === 2) {
        view.setUint16(cursor, value, true);
      } else {
        view.setUint32(cursor, value, true);
      }

      cursor += byteSize;
    });

    return bytes;
  },

  crc32(bytes) {
    if (!this.crcTable) {
      this.crcTable = Array.from({ length: 256 }, (_, index) => {
        let value = index;

        for (let bit = 0; bit < 8; bit += 1) {
          value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
        }

        return value >>> 0;
      });
    }

    let crc = 0xffffffff;
    bytes.forEach((byte) => {
      crc = this.crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
    });

    return (crc ^ 0xffffffff) >>> 0;
  },

  renderChildren(node) {
    return (node.children || []).map((childNode) => this.renderNode(childNode)).join('\n');
  },

  renderNode(node) {
    const render = this.renderers[node.type];
    return render ? render.call(this, node) : '';
  },

  nodeClass(node) {
    return `node-${toKebabCase(node.id) || 'item'}`;
  },

  typeClass(node) {
    return `ui-${toKebabCase(node.type) || 'component'}`;
  },

  classAttribute(node, extraClasses = []) {
    const variantClass = ['tabs', 'accordion'].includes(node.type)
      ? `ui-variant-${toKebabCase(node.props?.styleVariant || 'soft')}`
      : '';
    const classes = [
      'ui-node',
      this.typeClass(node),
      this.nodeClass(node),
      variantClass,
      ...extraClasses,
      normalizeClassName(node.props && node.props.className)
    ].filter(Boolean);

    return `class="${classes.join(' ')}"`;
  },

  shell(node, extraClasses, content, options = {}) {
    const tag = options.tag || 'div';
    return `<${tag} ${this.classAttribute(node, extraClasses)}>${content}</${tag}>`;
  },

  indent(content, spaces) {
    const padding = ' '.repeat(spaces);
    return String(content).split('\n').map((line) => `${padding}${line}`).join('\n');
  },

  rule(selector, styles) {
    const declarations = Object.entries(styles || {})
      .filter(([, value]) => value !== undefined && value !== null && value !== '')
      .map(([key, value]) => `  ${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}: ${value};`)
      .join('\n');

    return `${selector} {\n${declarations}\n}`;
  },

  collectNodes(node) {
    return [node, ...(node.children || []).flatMap((childNode) => this.collectNodes(childNode))];
  },

  renderers: {
    section(node) {
      return this.shell(node, [], this.renderChildren(node), { tag: 'section' });
    },

    container(node) {
      return this.shell(node, [], this.renderChildren(node));
    },

    columns(node) {
      applyColumnTemplate(node);
      return this.shell(node, [], this.renderChildren(node));
    },

    sidebarLayout(node) {
      return this.shell(node, [], this.renderChildren(node));
    },

    spacer(node) {
      return this.shell(node, [], '');
    },

    heading(node) {
      const level = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(node.props.level) ? node.props.level : 'h2';
      return this.shell(node, [], escapeHtml(node.props.text || 'Heading'), { tag: level });
    },

    paragraph(node) {
      return this.shell(node, [], escapeHtml(node.props.text || 'Write a paragraph here.'), { tag: 'p' });
    },

    button(node) {
      const href = escapeHtml(node.props.href || '#');
      return `<a ${this.classAttribute(node)} href="${href}">${escapeHtml(node.props.text || 'Button')}</a>`;
    },

    image(node) {
      const alt = escapeHtml(node.props.alt || '');
      const src = escapeHtml(node.props.src || '');
      return this.shell(node, [], `<img src="${src}" alt="${alt}">`);
    },

    card(node) {
      return this.shell(node, [], `<h3>${escapeHtml(node.props.title || 'Card title')}</h3><p>${escapeHtml(node.props.text || 'Card content')}</p>`, { tag: 'article' });
    },

    cardList(node) {
      const items = Array.isArray(node.props.items) ? node.props.items : [];
      const cards = items.map((item) => (
        `<article class="ui-card-list-item"><h3>${escapeHtml(item.title || 'Card title')}</h3><p>${escapeHtml(item.text || '')}</p></article>`
      )).join('\n');

      return this.shell(node, [], cards);
    },

    input(node) {
      return this.shell(node, [], `<label>${escapeHtml(node.props.label || 'Input')}</label><input type="text" placeholder="${escapeHtml(node.props.placeholder || '')}">`);
    },

    textarea(node) {
      return this.shell(node, [], `<label>${escapeHtml(node.props.label || 'Textarea')}</label><textarea placeholder="${escapeHtml(node.props.placeholder || '')}"></textarea>`);
    },

    checkbox(node) {
      return this.shell(node, [], `<label class="ui-checkbox-label"><input type="checkbox"> <span>${escapeHtml(node.props.label || 'Checkbox')}</span></label>`);
    },

    select(node) {
      const options = (Array.isArray(node.props.options) ? node.props.options : []).map((option) => (
        `<option>${escapeHtml(option)}</option>`
      )).join('');

      return this.shell(node, [], `<label>${escapeHtml(node.props.label || 'Select')}</label><select>${options}</select>`);
    },

    formGroup(node) {
      return this.shell(node, [], `<h3>${escapeHtml(node.props.title || 'Form group')}</h3>\n${this.renderChildren(node)}`, { tag: 'form' });
    },

    tabs(node) {
      const tabs = Array.isArray(node.props.tabs) ? node.props.tabs : [];
      const buttons = tabs.map((tab, index) => (
        `<button type="button" class="${index === 0 ? 'is-active' : ''}" data-tab-index="${index}" role="tab" aria-selected="${index === 0 ? 'true' : 'false'}">${escapeHtml(tab.label || `Tab ${index + 1}`)}</button>`
      )).join('\n');
      const panels = tabs.map((tab, index) => (
        `<div class="ui-tab-panel" data-tab-panel="${index}" role="tabpanel" ${index === 0 ? '' : 'hidden'}>${escapeHtml(tab.content || '')}</div>`
      )).join('\n');

      return this.shell(node, [], `<div class="ui-tabs-list" role="tablist">\n${buttons}\n</div>\n${panels}`);
    },

    accordion(node) {
      const items = Array.isArray(node.props.items) ? node.props.items : [];
      const content = items.map((item, index) => (
        `<div class="ui-accordion-item"><button type="button" class="ui-accordion-trigger ${index === 0 ? 'is-active' : ''}" aria-expanded="${index === 0 ? 'true' : 'false'}">${escapeHtml(item.title || `Item ${index + 1}`)}</button><div class="ui-accordion-panel" ${index === 0 ? '' : 'hidden'}><p>${escapeHtml(item.content || '')}</p></div></div>`
      )).join('\n');

      return this.shell(node, [], content);
    },

    modal(node) {
      return this.shell(
        node,
        [],
        `<button type="button" data-modal-open>${escapeHtml(node.props.buttonText || 'Open modal')}</button><div class="ui-modal-backdrop" hidden><div class="ui-modal-dialog" role="dialog" aria-modal="true"><h3>${escapeHtml(node.props.title || 'Modal title')}</h3><p>${escapeHtml(node.props.content || 'Modal content')}</p><button class="ui-modal-close" type="button" data-modal-close>Close</button></div></div>`
      );
    },

    table(node) {
      const columns = Array.isArray(node.props.columns) ? node.props.columns : [];
      const rows = Array.isArray(node.props.rows) ? node.props.rows : [];
      const headers = columns.map((column) => `<th>${escapeHtml(column)}</th>`).join('');
      const bodyRows = rows.map((row) => (
        `<tr>${columns.map((_, index) => `<td>${escapeHtml(row[index] || '')}</td>`).join('')}</tr>`
      )).join('\n');

      return this.shell(node, [], `<table><thead><tr>${headers}</tr></thead><tbody>${bodyRows}</tbody></table>`);
    },

    navbar(node) {
      const links = (Array.isArray(node.props.links) ? node.props.links : []).map((link) => (
        `<a href="#">${escapeHtml(link)}</a>`
      )).join('');

      return this.shell(node, [], `<strong>${escapeHtml(node.props.brand || 'Brand')}</strong><nav>${links}</nav>`, { tag: 'header' });
    }
  }
};

function inspectorInput(label, value, attributes = {}, options = {}) {
  const inputAttributes = {
    ...attributes,
    ...(options.min !== undefined ? { min: options.min } : {}),
    ...(options.max !== undefined ? { max: options.max } : {}),
    ...(options.step !== undefined ? { step: options.step } : {})
  };
  const attrString = Object.entries(inputAttributes)
    .map(([key, attrValue]) => `${key}="${escapeHtml(attrValue)}"`)
    .join(' ');
  const tag = options.multiline ? 'textarea' : 'input';
  const type = options.type || 'text';
  const input = tag === 'textarea'
    ? `<textarea ${attrString}>${escapeHtml(value || '')}</textarea>`
    : `<input type="${escapeHtml(type)}" value="${escapeHtml(value || '')}" ${attrString}>`;

  return `<label class="inspector-field"><span>${escapeHtml(label)}</span>${input}</label>`;
}

function inspectorSelect(label, value, attributes = {}, choices = []) {
  const attrString = Object.entries(attributes)
    .map(([key, attrValue]) => `${key}="${escapeHtml(attrValue)}"`)
    .join(' ');
  const options = choices.map((choice) => (
    `<option value="${escapeHtml(choice.value)}" ${choice.value === value ? 'selected' : ''}>${escapeHtml(choice.label)}</option>`
  )).join('');

  return `<label class="inspector-field"><span>${escapeHtml(label)}</span><select ${attrString}>${options}</select></label>`;
}

function inspectorSection(title, content) {
  if (!content) {
    return '';
  }

  return `<section class="inspector-section"><h4>${escapeHtml(title)}</h4>${content}</section>`;
}

function colorInputValue(value, fallback = '#ffffff') {
  return /^#[0-9a-f]{6}$/i.test(String(value || '')) ? value : fallback;
}

function renderResponsiveStyleControls(node) {
  const tabletStyles = node.tabletStyles || {};
  const mobileStyles = node.mobileStyles || {};
  const responsiveFields = (breakpoint, styles) => [
    inspectorInput('Padding', styles.padding || '', { 'data-responsive-breakpoint': breakpoint, 'data-responsive-style-key': 'padding' }),
    inspectorInput('Gap', styles.gap || '', { 'data-responsive-breakpoint': breakpoint, 'data-responsive-style-key': 'gap' }),
    inspectorSelect('Align items', styles.alignItems || '', { 'data-responsive-breakpoint': breakpoint, 'data-responsive-style-key': 'alignItems' }, [
      { value: '', label: 'Default' },
      { value: 'stretch', label: 'Stretch' },
      { value: 'start', label: 'Start' },
      { value: 'center', label: 'Center' },
      { value: 'end', label: 'End' }
    ]),
    inspectorSelect('Justify content', styles.justifyContent || '', { 'data-responsive-breakpoint': breakpoint, 'data-responsive-style-key': 'justifyContent' }, [
      { value: '', label: 'Default' },
      { value: 'start', label: 'Start' },
      { value: 'center', label: 'Center' },
      { value: 'end', label: 'End' },
      { value: 'space-between', label: 'Space between' },
      { value: 'space-around', label: 'Space around' }
    ])
  ].join('');

  return inspectorSection('Responsive', [
    `<div class="inspector-repeat-group"><h5>Tablet</h5>${responsiveFields('tablet', tabletStyles)}</div>`,
    `<div class="inspector-repeat-group"><h5>Mobile</h5>${responsiveFields('mobile', mobileStyles)}</div>`
  ].join(''));
}

function renderPaddingPresetControls(node) {
  if (!['section', 'container'].includes(node.type)) {
    return '';
  }

  const presets = [
    { label: 'None', value: '0' },
    { label: 'Compact', value: '16px' },
    { label: 'Comfort', value: '32px' },
    { label: 'Spacious', value: '56px' }
  ];
  const buttons = presets.map((preset) => (
    `<button type="button" data-padding-preset="${escapeHtml(preset.value)}">${escapeHtml(preset.label)}</button>`
  )).join('');

  return inspectorSection('Padding Presets', `<div class="inspector-preset-row">${buttons}</div>`);
}

function renderCommonInspectorControls(node) {
  return inspectorSection('Common', [
    inspectorInput('Class name', node.props.className || '', { 'data-prop-key': 'className' }),
    inspectorSelect('Layout mode', node.styles.display || '', { 'data-style-key': 'display' }, [
      { value: '', label: 'Default' },
      { value: 'block', label: 'Block' },
      { value: 'grid', label: 'Grid' },
      { value: 'flex', label: 'Flex' }
    ]),
    inspectorInput('Margin', node.styles.margin || '', { 'data-style-key': 'margin' }),
    inspectorInput('Padding', node.styles.padding || '', { 'data-style-key': 'padding' }),
    inspectorInput('Width', node.styles.width || '', { 'data-style-key': 'width' }),
    inspectorInput('Height', node.styles.height || '', { 'data-style-key': 'height' }),
    inspectorInput('Min height', node.styles.minHeight || '', { 'data-style-key': 'minHeight' }),
    inspectorInput('Max height', node.styles.maxHeight || '', { 'data-style-key': 'maxHeight' }),
    inspectorInput('Gap', node.styles.gap || '', { 'data-style-key': 'gap' }),
    inspectorInput('Background', colorInputValue(node.styles.backgroundColor), { 'data-style-key': 'backgroundColor' }, { type: 'color' }),
    inspectorInput('Text color', colorInputValue(node.styles.color, '#101828'), { 'data-style-key': 'color' }, { type: 'color' }),
    inspectorInput('Border', node.styles.border || '', { 'data-style-key': 'border' }),
    inspectorInput('Border radius', node.styles.borderRadius || '', { 'data-style-key': 'borderRadius' }),
    inspectorSelect('Alignment', node.styles.textAlign || '', { 'data-style-key': 'textAlign' }, [
      { value: '', label: 'Default' },
      { value: 'left', label: 'Left' },
      { value: 'center', label: 'Center' },
      { value: 'right', label: 'Right' },
      { value: 'justify', label: 'Justify' }
    ]),
    inspectorSelect('Align items', node.styles.alignItems || '', { 'data-style-key': 'alignItems' }, [
      { value: '', label: 'Default' },
      { value: 'stretch', label: 'Stretch' },
      { value: 'start', label: 'Start' },
      { value: 'center', label: 'Center' },
      { value: 'end', label: 'End' }
    ]),
    inspectorSelect('Justify content', node.styles.justifyContent || '', { 'data-style-key': 'justifyContent' }, [
      { value: '', label: 'Default' },
      { value: 'start', label: 'Start' },
      { value: 'center', label: 'Center' },
      { value: 'end', label: 'End' },
      { value: 'space-between', label: 'Space between' },
      { value: 'space-around', label: 'Space around' }
    ])
  ].join(''));
}

function arrayDefaultItem(node, arrayKey) {
  if (arrayKey === 'tabs') {
    return { label: `Tab ${(node.props.tabs || []).length + 1}`, content: 'Tab content' };
  }

  if (arrayKey === 'items' && node.type === 'accordion') {
    return { title: `Item ${(node.props.items || []).length + 1}`, content: 'Accordion content' };
  }

  if (arrayKey === 'items') {
    return { title: 'Card title', text: 'Card content' };
  }

  if (arrayKey === 'links') {
    return `Link ${(node.props.links || []).length + 1}`;
  }

  if (arrayKey === 'options') {
    return `Option ${(node.props.options || []).length + 1}`;
  }

  return '';
}

function renderObjectArrayControls(title, arrayKey, items, fields) {
  const rows = (Array.isArray(items) ? items : []).map((item, index) => {
    const controls = fields.map((field) => inspectorInput(
      field.label,
      item[field.key] || '',
      { 'data-array-key': arrayKey, 'data-item-index': index, 'data-item-field': field.key },
      { multiline: field.multiline }
    )).join('');

    return `<div class="inspector-repeat-item"><div class="inspector-repeat-header"><strong>${escapeHtml(title)} ${index + 1}</strong><button type="button" data-inspector-action="array-remove" data-array-key="${escapeHtml(arrayKey)}" data-item-index="${index}">Remove</button></div>${controls}</div>`;
  }).join('');

  return inspectorSection(title, `${rows}<button class="inspector-add" type="button" data-inspector-action="array-add" data-array-key="${escapeHtml(arrayKey)}">Add ${escapeHtml(title)}</button>`);
}

function renderStringArrayControls(title, arrayKey, items) {
  const rows = (Array.isArray(items) ? items : []).map((item, index) => (
    `<div class="inspector-repeat-row">${inspectorInput(`${title} ${index + 1}`, item || '', { 'data-array-key': arrayKey, 'data-item-index': index })}<button type="button" data-inspector-action="array-remove" data-array-key="${escapeHtml(arrayKey)}" data-item-index="${index}">Remove</button></div>`
  )).join('');

  return inspectorSection(title, `${rows}<button class="inspector-add" type="button" data-inspector-action="array-add" data-array-key="${escapeHtml(arrayKey)}">Add ${escapeHtml(title)}</button>`);
}

function renderTableControls(node) {
  const columns = Array.isArray(node.props.columns) && node.props.columns.length ? node.props.columns : ['Column 1'];
  const rows = Array.isArray(node.props.rows) && node.props.rows.length ? node.props.rows : [['']];
  const columnControls = columns.map((column, index) => (
    `<div class="inspector-repeat-row">${inspectorInput(`Column ${index + 1}`, column || '', { 'data-table-key': 'column', 'data-column-index': index })}<button type="button" data-inspector-action="table-remove-column" data-column-index="${index}">Remove</button></div>`
  )).join('');
  const rowControls = rows.map((row, rowIndex) => {
    const cells = columns.map((_, columnIndex) => inspectorInput(
      `Cell ${columnIndex + 1}`,
      row[columnIndex] || '',
      { 'data-table-key': 'cell', 'data-row-index': rowIndex, 'data-column-index': columnIndex }
    )).join('');

    return `<div class="inspector-repeat-item"><div class="inspector-repeat-header"><strong>Row ${rowIndex + 1}</strong><button type="button" data-inspector-action="table-remove-row" data-row-index="${rowIndex}">Remove</button></div>${cells}</div>`;
  }).join('');

  return inspectorSection(
    'Table',
    `<div class="inspector-repeat-group"><h5>Columns</h5>${columnControls}<button class="inspector-add" type="button" data-inspector-action="table-add-column">Add Column</button></div><div class="inspector-repeat-group"><h5>Rows</h5>${rowControls}<button class="inspector-add" type="button" data-inspector-action="table-add-row">Add Row</button></div>`
  );
}

function renderComponentInspectorControls(node) {
  switch (node.type) {
    case 'heading':
      return inspectorSection('Heading', [
        inspectorSelect('Level', node.props.level || 'h2', { 'data-prop-key': 'level' }, ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].map((level) => ({ value: level, label: level.toUpperCase() }))),
        inspectorInput('Text', node.props.text || '', { 'data-prop-key': 'text' }, { multiline: true })
      ].join(''));
    case 'paragraph':
      return inspectorSection('Paragraph', inspectorInput('Text', node.props.text || '', { 'data-prop-key': 'text' }, { multiline: true }));
    case 'button':
      return inspectorSection('Button', [
        inspectorInput('Text', node.props.text || '', { 'data-prop-key': 'text' }),
        inspectorInput('Href', node.props.href || '', { 'data-prop-key': 'href' })
      ].join(''));
    case 'image':
      return inspectorSection('Image', [
        inspectorInput('Source', node.props.src || '', { 'data-prop-key': 'src' }),
        inspectorInput('Alt text', node.props.alt || '', { 'data-prop-key': 'alt' })
      ].join(''));
    case 'input':
    case 'textarea':
      return inspectorSection('Form Field', [
        inspectorInput('Label', node.props.label || '', { 'data-prop-key': 'label' }),
        inspectorInput('Placeholder', node.props.placeholder || '', { 'data-prop-key': 'placeholder' })
      ].join(''));
    case 'checkbox':
      return inspectorSection('Checkbox', inspectorInput('Label', node.props.label || '', { 'data-prop-key': 'label' }));
    case 'select':
      return inspectorSection('Select', inspectorInput('Label', node.props.label || '', { 'data-prop-key': 'label' })) +
        renderStringArrayControls('Option', 'options', node.props.options);
    case 'formGroup':
      return inspectorSection('Form Group', inspectorInput('Title', node.props.title || '', { 'data-prop-key': 'title' }));
    case 'columns':
      return inspectorSection('Columns', [
        inspectorInput('Column count', node.props.columns || 2, { 'data-prop-key': 'columns' }, { type: 'number', min: '1', max: '12' }),
        inspectorInput('Ratios', node.props.ratios || '', { 'data-prop-key': 'ratios' })
      ].join(''));
    case 'tabs':
      return inspectorSection('Tabs Style', inspectorSelect('Preset', node.props.styleVariant || 'soft', { 'data-prop-key': 'styleVariant' }, [
        { value: 'soft', label: 'Soft pills' },
        { value: 'underline', label: 'Underline' },
        { value: 'minimal', label: 'Minimal' }
      ])) +
      renderObjectArrayControls('Tab', 'tabs', node.props.tabs, [
        { key: 'label', label: 'Label' },
        { key: 'content', label: 'Content', multiline: true }
      ]);
    case 'accordion':
      return inspectorSection('Accordion Style', inspectorSelect('Preset', node.props.styleVariant || 'soft', { 'data-prop-key': 'styleVariant' }, [
        { value: 'soft', label: 'Soft cards' },
        { value: 'underline', label: 'Dividers' },
        { value: 'minimal', label: 'Minimal' }
      ])) +
      renderObjectArrayControls('Accordion Item', 'items', node.props.items, [
        { key: 'title', label: 'Title' },
        { key: 'content', label: 'Content', multiline: true }
      ]);
    case 'table':
      return renderTableControls(node);
    case 'navbar':
      return inspectorSection('Navbar', inspectorInput('Brand', node.props.brand || '', { 'data-prop-key': 'brand' })) +
        renderStringArrayControls('Link', 'links', node.props.links);
    case 'modal':
      return inspectorSection('Modal', [
        inspectorInput('Button text', node.props.buttonText || '', { 'data-prop-key': 'buttonText' }),
        inspectorInput('Title', node.props.title || '', { 'data-prop-key': 'title' }),
        inspectorInput('Content', node.props.content || '', { 'data-prop-key': 'content' }, { multiline: true })
      ].join(''));
    case 'card':
      return inspectorSection('Card', [
        inspectorInput('Title', node.props.title || '', { 'data-prop-key': 'title' }),
        inspectorInput('Text', node.props.text || '', { 'data-prop-key': 'text' }, { multiline: true })
      ].join(''));
    case 'cardList':
      return renderObjectArrayControls('Card', 'items', node.props.items, [
        { key: 'title', label: 'Title' },
        { key: 'text', label: 'Text', multiline: true }
      ]);
    default:
      return '';
  }
}

function renderInspector() {
  const inspector = document.querySelector('#inspector');

  if (!inspector) {
    return;
  }

  const selectedNode = appState.selectedNodeId ? findNode(appState.selectedNodeId) : null;

  if (!selectedNode) {
    inspector.className = 'inspector empty-state';
    inspector.textContent = 'Select a component to edit it.';
    return;
  }

  const registryEntry = componentRegistry[selectedNode.type];
  inspector.className = 'inspector inspector-editor';
  inspector.innerHTML = `
    <div class="inspector-summary">
      <p class="inspector-kicker">Selected</p>
      ${renderSelectedBreadcrumb(selectedNode)}
      <h3>${escapeHtml(registryEntry?.label || selectedNode.type)}</h3>
      <dl>
        <dt>ID</dt>
        <dd>${escapeHtml(selectedNode.id)}</dd>
        <dt>Type</dt>
        <dd>${escapeHtml(selectedNode.type)}</dd>
        <dt>Children</dt>
        <dd>${(selectedNode.children || []).length}</dd>
      </dl>
    </div>
    ${renderCommonInspectorControls(selectedNode)}
    ${renderPaddingPresetControls(selectedNode)}
    ${renderResponsiveStyleControls(selectedNode)}
    ${renderComponentInspectorControls(selectedNode)}
  `;
}

function renderSelectedBreadcrumb(node) {
  const trail = [];
  let currentNode = node;

  while (currentNode) {
    const label = currentNode.id === 'root'
      ? 'Page'
      : componentRegistry[currentNode.type]?.label || currentNode.type;
    trail.unshift(label);
    currentNode = findNodeParent(currentNode.id);
  }

  if (trail[0] !== 'Page') {
    trail.unshift('Page');
  }

  return `<nav class="inspector-breadcrumb" aria-label="Selected element path">${trail.map((label) => `<span>${escapeHtml(label)}</span>`).join('')}</nav>`;
}

function selectedEditableNode() {
  return appState.selectedNodeId ? findNode(appState.selectedNodeId) : null;
}

function normalizeTableShape(node) {
  if (!Array.isArray(node.props.columns) || !node.props.columns.length) {
    node.props.columns = ['Column 1'];
  }

  if (!Array.isArray(node.props.rows) || !node.props.rows.length) {
    node.props.rows = [Array.from({ length: node.props.columns.length }, () => '')];
  }

  node.props.rows = node.props.rows.map((row) => {
    const normalizedRow = Array.isArray(row) ? row.slice(0, node.props.columns.length) : [];

    while (normalizedRow.length < node.props.columns.length) {
      normalizedRow.push('');
    }

    return normalizedRow;
  });
}

function updateInspectorValue(target) {
  const node = selectedEditableNode();

  if (!node) {
    return false;
  }

  if (target.dataset.propKey) {
    const propKey = target.dataset.propKey;
    node.props[propKey] = propKey === 'columns'
      ? Math.max(1, Math.min(12, Number(target.value) || 1))
      : target.value;

    if (node.type === 'columns' && (propKey === 'columns' || propKey === 'ratios')) {
      applyColumnTemplate(node);
    }

    return true;
  }

  if (target.dataset.styleKey) {
    node.styles[target.dataset.styleKey] = target.value;
    return true;
  }

  if (target.dataset.responsiveStyleKey && target.dataset.responsiveBreakpoint) {
    const styleKey = target.dataset.responsiveStyleKey;
    const breakpointKey = target.dataset.responsiveBreakpoint === 'mobile' ? 'mobileStyles' : 'tabletStyles';

    if (!isPlainObject(node[breakpointKey])) {
      node[breakpointKey] = {};
    }

    node[breakpointKey][styleKey] = target.value;
    return true;
  }

  if (target.dataset.arrayKey) {
    const arrayKey = target.dataset.arrayKey;
    const itemIndex = Number(target.dataset.itemIndex);

    if (!Array.isArray(node.props[arrayKey]) || !Number.isInteger(itemIndex)) {
      return false;
    }

    if (target.dataset.itemField) {
      node.props[arrayKey][itemIndex][target.dataset.itemField] = target.value;
      return true;
    }

    node.props[arrayKey][itemIndex] = target.value;
    return true;
  }

  if (target.dataset.tableKey) {
    normalizeTableShape(node);

    if (target.dataset.tableKey === 'column') {
      const columnIndex = Number(target.dataset.columnIndex);
      node.props.columns[columnIndex] = target.value;
      return true;
    }

    if (target.dataset.tableKey === 'cell') {
      const rowIndex = Number(target.dataset.rowIndex);
      const columnIndex = Number(target.dataset.columnIndex);
      node.props.rows[rowIndex][columnIndex] = target.value;
      return true;
    }
  }

  return false;
}

function handleInspectorClick(event) {
  const actionButton = event.target.closest('[data-inspector-action]');
  const paddingPresetButton = event.target.closest('[data-padding-preset]');
  const node = selectedEditableNode();

  if (!node) {
    return;
  }

  if (paddingPresetButton) {
    node.styles.padding = paddingPresetButton.dataset.paddingPreset;
    refreshAfterModelEdit();
    return;
  }

  if (!actionButton) {
    return;
  }

  const action = actionButton.dataset.inspectorAction;
  const arrayKey = actionButton.dataset.arrayKey;

  if (action === 'array-add' && arrayKey) {
    if (!Array.isArray(node.props[arrayKey])) {
      node.props[arrayKey] = [];
    }

    node.props[arrayKey].push(arrayDefaultItem(node, arrayKey));
    refreshAfterModelEdit();
    return;
  }

  if (action === 'array-remove' && arrayKey) {
    const itemIndex = Number(actionButton.dataset.itemIndex);

    if (Array.isArray(node.props[arrayKey]) && node.props[arrayKey].length > 1 && Number.isInteger(itemIndex)) {
      node.props[arrayKey].splice(itemIndex, 1);
      refreshAfterModelEdit();
    } else {
      notifications.show('Keep at least one item');
    }

    return;
  }

  if (node.type !== 'table') {
    return;
  }

  normalizeTableShape(node);

  if (action === 'table-add-column') {
    node.props.columns.push(`Column ${node.props.columns.length + 1}`);
    node.props.rows.forEach((row) => row.push(''));
    refreshAfterModelEdit();
    return;
  }

  if (action === 'table-remove-column') {
    const columnIndex = Number(actionButton.dataset.columnIndex);

    if (node.props.columns.length > 1 && Number.isInteger(columnIndex)) {
      node.props.columns.splice(columnIndex, 1);
      node.props.rows.forEach((row) => row.splice(columnIndex, 1));
      refreshAfterModelEdit();
    } else {
      notifications.show('Keep at least one column');
    }

    return;
  }

  if (action === 'table-add-row') {
    node.props.rows.push(Array.from({ length: node.props.columns.length }, () => ''));
    refreshAfterModelEdit();
    return;
  }

  if (action === 'table-remove-row') {
    const rowIndex = Number(actionButton.dataset.rowIndex);

    if (node.props.rows.length > 1 && Number.isInteger(rowIndex)) {
      node.props.rows.splice(rowIndex, 1);
      refreshAfterModelEdit();
    } else {
      notifications.show('Keep at least one row');
    }
  }
}

function handleInlineEditBlur(event) {
  const editable = event.target.closest('.inline-editable');
  const nodeElement = editable?.closest('[data-node-id]');

  if (!editable || !nodeElement) {
    return;
  }

  const node = findNode(nodeElement.dataset.nodeId);
  const nextText = editable.textContent.trim();

  if (!node) {
    return;
  }

  if (editable.dataset.inlinePropKey) {
    node.props[editable.dataset.inlinePropKey] = nextText;
    appState.selectedNodeId = node.id;
    refreshAfterModelEdit();
    return;
  }

  if (editable.dataset.inlineArrayKey) {
    const arrayKey = editable.dataset.inlineArrayKey;
    const itemIndex = Number(editable.dataset.inlineIndex);

    if (!Array.isArray(node.props[arrayKey]) || !Number.isInteger(itemIndex)) {
      return;
    }

    if (editable.dataset.inlineField) {
      node.props[arrayKey][itemIndex][editable.dataset.inlineField] = nextText;
    } else {
      node.props[arrayKey][itemIndex] = nextText;
    }

    appState.selectedNodeId = node.id;
    refreshAfterModelEdit();
  }
}

function handleInlineEditKeydown(event) {
  const editable = event.target.closest('.inline-editable');

  if (!editable) {
    return;
  }

  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    editable.blur();
  }
}

function samplePageModel() {
  const navbar = createNode('navbar', {
    id: 'sample-navbar',
    props: { brand: 'Northstar Studio', links: ['Services', 'Work', 'Contact'] }
  });
  const heading = createNode('heading', {
    id: 'sample-heading',
    props: { text: 'Build polished pages from simple blocks', level: 'h1' },
    styles: { color: '#142033', margin: '0 0 14px' }
  });
  const paragraph = createNode('paragraph', {
    id: 'sample-paragraph',
    props: { text: 'Compose layout, content, forms, and interactive previews on a model-driven canvas.' }
  });
  const button = createNode('button', {
    id: 'sample-button',
    props: { text: 'Start building', href: '#' }
  });
  const cards = createNode('cardList', {
    id: 'sample-card-list',
    props: {
      items: [
        { title: 'Model first', text: 'Every component is rendered from JSON.' },
        { title: 'Fast selection', text: 'Click any block to inspect its state.' },
        { title: 'Export ready', text: 'Future tasks turn the model into files.' }
      ]
    }
  });
  const tabs = createNode('tabs', {
    id: 'sample-tabs',
    props: {
      tabs: [
        { label: 'Canvas', content: 'Preview responsive composition directly in the editor.' },
        { label: 'Inspector', content: 'Tune props and styles from a focused editing panel.' }
      ]
    }
  });
  const accordion = createNode('accordion', {
    id: 'sample-accordion',
    props: {
      items: [
        { title: 'Can I nest components?', content: 'Sections, containers, and forms are prepared as drop targets.' },
        { title: 'What renders today?', content: 'All registry components now have edit-mode previews.' }
      ]
    }
  });
  const formGroup = createNode('formGroup', {
    id: 'sample-form-group',
    props: { title: 'Project inquiry' },
    children: [
      createNode('input', { id: 'sample-input', props: { label: 'Name', placeholder: 'Jane Lee' } }),
      createNode('select', { id: 'sample-select', props: { label: 'Budget', options: ['Starter', 'Growth', 'Enterprise'] } }),
      createNode('textarea', { id: 'sample-textarea', props: { label: 'Brief', placeholder: 'Tell us what you want to build' } }),
      createNode('checkbox', { id: 'sample-checkbox', props: { label: 'Send me a project checklist' } })
    ]
  });
  const table = createNode('table', {
    id: 'sample-table',
    props: {
      columns: ['Phase', 'Status', 'Owner'],
      rows: [
        ['Discovery', 'Done', 'Design'],
        ['Canvas', 'Active', 'Engineering'],
        ['Export', 'Next', 'Product']
      ]
    }
  });
  const modal = createNode('modal', {
    id: 'sample-modal',
    props: { buttonText: 'Preview modal', title: 'Modal preview', content: 'Modal content renders in-place while editing.' }
  });
  const card = createNode('card', {
    id: 'sample-card',
    props: { title: 'Standalone card', text: 'Single card rendering is available alongside card lists.' }
  });
  const image = createNode('image', {
    id: 'sample-image',
    props: { alt: 'Desk with design materials' }
  });
  const spacer = createNode('spacer', { id: 'sample-spacer' });
  const columns = createNode('columns', {
    id: 'sample-columns',
    children: [card, image]
  });
  const sidebarLayout = createNode('sidebarLayout', {
    id: 'sample-sidebar-layout',
    children: [
      createNode('heading', { id: 'sample-sidebar-heading', props: { text: 'Plan notes', level: 'h3' } }),
      createNode('paragraph', { id: 'sample-sidebar-copy', props: { text: 'Sidebar layouts can accept content children for later drag-and-drop work.' } })
    ]
  });
  const container = createNode('container', {
    id: 'sample-container',
    children: [navbar, heading, paragraph, button, cards, tabs, accordion, formGroup, table, modal, spacer, columns, sidebarLayout]
  });
  const section = createNode('section', {
    id: 'sample-section',
    styles: { padding: '40px', backgroundColor: '#ffffff' },
    children: [container]
  });

  return {
    id: 'root',
    type: 'page',
    props: {},
    styles: {},
    children: [section]
  };
}

function landingSamplePageModel() {
  const hero = createNode('container', {
    props: { className: 'landing-hero' },
    styles: { maxWidth: '1080px', padding: '56px 32px', backgroundColor: '#ffffff' },
    children: [
      createNode('navbar', { props: { brand: 'Atlas CRM', links: ['Features', 'Pricing', 'Demo'] } }),
      createNode('heading', { props: { text: 'A quieter CRM for focused revenue teams', level: 'h1' }, styles: { margin: '32px 0 12px', color: '#101828' } }),
      createNode('paragraph', { props: { text: 'Track accounts, conversations, and next steps without turning your pipeline into a maze.' }, styles: { color: '#475467', margin: '0 0 20px' } }),
      createNode('button', { props: { text: 'Book a demo', href: '#' } })
    ]
  });
  const featureColumns = createNode('columns', {
    props: { columns: 3, ratios: '1fr 1fr 1fr' },
    children: [
      createNode('card', { props: { title: 'Account view', text: 'See health, owners, notes, and activity in one place.' } }),
      createNode('card', { props: { title: 'Next actions', text: 'Keep every deal moving with clean follow-up prompts.' } }),
      createNode('card', { props: { title: 'Simple export', text: 'Share pipeline snapshots as clean HTML reports.' } })
    ]
  });
  const section = createNode('section', {
    styles: { padding: '40px', backgroundColor: '#f6f8fb' },
    children: [hero, createNode('container', { styles: { maxWidth: '1080px', padding: '24px 32px', backgroundColor: '#ffffff' }, children: [featureColumns] })]
  });

  return { id: 'root', type: 'page', props: {}, styles: {}, children: [section] };
}

function dashboardSamplePageModel() {
  const stats = createNode('columns', {
    props: { columns: 3, ratios: '1fr 1fr 1fr' },
    children: [
      createNode('card', { props: { title: 'Revenue', text: '$128.4k this month' } }),
      createNode('card', { props: { title: 'Conversion', text: '18.7% from qualified leads' } }),
      createNode('card', { props: { title: 'Open tasks', text: '24 follow-ups due today' } })
    ]
  });
  const table = createNode('table', {
    props: {
      columns: ['Account', 'Stage', 'Owner'],
      rows: [['Nexus Labs', 'Proposal', 'Mina'], ['Bluebird Co', 'Discovery', 'Jun'], ['Orbit Systems', 'Review', 'Alex']]
    }
  });
  const tabs = createNode('tabs', {
    props: {
      styleVariant: 'underline',
      tabs: [
        { label: 'Pipeline', content: 'Prioritize deals with recent activity and high confidence.' },
        { label: 'Risks', content: 'Flag stale accounts and missing next steps before the week closes.' }
      ]
    }
  });
  const section = createNode('section', {
    styles: { padding: '32px', backgroundColor: '#eef2f6' },
    children: [
      createNode('container', {
        styles: { maxWidth: '1160px', padding: '28px', backgroundColor: '#ffffff' },
        children: [
          createNode('navbar', { props: { brand: 'Ops Dashboard', links: ['Today', 'Reports', 'Settings'] } }),
          createNode('heading', { props: { text: 'Weekly revenue overview', level: 'h1' } }),
          stats,
          tabs,
          table
        ]
      })
    ]
  });

  return { id: 'root', type: 'page', props: {}, styles: {}, children: [section] };
}

function inquirySamplePageModel() {
  const formGroup = createNode('formGroup', {
    props: { title: 'Tell us about your project' },
    children: [
      createNode('input', { props: { label: 'Company', placeholder: 'Acme Studio' } }),
      createNode('input', { props: { label: 'Email', placeholder: 'hello@example.com' } }),
      createNode('select', { props: { label: 'Project type', options: ['Website', 'Dashboard', 'Internal tool'] } }),
      createNode('textarea', { props: { label: 'Brief', placeholder: 'What are you trying to build?' } }),
      createNode('button', { props: { text: 'Send inquiry', href: '#' } })
    ]
  });
  const columns = createNode('columns', {
    props: { columns: 2, ratios: '1fr 1.2fr' },
    children: [
      createNode('container', {
        styles: { padding: '28px', backgroundColor: '#ffffff' },
        children: [
          createNode('heading', { props: { text: 'Start with a clear brief', level: 'h1' } }),
          createNode('paragraph', { props: { text: 'Use this sample as a clean contact or lead capture page.' } }),
          createNode('accordion', {
            props: {
              styleVariant: 'minimal',
              items: [
                { title: 'Response time', content: 'We usually reply within one business day.' },
                { title: 'What to include', content: 'Goals, timeline, examples, and constraints are enough to begin.' }
              ]
            }
          })
        ]
      }),
      formGroup
    ]
  });
  const section = createNode('section', {
    styles: { padding: '44px', backgroundColor: '#f8fafc' },
    children: [createNode('container', { styles: { maxWidth: '1100px', padding: '24px', backgroundColor: '#ffffff' }, children: [columns] })]
  });

  return { id: 'root', type: 'page', props: {}, styles: {}, children: [section] };
}

function faqSamplePageModel() {
  const section = createNode('section', {
    styles: { padding: '44px', backgroundColor: '#ffffff' },
    children: [
      createNode('container', {
        styles: { maxWidth: '880px', padding: '32px', backgroundColor: '#ffffff' },
        children: [
          createNode('heading', { props: { text: 'Product FAQ', level: 'h1' } }),
          createNode('paragraph', { props: { text: 'A documentation-style page with tabs for topics and an accordion for quick answers.' } }),
          createNode('tabs', {
            props: {
              styleVariant: 'minimal',
              tabs: [
                { label: 'Setup', content: 'Start with a sample, then replace sections with your own content.' },
                { label: 'Export', content: 'Download HTML, CSS, JS, or the whole project as a ZIP.' },
                { label: 'Editing', content: 'Use the inspector for structure, layout, and responsive style controls.' }
              ]
            }
          }),
          createNode('accordion', {
            props: {
              styleVariant: 'underline',
              items: [
                { title: 'Can I save my work?', content: 'The builder autosaves to localStorage and can export/import JSON.' },
                { title: 'Can I build columns?', content: 'Use the Columns component and set ratios like 1fr 1fr or 1fr 2fr.' },
                { title: 'Is this framework-based?', content: 'No. The builder and exports are pure HTML, CSS, and JavaScript.' }
              ]
            }
          })
        ]
      })
    ]
  });

  return { id: 'root', type: 'page', props: {}, styles: {}, children: [section] };
}

function portfolioSamplePageModel() {
  const workGrid = createNode('columns', {
    props: { columns: 3, ratios: '1fr 1fr 1fr' },
    children: [
      createNode('card', { props: { title: 'Brand System', text: 'Identity, components, and launch assets.' } }),
      createNode('card', { props: { title: 'Editorial Site', text: 'A calm publishing experience for long-form stories.' } }),
      createNode('card', { props: { title: 'Product UI', text: 'Operational dashboard for a small product team.' } })
    ]
  });
  const section = createNode('section', {
    styles: { padding: '44px', backgroundColor: '#f8fafc' },
    children: [
      createNode('container', {
        styles: { maxWidth: '1080px', padding: '32px', backgroundColor: '#ffffff' },
        children: [
          createNode('heading', { props: { text: 'Mira Cho Portfolio', level: 'h1' } }),
          createNode('paragraph', { props: { text: 'Selected digital design work across product, editorial, and brand systems.' } }),
          createNode('image', { props: { alt: 'Portfolio workspace' }, styles: { width: '100%', borderRadius: '10px', margin: '12px 0 20px' } }),
          workGrid,
          createNode('button', { props: { text: 'Start a project', href: '#' } })
        ]
      })
    ]
  });

  return { id: 'root', type: 'page', props: {}, styles: {}, children: [section] };
}

function eventSamplePageModel() {
  const schedule = createNode('table', {
    props: {
      columns: ['Time', 'Session', 'Room'],
      rows: [['09:30', 'Opening keynote', 'Main Hall'], ['11:00', 'Design systems clinic', 'Studio A'], ['14:00', 'Builder workflows', 'Studio B']]
    }
  });
  const section = createNode('section', {
    styles: { padding: '40px', backgroundColor: '#eef4ff' },
    children: [
      createNode('container', {
        styles: { maxWidth: '1040px', padding: '36px', backgroundColor: '#ffffff' },
        children: [
          createNode('navbar', { props: { brand: 'BuilderConf', links: ['Schedule', 'Speakers', 'Register'] } }),
          createNode('heading', { props: { text: 'A one-day workshop for visual web builders', level: 'h1' } }),
          createNode('paragraph', { props: { text: 'Hands-on talks, practical critique, and production-ready export patterns.' } }),
          createNode('button', { props: { text: 'Reserve seat', href: '#' } }),
          createNode('tabs', {
            props: {
              styleVariant: 'soft',
              tabs: [
                { label: 'Venue', content: 'Hosted at the Riverside Design Center with breakout studios.' },
                { label: 'Audience', content: 'For designers, frontend engineers, and product builders.' }
              ]
            }
          }),
          schedule
        ]
      })
    ]
  });

  return { id: 'root', type: 'page', props: {}, styles: {}, children: [section] };
}

function pricingSamplePageModel() {
  const plans = createNode('columns', {
    props: { columns: 3, ratios: '1fr 1fr 1fr' },
    children: [
      createNode('card', { props: { title: 'Starter', text: '$19/mo - Build simple pages and export code.' } }),
      createNode('card', { props: { title: 'Team', text: '$49/mo - Shared models, reusable blocks, and review exports.' } }),
      createNode('card', { props: { title: 'Studio', text: '$129/mo - Multi-page projects and advanced themes.' } })
    ]
  });
  const section = createNode('section', {
    styles: { padding: '44px', backgroundColor: '#ffffff' },
    children: [
      createNode('container', {
        styles: { maxWidth: '1080px', padding: '32px', backgroundColor: '#ffffff' },
        children: [
          createNode('heading', { props: { text: 'Pricing that scales with your builder workflow', level: 'h1' } }),
          createNode('paragraph', { props: { text: 'Start small, then add collaboration and export controls as your team grows.' } }),
          plans,
          createNode('accordion', {
            props: {
              styleVariant: 'soft',
              items: [
                { title: 'Can I cancel anytime?', content: 'Yes. Plans are month-to-month.' },
                { title: 'Do exports require hosting?', content: 'No. Exported files are static HTML, CSS, and JavaScript.' }
              ]
            }
          })
        ]
      })
    ]
  });

  return { id: 'root', type: 'page', props: {}, styles: {}, children: [section] };
}

const sampleLibrary = {
  showcase: { label: 'Showcase', create: samplePageModel },
  landing: { label: 'SaaS Landing', create: landingSamplePageModel },
  dashboard: { label: 'Dashboard', create: dashboardSamplePageModel },
  inquiry: { label: 'Inquiry Form', create: inquirySamplePageModel },
  faq: { label: 'FAQ Page', create: faqSamplePageModel },
  portfolio: { label: 'Portfolio', create: portfolioSamplePageModel },
  event: { label: 'Event Page', create: eventSamplePageModel },
  pricing: { label: 'Pricing Page', create: pricingSamplePageModel }
};

function renderSampleOptions() {
  const sampleSelect = document.querySelector('#sampleSelect');

  if (!sampleSelect) {
    return;
  }

  sampleSelect.innerHTML = '<option value="">Choose sample</option>' + Object.entries(sampleLibrary).map(([key, sample]) => (
    `<option value="${escapeHtml(key)}">${escapeHtml(sample.label)}</option>`
  )).join('');
}

function loadSampleByKey(sampleKey) {
  const sample = sampleLibrary[sampleKey];

  if (!sample) {
    return;
  }

  appState.pageModel = sample.create();
  appState.selectedNodeId = null;
  refreshAfterModelEdit();
  notifications.show(`Loaded ${sample.label} sample`);
}

function renderPalette() {
  const palette = document.querySelector('#palette');

  if (!palette) {
    return;
  }

  const searchTerm = String(appState.paletteSearch || '').trim().toLowerCase();

  const groupedEntries = Object.entries(componentRegistry).reduce((groups, [type, registryEntry]) => {
    const searchableText = `${registryEntry.label} ${registryEntry.category} ${type}`.toLowerCase();

    if (searchTerm && !searchableText.includes(searchTerm)) {
      return groups;
    }

    if (!groups.has(registryEntry.category)) {
      groups.set(registryEntry.category, []);
    }

    groups.get(registryEntry.category).push([type, registryEntry]);
    return groups;
  }, new Map());

  palette.innerHTML = '';
  const searchLabel = document.createElement('label');
  searchLabel.className = 'palette-search';
  searchLabel.innerHTML = '<span>Search components</span>';

  const searchInput = document.createElement('input');
  searchInput.type = 'search';
  searchInput.placeholder = 'Search palette';
  searchInput.value = appState.paletteSearch;
  searchInput.dataset.paletteSearch = 'true';
  searchLabel.append(searchInput);
  palette.append(searchLabel);

  if (!groupedEntries.size) {
    const empty = document.createElement('div');
    empty.className = 'palette-empty';
    empty.textContent = 'No components match your search.';
    palette.append(empty);
    return;
  }

  groupedEntries.forEach((entries, category) => {
    const group = document.createElement('details');
    group.className = 'palette-group';
    group.dataset.paletteGroup = category;
    group.open = appState.paletteOpenGroups[category] !== false;

    const title = document.createElement('summary');
    title.className = 'palette-title';
    title.innerHTML = `<span>${escapeHtml(category)}</span><span>${entries.length}</span>`;
    group.append(title);

    const itemList = document.createElement('div');
    itemList.className = 'palette-group-items';

    entries.forEach(([type, registryEntry]) => {
      const button = document.createElement('button');
      button.className = 'palette-item';
      button.type = 'button';
      button.draggable = true;
      button.dataset.componentType = type;
      button.textContent = registryEntry.label;
      itemList.append(button);
    });

    group.append(itemList);
    group.addEventListener('toggle', () => {
      appState.paletteOpenGroups[category] = group.open;
    });
    palette.append(group);
  });
}

function updateCanvasPreviewMode(canvas = document.querySelector('#canvas')) {
  if (!canvas) {
    return;
  }

  const previewMode = PREVIEW_MODES.includes(appState.previewMode) ? appState.previewMode : 'desktop';
  appState.previewMode = previewMode;
  canvas.classList.remove('canvas-desktop', 'canvas-tablet', 'canvas-mobile');
  canvas.classList.add(`canvas-${previewMode}`);
}

function syncPreviewButtons() {
  document.querySelectorAll('.preview-size').forEach((button) => {
    const isActive = button.dataset.size === appState.previewMode;
    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });
}

function setPreviewMode(previewMode) {
  if (!PREVIEW_MODES.includes(previewMode)) {
    return;
  }

  appState.previewMode = previewMode;
  updateCanvasPreviewMode();
  syncPreviewButtons();
}

function clearDragState() {
  appState.draggedComponentType = null;
  appState.draggedNodeId = null;

  document.querySelectorAll('.is-drop-target, .is-drop-after, .is-dragging').forEach((element) => {
    element.classList.remove('is-drop-target', 'is-drop-after', 'is-dragging');
  });
}

function currentDraggedType(event) {
  if (appState.draggedNodeId) {
    return findNode(appState.draggedNodeId)?.type || null;
  }

  return appState.draggedComponentType || event.dataTransfer?.getData('text/plain') || null;
}

function getCompatibleSiblingTarget(targetElement, draggedType, draggedNodeId = null) {
  const targetNodeElement = targetElement?.closest?.('[data-node-id]');

  if (!targetNodeElement) {
    return null;
  }

  const targetNodeId = targetNodeElement.dataset.nodeId;

  if (!targetNodeId || targetNodeId === draggedNodeId || isDescendantNode(draggedNodeId, targetNodeId)) {
    return null;
  }

  const targetParent = findNodeParent(targetNodeId);

  if (!targetParent || !nodeCanAccept(targetParent, draggedType)) {
    return null;
  }

  return { targetNodeElement, targetNodeId, targetParent };
}

function markDropTarget(event) {
  document.querySelectorAll('.is-drop-target, .is-drop-after').forEach((element) => {
    element.classList.remove('is-drop-target', 'is-drop-after');
  });

  const draggedType = currentDraggedType(event);

  if (!draggedType) {
    return false;
  }

  if (appState.draggedNodeId) {
    const siblingTarget = getCompatibleSiblingTarget(event.target, draggedType, appState.draggedNodeId);

    if (siblingTarget) {
      siblingTarget.targetNodeElement.classList.add('is-drop-after');
      return true;
    }
  }

  const acceptingParent = findClosestAcceptingParent(event.target, draggedType, {
    excludeNodeId: appState.draggedNodeId
  });

  if (!acceptingParent) {
    return false;
  }

  const parentElement = acceptingParent.id === 'root'
    ? document.querySelector('#canvas')
    : document.querySelector(`[data-node-id="${CSS.escape(acceptingParent.id)}"]`);

  parentElement?.classList.add('is-drop-target');
  return true;
}

function dropNewComponent(event, componentType) {
  const parentNode = findClosestAcceptingParent(event.target, componentType);

  if (!parentNode) {
    notifications.show('Invalid drop target');
    return;
  }

  const newNode = createNode(componentType);
  insertNode(parentNode, newNode);
  appState.selectedNodeId = newNode.id;
  refreshAfterModelEdit();
}

function dropExistingNode(event, draggedNodeId) {
  const draggedNode = findNode(draggedNodeId);

  if (!draggedNode || draggedNode.id === 'root') {
    notifications.show('Invalid drop target');
    return;
  }

  const siblingTarget = getCompatibleSiblingTarget(event.target, draggedNode.type, draggedNodeId);

  if (siblingTarget) {
    const movedNode = removeNode(draggedNodeId);
    const targetIndex = siblingTarget.targetParent.children.findIndex((childNode) => childNode.id === siblingTarget.targetNodeId);

    if (!movedNode || targetIndex < 0) {
      notifications.show('Invalid drop target');
      return;
    }

    insertNode(siblingTarget.targetParent, movedNode, targetIndex + 1);
    appState.selectedNodeId = movedNode.id;
    refreshAfterModelEdit();
    return;
  }

  const parentNode = findClosestAcceptingParent(event.target, draggedNode.type, {
    excludeNodeId: draggedNodeId
  });

  if (!parentNode) {
    notifications.show('Invalid drop target');
    return;
  }

  const movedNode = removeNode(draggedNodeId);

  if (!movedNode) {
    notifications.show('Invalid drop target');
    return;
  }

  insertNode(parentNode, movedNode);
  appState.selectedNodeId = movedNode.id;
  refreshAfterModelEdit();
}

function handleCanvasDrop(event) {
  event.preventDefault();

  const draggedNodeId = appState.draggedNodeId;
  const componentType = currentDraggedType(event);

  try {
    if (draggedNodeId) {
      dropExistingNode(event, draggedNodeId);
      return;
    }

    if (componentType && componentRegistry[componentType]) {
      dropNewComponent(event, componentType);
      return;
    }

    notifications.show('Invalid drop target');
  } finally {
    clearDragState();
  }
}

function deleteSelectedNode() {
  if (!appState.selectedNodeId || appState.selectedNodeId === 'root') {
    notifications.show('Select a non-root component to delete');
    return;
  }

  const removedNode = removeNode(appState.selectedNodeId);

  if (!removedNode) {
    notifications.show('Select a non-root component to delete');
    return;
  }

  appState.selectedNodeId = null;
  refreshAfterModelEdit();
}

function duplicateSelectedNode() {
  const selectedNode = selectedEditableNode();

  if (!selectedNode || selectedNode.id === 'root') {
    notifications.show('Select a component to duplicate');
    return;
  }

  const parentNode = findNodeParent(selectedNode.id);

  if (!parentNode) {
    notifications.show('Select a component to duplicate');
    return;
  }

  const selectedIndex = parentNode.children.findIndex((childNode) => childNode.id === selectedNode.id);
  const clone = cloneNodeWithFreshIds(selectedNode);
  insertNode(parentNode, clone, selectedIndex + 1);
  appState.selectedNodeId = clone.id;
  refreshAfterModelEdit();
  scrollSelectedNodeIntoView();
  notifications.show('Component duplicated');
}

function moveSelectedNode(direction) {
  const selectedNode = selectedEditableNode();

  if (!selectedNode || selectedNode.id === 'root') {
    notifications.show('Select a component to move');
    return;
  }

  const parentNode = findNodeParent(selectedNode.id);

  if (!parentNode || !Array.isArray(parentNode.children)) {
    notifications.show('Select a component to move');
    return;
  }

  const currentIndex = parentNode.children.findIndex((childNode) => childNode.id === selectedNode.id);
  const nextIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;

  if (currentIndex < 0 || nextIndex < 0 || nextIndex >= parentNode.children.length) {
    notifications.show(direction === 'up' ? 'Already at the top' : 'Already at the bottom');
    return;
  }

  parentNode.children.splice(currentIndex, 1);
  parentNode.children.splice(nextIndex, 0, selectedNode);
  refreshAfterModelEdit();
  scrollSelectedNodeIntoView();
  notifications.show(direction === 'up' ? 'Moved up' : 'Moved down');
}

function resetPage() {
  appState.pageModel = emptyPageModel();
  appState.selectedNodeId = null;
  refreshAfterModelEdit();
  notifications.show('Page reset');
}

function clearSavedPage() {
  if (storage.clear()) {
    notifications.show('Saved page cleared');
  }
}

function exportPageJson() {
  exporter.download(
    'ui-builder-model.json',
    JSON.stringify(appState.pageModel, null, 2),
    'application/json;charset=utf-8'
  );
}

function importPageJson(file) {
  if (!file) {
    return;
  }

  const reader = new FileReader();

  reader.addEventListener('load', () => {
    try {
      const model = JSON.parse(String(reader.result || ''));

      if (!isValidModelNode(model)) {
        notifications.show('Invalid builder JSON');
        return;
      }

      appState.pageModel = model;
      appState.selectedNodeId = null;
      refreshAfterModelEdit();
      notifications.show('Builder JSON imported');
    } catch (error) {
      notifications.show('Invalid builder JSON');
    }
  });

  reader.readAsText(file);
}

function openExportPanel() {
  const exportPanel = document.querySelector('#exportPanel');

  if (!exportPanel) {
    return;
  }

  exportPanel.hidden = false;
  exportPanel.classList.add('is-open');
  exporter.renderCodePanel();
  document.querySelector('.code-tab.is-active')?.focus();
}

function closeExportPanel() {
  const exportPanel = document.querySelector('#exportPanel');

  if (!exportPanel) {
    return;
  }

  exportPanel.classList.remove('is-open');
  exportPanel.hidden = true;
  document.querySelector('#openExportPanelBtn')?.focus();
}

document.addEventListener('DOMContentLoaded', () => {
  const savedModel = storage.load();

  if (savedModel.model) {
    appState.pageModel = savedModel.model;
  } else {
    appState.pageModel = emptyPageModel();

    if (savedModel.invalid) {
      notifications.show('Saved page data was invalid');
    }
  }

  appState.lastModelSnapshot = snapshotCurrentModel();
  renderSampleOptions();
  renderPalette();
  renderer.renderCanvas();
  renderInspector();
  syncPreviewButtons();
  exporter.renderCodePanel();

  const canvas = document.querySelector('#canvas');
  const palette = document.querySelector('#palette');
  const inspector = document.querySelector('#inspector');
  const undoButton = document.querySelector('#undoBtn');
  const redoButton = document.querySelector('#redoBtn');
  const sampleSelect = document.querySelector('#sampleSelect');
  const deleteButton = document.querySelector('#deleteNodeBtn');
  const duplicateButton = document.querySelector('#duplicateNodeBtn');
  const moveUpButton = document.querySelector('#moveNodeUpBtn');
  const moveDownButton = document.querySelector('#moveNodeDownBtn');
  const resetButton = document.querySelector('#resetBtn');
  const clearStorageButton = document.querySelector('#clearStorageBtn');
  const exportJsonButton = document.querySelector('#exportJsonBtn');
  const importJsonButton = document.querySelector('#importJsonBtn');
  const importJsonInput = document.querySelector('#importJsonInput');
  const openExportPanelButton = document.querySelector('#openExportPanelBtn');
  const closeExportPanelButton = document.querySelector('#closeExportPanelBtn');
  const exportPanel = document.querySelector('#exportPanel');
  const previewButtons = document.querySelectorAll('.preview-size');
  const codeTabs = document.querySelectorAll('.code-tab');
  const copyCodeButton = document.querySelector('#copyCodeBtn');
  const previewExportButton = document.querySelector('#previewExportBtn');
  const downloadHtmlButton = document.querySelector('#downloadHtmlBtn');
  const downloadCssButton = document.querySelector('#downloadCssBtn');
  const downloadJsButton = document.querySelector('#downloadJsBtn');
  const downloadSingleHtmlButton = document.querySelector('#downloadSingleHtmlBtn');
  const downloadZipButton = document.querySelector('#downloadZipBtn');

  syncHistoryButtons();

  if (palette) {
    palette.addEventListener('input', (event) => {
      if (!event.target.matches('[data-palette-search]')) {
        return;
      }

      appState.paletteSearch = event.target.value;
      renderPalette();
      document.querySelector('[data-palette-search]')?.focus();
    });

    palette.addEventListener('dragstart', (event) => {
      const paletteItem = event.target.closest('.palette-item');

      if (!paletteItem) {
        return;
      }

      const componentType = paletteItem.dataset.componentType;
      appState.draggedComponentType = componentType;
      appState.draggedNodeId = null;
      event.dataTransfer.effectAllowed = 'copy';
      event.dataTransfer.setData('text/plain', componentType);
    });

    palette.addEventListener('dragend', clearDragState);

    palette.addEventListener('click', (event) => {
      const paletteItem = event.target.closest('.palette-item');

      if (!paletteItem) {
        return;
      }

      addComponentFromPalette(paletteItem.dataset.componentType);
    });
  }

  if (canvas) {
    canvas.addEventListener('click', (event) => {
      const quickAddOption = event.target.closest('[data-quick-add-type]');

      if (quickAddOption) {
        event.preventDefault();
        event.stopPropagation();
        const parentElement = quickAddOption.closest('[data-node-id]');
        addComponentToParent(parentElement?.dataset.nodeId, quickAddOption.dataset.quickAddType);
        return;
      }

      if (event.target.closest('[data-quick-add-toggle]')) {
        event.preventDefault();
        event.stopPropagation();
        event.target.closest('.builder-quick-add')?.classList.toggle('is-open');
        return;
      }

      if (event.target.closest('a, button')) {
        event.preventDefault();
      }

      const selectedElement = event.target.closest('[data-node-id]');

      if (!selectedElement || !canvas.contains(selectedElement)) {
        return;
      }

      appState.selectedNodeId = selectedElement.dataset.nodeId;

      if (event.target.closest('.inline-editable')) {
        canvas.querySelectorAll('.builder-node.is-selected').forEach((nodeElement) => {
          nodeElement.classList.remove('is-selected');
        });
        selectedElement.classList.add('is-selected');
        renderInspector();
        exporter.renderCodePanel();
        return;
      }

      renderer.renderCanvas();
      renderInspector();
      exporter.renderCodePanel();
    });

    canvas.addEventListener('dragstart', (event) => {
      if (event.target.closest('.inline-editable')) {
        event.preventDefault();
        return;
      }

      const draggedElement = event.target.closest('[data-node-id]');

      if (!draggedElement || !canvas.contains(draggedElement)) {
        return;
      }

      const nodeId = draggedElement.dataset.nodeId;
      const draggedNode = findNode(nodeId);

      if (!draggedNode || nodeId === 'root') {
        event.preventDefault();
        return;
      }

      appState.draggedNodeId = nodeId;
      appState.draggedComponentType = null;
      appState.selectedNodeId = nodeId;
      draggedElement.classList.add('is-dragging');
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', draggedNode.type);
    });

    canvas.addEventListener('dragover', (event) => {
      if (!markDropTarget(event)) {
        return;
      }

      event.preventDefault();
      event.dataTransfer.dropEffect = appState.draggedNodeId ? 'move' : 'copy';
    });

    canvas.addEventListener('dragleave', (event) => {
      if (!canvas.contains(event.relatedTarget)) {
        document.querySelectorAll('.is-drop-target, .is-drop-after').forEach((element) => {
          element.classList.remove('is-drop-target', 'is-drop-after');
        });
      }
    });

    canvas.addEventListener('drop', handleCanvasDrop);
    canvas.addEventListener('dragend', clearDragState);
    canvas.addEventListener('blur', handleInlineEditBlur, true);
    canvas.addEventListener('keydown', handleInlineEditKeydown);
  }

  if (inspector) {
    inspector.addEventListener('input', (event) => {
      if (updateInspectorValue(event.target)) {
        refreshAfterInspectorEdit(event.target);
      }
    });

    inspector.addEventListener('change', (event) => {
      if (updateInspectorValue(event.target)) {
        refreshAfterInspectorEdit(event.target);
      }
    });

    inspector.addEventListener('click', handleInspectorClick);
  }

  sampleSelect?.addEventListener('change', () => {
    loadSampleByKey(sampleSelect.value);
    sampleSelect.value = '';
  });

  previewButtons.forEach((button) => {
    button.addEventListener('click', () => {
      setPreviewMode(button.dataset.size);
    });
  });

  codeTabs.forEach((button) => {
    button.addEventListener('click', () => {
      appState.activeCodeTab = button.dataset.codeTab;
      exporter.renderCodePanel();
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && exportPanel?.classList.contains('is-open')) {
      event.preventDefault();
      closeExportPanel();
      return;
    }

    const isUndo = (event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'z';
    const isRedo = (event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'z';
    const isDuplicate = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'd';
    const isDelete = !event.ctrlKey && !event.metaKey && !event.altKey && (event.key === 'Delete' || event.key === 'Backspace');

    if (!isUndo && !isRedo && !isDuplicate && !isDelete) {
      return;
    }

    if (event.target.closest?.('input, textarea, [contenteditable="true"]')) {
      return;
    }

    event.preventDefault();

    if (isRedo) {
      redoChange();
    } else if (isDuplicate) {
      duplicateSelectedNode();
    } else if (isDelete) {
      deleteSelectedNode();
    } else {
      undoChange();
    }
  });

  undoButton?.addEventListener('click', undoChange);
  redoButton?.addEventListener('click', redoChange);
  deleteButton?.addEventListener('click', deleteSelectedNode);
  duplicateButton?.addEventListener('click', duplicateSelectedNode);
  moveUpButton?.addEventListener('click', () => moveSelectedNode('up'));
  moveDownButton?.addEventListener('click', () => moveSelectedNode('down'));
  resetButton?.addEventListener('click', resetPage);
  clearStorageButton?.addEventListener('click', clearSavedPage);
  exportJsonButton?.addEventListener('click', exportPageJson);
  importJsonButton?.addEventListener('click', () => importJsonInput?.click());
  importJsonInput?.addEventListener('change', () => {
    importPageJson(importJsonInput.files?.[0]);
    importJsonInput.value = '';
  });
  openExportPanelButton?.addEventListener('click', openExportPanel);
  closeExportPanelButton?.addEventListener('click', closeExportPanel);
  exportPanel?.addEventListener('click', (event) => {
    if (event.target === exportPanel) {
      closeExportPanel();
    }
  });
  copyCodeButton?.addEventListener('click', () => exporter.copyActiveCode());
  previewExportButton?.addEventListener('click', () => exporter.openPreviewWindow());
  downloadHtmlButton?.addEventListener('click', () => exporter.downloadHtml());
  downloadCssButton?.addEventListener('click', () => exporter.downloadCss());
  downloadJsButton?.addEventListener('click', () => exporter.downloadJs());
  downloadSingleHtmlButton?.addEventListener('click', () => exporter.downloadSingleHtml());
  downloadZipButton?.addEventListener('click', () => exporter.downloadZip());

  console.log('UI Builder ready');
});
