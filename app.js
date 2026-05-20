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
