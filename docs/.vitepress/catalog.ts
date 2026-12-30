export interface ApiEntry {
  name: string
  slug: string
  detail: string
  link?: string
  status?: 'New' | 'Updated'
}

export const catalog: { title: string; entries: ApiEntry[] }[] = [
  { title: 'Views & layout', entries: [
    { name: 'View', slug: 'view', detail: 'Group children in a native container.' },
    { name: 'Native view components', slug: 'native-view', detail: 'Expose a native control as a typed Vue component.', status: 'New' },
    { name: 'Layout', slug: 'layout', detail: 'Size, space and position native views.' },
    { name: 'ScrollView', slug: 'scroll-view', detail: 'Arrange content inside a scrollable viewport.' },
    { name: 'ListView', slug: 'list-view', detail: 'Recycle rows in large, typed collections.' },
  ] },
  { title: 'Text & input', entries: [
    { name: 'Text', slug: 'text', detail: 'Display and style native labels.' },
    { name: 'TextInput', slug: 'text-input', detail: 'Bind text, validate edits and control selection.' },
    { name: 'Pressable', slug: 'pressable', detail: 'Handle taps and expose an accessible button.' },
  ] },
  { title: 'Images & motion', entries: [
    { name: 'Image', slug: 'image', detail: 'Show bundled assets and system symbols.', status: 'Updated' },
    { name: 'Liquid Glass', slug: 'liquid-glass', detail: 'Group native glass materials with a plain-view fallback.', status: 'New' },
    { name: 'MaskedView', slug: 'masked-view', detail: 'Reveal content with the alpha of another view.' },
    { name: 'Gestures & animations', slug: 'motion', detail: 'Recognize gestures and animate native properties.', status: 'Updated' },
  ] },
  { title: 'App & navigation', entries: [
    { name: 'Storage (MMKV)', slug: 'storage', link: '/guide/storage', detail: 'Persist typed values across app launches.', status: 'New' },
    { name: 'App lifecycle', slug: 'app', detail: 'Mount an app and observe its window, state and size.', status: 'Updated' },
    { name: 'Links', slug: 'linking', link: '/guide/linking', detail: 'Receive launch and incoming URLs in each window.', status: 'New' },
    { name: 'NavigationStack', slug: 'navigation-stack', detail: 'Push named screens and configure modal sheets.', status: 'Updated' },
    { name: 'NavigationContainer', slug: 'navigation', detail: 'Connect typed routes, tabs and split views.', status: 'Updated' },
    { name: 'SharedElement', slug: 'shared-element', detail: 'Animate a matching native child between stack cards.', status: 'New' },
    { name: 'Bottom tabs', slug: 'bottom-tabs', detail: 'Keep an independent history in each native tab.', status: 'Updated' },
    { name: 'Adaptive split', slug: 'adaptive-split', detail: 'Arrange a sidebar, detail and inspector across window sizes.' },
    { name: 'Native template refs', slug: 'native-refs', detail: 'Access the mounted native view from Vue.' },
  ] },
]
export const apiLink = (entry: ApiEntry) => entry.link ?? '/reference/' + entry.slug
export const apiSidebar = catalog.map(group => ({
  text: group.title,
  collapsed: false,
  items: group.entries.map(entry => ({
    text: entry.name + (entry.status ? ' <span class="api-tag ' + entry.status.toLowerCase() + '">' + entry.status + '</span>' : ''),
    docFooterText: entry.name,
    link: apiLink(entry),
  })),
}))
