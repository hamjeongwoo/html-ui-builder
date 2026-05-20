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

const STORAGE_KEY = 'pure-ui-builder:model';
const ROOT_ALLOWED_CHILDREN = ['section'];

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

  if (typeof renderCodeOutput === 'function') {
    renderCodeOutput();
  }
}

function showNotification(message) {
  const notification = document.querySelector('#notification');

  if (!notification) {
    window.setTimeout(() => window.alert(message), 0);
    return;
  }

  notification.textContent = message;
  notification.classList.add('is-visible');
  window.clearTimeout(showNotification.timeoutId);
  showNotification.timeoutId = window.setTimeout(() => {
    notification.classList.remove('is-visible');
  }, 2400);
}

function stylesToString(styles = {}) {
  return Object.entries(styles)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}: ${value}`)
    .join('; ');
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
  const classes = [
    'builder-node',
    `builder-${node.type}`,
    ...classNames.filter(Boolean),
    normalizeClassName(node.props && node.props.className),
    appState.selectedNodeId === node.id ? 'is-selected' : ''
  ].filter(Boolean);
  const style = stylesToString(node.styles);
  const attributes = [
    `class="${classes.join(' ')}"`,
    `data-node-id="${escapeHtml(node.id)}"`,
    'draggable="true"',
    options.dropZone ? `data-drop-zone="${escapeHtml(options.dropZone)}"` : '',
    style ? `style="${escapeHtml(style)}"` : ''
  ].filter(Boolean);

  return `<${options.tag || 'div'} ${attributes.join(' ')}>${content}</${options.tag || 'div'}>`;
}

function renderChildren(node) {
  return (node.children || []).map((childNode) => renderer.renderNode(childNode)).join('');
}

function renderEmptyDropHint(node) {
  return `<div class="builder-empty-drop">Drop components in ${escapeHtml(componentRegistry[node.type]?.label || node.type)}</div>`;
}

const renderer = {
  renderCanvas() {
    const canvas = document.querySelector('#canvas');

    if (!canvas) {
      return;
    }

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
      return nodeShell(node, [], escapeHtml(node.props.text || 'Heading'), { tag: level });
    },

    paragraph(node) {
      return nodeShell(node, [], escapeHtml(node.props.text || 'Write a paragraph here.'), { tag: 'p' });
    },

    button(node) {
      return nodeShell(node, [], escapeHtml(node.props.text || 'Button'), { tag: 'a' });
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
        `<h3>${escapeHtml(node.props.title || 'Card title')}</h3><p>${escapeHtml(node.props.text || 'Card content')}</p>`
      );
    },

    cardList(node) {
      const items = Array.isArray(node.props.items) ? node.props.items : [];
      const cards = items.map((item) => (
        `<article class="builder-card-list-item"><h3>${escapeHtml(item.title || 'Card title')}</h3><p>${escapeHtml(item.text || '')}</p></article>`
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
      const content = `<h3>${escapeHtml(node.props.title || 'Form group')}</h3>${renderChildren(node) || renderEmptyDropHint(node)}`;
      return nodeShell(node, ['builder-drop-capable'], content, { tag: 'form', dropZone: node.id });
    },

    tabs(node) {
      const tabs = Array.isArray(node.props.tabs) ? node.props.tabs : [];
      const tabButtons = tabs.map((tab, index) => (
        `<button type="button" class="${index === 0 ? 'is-active' : ''}" tabindex="-1">${escapeHtml(tab.label || `Tab ${index + 1}`)}</button>`
      )).join('');
      const activeContent = tabs[0]?.content || 'Tab content';

      return nodeShell(
        node,
        [],
        `<div class="builder-tabs-list">${tabButtons}</div><div class="builder-tab-panel">${escapeHtml(activeContent)}</div>`
      );
    },

    accordion(node) {
      const items = Array.isArray(node.props.items) ? node.props.items : [];
      const content = items.map((item, index) => (
        `<details ${index === 0 ? 'open' : ''}><summary>${escapeHtml(item.title || `Item ${index + 1}`)}</summary><p>${escapeHtml(item.content || '')}</p></details>`
      )).join('');

      return nodeShell(node, [], content || '<div class="builder-empty-drop">No accordion items</div>');
    },

    modal(node) {
      return nodeShell(
        node,
        [],
        `<button type="button" tabindex="-1">${escapeHtml(node.props.buttonText || 'Open modal')}</button><div class="builder-modal-preview"><h3>${escapeHtml(node.props.title || 'Modal title')}</h3><p>${escapeHtml(node.props.content || 'Modal content')}</p></div>`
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
      const links = (Array.isArray(node.props.links) ? node.props.links : []).map((link) => (
        `<a href="#">${escapeHtml(link)}</a>`
      )).join('');

      return nodeShell(node, [], `<strong>${escapeHtml(node.props.brand || 'Brand')}</strong><nav>${links}</nav>`, { tag: 'header' });
    }
  }
};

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
  inspector.className = 'inspector inspector-summary';
  inspector.innerHTML = `
    <div>
      <p class="inspector-kicker">Selected</p>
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
  `;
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

function renderPalette() {
  const palette = document.querySelector('#palette');

  if (!palette) {
    return;
  }

  const groupedEntries = Object.entries(componentRegistry).reduce((groups, [type, registryEntry]) => {
    if (!groups.has(registryEntry.category)) {
      groups.set(registryEntry.category, []);
    }

    groups.get(registryEntry.category).push([type, registryEntry]);
    return groups;
  }, new Map());

  palette.innerHTML = '';

  groupedEntries.forEach((entries, category) => {
    const group = document.createElement('section');
    group.className = 'palette-group';

    const title = document.createElement('h3');
    title.className = 'palette-title';
    title.textContent = category;
    group.append(title);

    entries.forEach(([type, registryEntry]) => {
      const button = document.createElement('button');
      button.className = 'palette-item';
      button.type = 'button';
      button.draggable = true;
      button.dataset.componentType = type;
      button.textContent = registryEntry.label;
      group.append(button);
    });

    palette.append(group);
  });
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
    showNotification('Invalid drop target');
    return;
  }

  const newNode = createNode(componentType);
  insertNode(parentNode, newNode);
  appState.selectedNodeId = newNode.id;
  refreshApp();
}

function dropExistingNode(event, draggedNodeId) {
  const draggedNode = findNode(draggedNodeId);

  if (!draggedNode || draggedNode.id === 'root') {
    showNotification('Invalid drop target');
    return;
  }

  const siblingTarget = getCompatibleSiblingTarget(event.target, draggedNode.type, draggedNodeId);

  if (siblingTarget) {
    const movedNode = removeNode(draggedNodeId);
    const targetIndex = siblingTarget.targetParent.children.findIndex((childNode) => childNode.id === siblingTarget.targetNodeId);

    if (!movedNode || targetIndex < 0) {
      showNotification('Invalid drop target');
      return;
    }

    insertNode(siblingTarget.targetParent, movedNode, targetIndex + 1);
    appState.selectedNodeId = movedNode.id;
    refreshApp();
    return;
  }

  const parentNode = findClosestAcceptingParent(event.target, draggedNode.type, {
    excludeNodeId: draggedNodeId
  });

  if (!parentNode) {
    showNotification('Invalid drop target');
    return;
  }

  const movedNode = removeNode(draggedNodeId);

  if (!movedNode) {
    showNotification('Invalid drop target');
    return;
  }

  insertNode(parentNode, movedNode);
  appState.selectedNodeId = movedNode.id;
  refreshApp();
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

    showNotification('Invalid drop target');
  } finally {
    clearDragState();
  }
}

function deleteSelectedNode() {
  if (!appState.selectedNodeId || appState.selectedNodeId === 'root') {
    showNotification('Select a non-root component to delete');
    return;
  }

  const removedNode = removeNode(appState.selectedNodeId);

  if (!removedNode) {
    showNotification('Select a non-root component to delete');
    return;
  }

  appState.selectedNodeId = null;
  refreshApp();
}

function resetPage() {
  appState.pageModel = {
    id: 'root',
    type: 'page',
    props: {},
    styles: {},
    children: []
  };
  appState.selectedNodeId = null;
  refreshApp();
  showNotification('Page reset');
}

function clearSavedPage() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    showNotification('Saved page cleared');
  } catch (error) {
    showNotification('Could not clear saved page');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  renderPalette();
  renderer.renderCanvas();
  renderInspector();

  const canvas = document.querySelector('#canvas');
  const palette = document.querySelector('#palette');
  const sampleButton = document.querySelector('#loadSampleBtn');
  const deleteButton = document.querySelector('#deleteNodeBtn');
  const resetButton = document.querySelector('#resetBtn');
  const clearStorageButton = document.querySelector('#clearStorageBtn');

  if (palette) {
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
  }

  if (canvas) {
    canvas.addEventListener('click', (event) => {
      const selectedElement = event.target.closest('[data-node-id]');

      if (!selectedElement || !canvas.contains(selectedElement)) {
        return;
      }

      appState.selectedNodeId = selectedElement.dataset.nodeId;
      renderer.renderCanvas();
      renderInspector();
    });

    canvas.addEventListener('dragstart', (event) => {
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
  }

  if (sampleButton) {
    sampleButton.addEventListener('click', () => {
      appState.pageModel = samplePageModel();
      appState.selectedNodeId = null;
      refreshApp();
    });
  }

  deleteButton?.addEventListener('click', deleteSelectedNode);
  resetButton?.addEventListener('click', resetPage);
  clearStorageButton?.addEventListener('click', clearSavedPage);

  console.log('UI Builder ready');
});
