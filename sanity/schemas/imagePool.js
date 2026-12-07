export const imagePool = {
  name: 'imagePool',
  title: 'Image Pool (licensed stock)',
  type: 'document',
  fields: [
    { name: 'category',  title: 'Category',  type: 'string' },
    { name: 'tags',      title: 'Tags',      type: 'array', of: [{ type: 'string' }] },
    { name: 'imageUrl',  title: 'Image URL (Sanity CDN)', type: 'url' },
    { name: 'asset',     title: 'Asset',     type: 'reference', to: [{ type: 'sanity.imageAsset' }] },
    { name: 'width',     title: 'Width',     type: 'number' },
    { name: 'height',    title: 'Height',    type: 'number' },
    { name: 'alt',       title: 'Alt text',  type: 'string' },
    { name: 'credit',    title: 'Photographer', type: 'string' },
    { name: 'creditUrl', title: 'Source page',  type: 'url' },
    { name: 'source',    title: 'Source',    type: 'string' },
    { name: 'usedCount', title: 'Times used', type: 'number' },
    { name: 'lastUsedAt', title: 'Last used', type: 'datetime' },
  ],
}
