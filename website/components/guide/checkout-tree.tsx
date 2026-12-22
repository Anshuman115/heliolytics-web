import { Tree, type TreeViewElement } from '@/components/docs/file-tree';

const ELEMENTS: TreeViewElement[] = [
  {
    id: 'projects',
    name: 'projects',
    type: 'folder',
    isSelectable: false,
    children: [
      {
        id: 'heliolytics',
        name: 'heliolytics',
        type: 'folder',
        isSelectable: false,
        children: [
          { id: 'deploy', name: 'deploy', type: 'folder', isSelectable: false },
          { id: 'schema', name: 'schema.sql', type: 'file', isSelectable: false },
        ],
      },
      {
        id: 'heliolytics-web',
        name: 'heliolytics-web',
        type: 'folder',
        isSelectable: false,
        children: [
          { id: 'website', name: 'website', type: 'folder', isSelectable: false },
        ],
      },
    ],
  },
];

export function CheckoutTree() {
  return (
    <div className="h-44 rounded-card border border-line bg-card p-3">
      <Tree
        elements={ELEMENTS}
        initialExpandedItems={['projects', 'heliolytics', 'heliolytics-web']}
        className="text-body text-mut"
      />
    </div>
  );
}
