# NitroUI 0.4.0 patches

NitroUI 0.4.0 includes the seven upstream fixes that the 0.3.0 packages previously needed for bundler plugins, diagnostic highlighting, copying errors, Hermes APK mapping, splash exit, ProMotion and static framework plugins. Remove the old version-specific patch entries when upgrading. [Official release](https://github.com/margelo/nitro-ui/releases/tag/v0.4.0)

The following four local Android patches apply to the exact 0.4.0 packages. Copy this directory and the matching `patchedDependencies` from the starter. Use Bun 1.4.5 and rebuild the native host.

| Package | Behavior |
| --- | --- |
| nitro-ui-cli | Tracks Vue SFCs, JSX, typed ESM/CommonJS and WebP when deciding whether Gradle needs to rebuild the application bundle. |
| nitro-ui-navigation | Presents the initial stack screen without its enter fade. Subsequent pushes retain their transitions. |
| nitro-ui-renderer | After the visible root is laid out, allows a pending layout one more frame before releasing the splash. An explicit app hold still waits for the app to hide it. Inserts the first nonempty list range directly into the empty adapter. Subsequent snapshots use DiffUtil. |
| nitro-ui-runtime | Starts runtime library loading during activity creation for apps without module initializers. Apps with initializers, including MMKV, initialize their modules before starting the runtime preload. |
