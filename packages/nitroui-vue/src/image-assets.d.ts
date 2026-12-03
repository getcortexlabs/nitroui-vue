// The native packager creates a loader for each asset import.
declare module '*.png' {
  const image: import('nitro-ui-renderer/hybrids').ImageLoader
  export default image
}

declare module '*.jpg' {
  const image: import('nitro-ui-renderer/hybrids').ImageLoader
  export default image
}

declare module '*.jpeg' {
  const image: import('nitro-ui-renderer/hybrids').ImageLoader
  export default image
}

declare module '*.webp' {
  const image: import('nitro-ui-renderer/hybrids').ImageLoader
  export default image
}

declare module '*.svg' {
  const image: import('nitro-ui-renderer/hybrids').ImageLoader
  export default image
}

declare module '*.ttf' {
  const font: import('@getcortexlabs/nitroui-vue').FontAsset
  export default font
}

declare module '*.otf' {
  const font: import('@getcortexlabs/nitroui-vue').FontAsset
  export default font
}
