# NitroUI SDK patches

The Vue starter pins the public NitroUI 0.3.0 packages. Bun 1.4.5 applies the following upstream changes during install. Keep this directory, the manifest's `patchedDependencies` and the lockfile together when copying the starter.

| Upstream change | Patched npm packages | Effect |
| --- | --- | --- |
| [#927 · app bundler plugins](https://github.com/margelo/nitro-ui/commit/3ce93c5c1a708df9ffb752b01a264d843e0da1dd) | nitro-ui-cli, nitro-ui-bundler, nitro-ui-harness | Reads the Vue plugin from app.json for development, release builds and native tests. |
| [#989 · bytecode from the APK](https://github.com/margelo/nitro-ui/commit/4a574313431e66f1566c44ddea96d424ffb530d2) | nitro-ui-cli, nitro-ui-runtime | Stores the Android Hermes bundle uncompressed and lets the runtime map it directly. |
| [#1024 · Android launch screen](https://github.com/margelo/nitro-ui/commit/15814d51d0523d048c60fecd8cab38c50f52aba5) | nitro-ui-runtime | Removes the system splash exit fade on Android 12 and later. |
| [#1013 · diagnostic highlighting](https://github.com/margelo/nitro-ui/pull/1013) | nitro-ui-bundler | Highlights source excerpts from .cjs, .mjs, .cts and .mts files. |
| [#1014 · copied error feedback](https://github.com/margelo/nitro-ui/pull/1014) | nitro-ui-dev | Confirms when an error was copied on Android and iOS. |
| [#1043 · ProMotion](https://github.com/margelo/nitro-ui/pull/1043) | nitro-ui-cli | Enables the higher frame-rate range in new iPhone hosts. |
| [#1061 · TextureView backgrounds](https://github.com/margelo/nitro-ui/pull/1061) | nitro-ui-renderer | Skips background drawable assignment on Android TextureView, including when switching from a gradient to a solid color. |

A frozen install of this starter matched all 27 changed implementation and configuration files shipped in the npm packages between v0.3.0 and [6917f7f](https://github.com/margelo/nitro-ui/commit/6917f7ffb7a0c99e43b206b032763b2c45512273). The other changes under upstream `packages/` were tests, fixtures and READMEs.

Each patch contains the upstream changes to files shipped in that npm package, with paths relative to its package root. When upgrading to an SDK that contains these commits, remove the corresponding patch entries and files, regenerate the lockfile, then prepare and rebuild the native hosts.
