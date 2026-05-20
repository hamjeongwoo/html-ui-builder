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

document.addEventListener('DOMContentLoaded', () => {
  renderPalette();
  console.log('UI Builder ready');
});
