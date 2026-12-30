# NitroUI 0.8.0 patches

The following four local Android patches apply to the exact 0.8.0 packages. Copy this directory and the matching `patchedDependencies` from the starter, and remove the entries of the previous SDK version. Use Bun 1.4.5 and rebuild the native host. [Official release](https://github.com/margelo/nitro-ui/releases/tag/v0.8.0)

| Package | Behavior |
| --- | --- |
| nitro-ui-cli | Tracks Vue SFCs, JSX and typed ESM/CommonJS when deciding whether Gradle needs to rebuild the application bundle. |
| nitro-ui-navigation | Presents the initial stack screen without its enter fade. Subsequent pushes retain their transitions. |
| nitro-ui-renderer | After the visible root is laid out, allows a pending layout one more frame before releasing the splash. An explicit app hold still waits for the app to hide it. Inserts the first nonempty list range directly into the empty adapter. Subsequent snapshots use DiffUtil. |
| nitro-ui-runtime | Starts runtime library loading during activity creation for apps without module initializers. Apps with initializers, including MMKV, initialize their modules before starting the runtime preload. |
