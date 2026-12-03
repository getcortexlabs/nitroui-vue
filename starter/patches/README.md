# NitroUI SDK patches

The Vue 0.3.0 starter pins the public NitroUI 0.3.0 packages. Bun 1.4.5 applies the following upstream changes during install. Keep this directory, the manifest's `patchedDependencies` and the lockfile together when copying the starter.

| Upstream change | Patched npm packages | Effect |
| --- | --- | --- |
| [#927 · app bundler plugins](https://github.com/margelo/nitro-ui/commit/3ce93c5c1a708df9ffb752b01a264d843e0da1dd) | nitro-ui-cli, nitro-ui-bundler, nitro-ui-harness | Reads the Vue plugin from app.json for development, release builds and native tests. |
| [#989 · bytecode from the APK](https://github.com/margelo/nitro-ui/commit/4a574313431e66f1566c44ddea96d424ffb530d2) | nitro-ui-cli, nitro-ui-runtime | Stores the Android Hermes bundle uncompressed and lets the runtime map it directly. |
| [#1024 · Android launch screen](https://github.com/margelo/nitro-ui/commit/15814d51d0523d048c60fecd8cab38c50f52aba5) | nitro-ui-runtime | Removes the system splash exit fade on Android 12 and later. |

Each patch contains the upstream changes to files shipped in that npm package, with paths relative to its package root. When upgrading to an SDK that contains these commits, remove the corresponding patch entries and files, regenerate the lockfile, then prepare and rebuild the native hosts.
