# How rendering works

NitroUI Vue supplies Vue's host operations. Vue handles components, slots and reactive updates. NitroUI owns the window, native views and layout engine.

## From template to native view

The example compiles its template with `@vue/compiler-sfc` and points the generated imports at `@vue/runtime-core`. At startup, `registerApp` creates a native controller, mounts a Vue app into its root view, and returns a native window for the scene.

When Vue asks the host to create a `Text`, the renderer allocates a NitroUI `Label`. Vue's text nodes become the content of that label. Fragment anchors and comments stay in the renderer's child list so a keyed update can insert a sibling in the right place.

## Two trees for each window

A native container owns its child views. The layout engine tracks a corresponding collection of layout nodes. The renderer updates both trees on insertion, removal and moves. It coalesces layout requests into a microtask that reads the controller's current frame, solves the layout and applies the resulting frames.

Input controls also invalidate layout when their intrinsic size changes. Removing an input releases its text and layout subscriptions. Unmounting the Vue app removes the controller's size observer.

## Native bindings

Alongside the original view, label and input, the renderer supports native scroll containers, tap recognizers, recycled list cells and a native screen stack. Both compiler paths target Vue runtime-core. The Bun compiler bundles local components into one generated module for NitroUI 0.3.0. The bundler plugin compiles each .vue file in place on SDK revisions that support custom plugins.

Views, scrolling and controllers come from `nitro-ui-renderer/hybrids`. Lists, taps and navigation use named classes in the NitroModules registry. NitroUI 0.3.0 declares React and its reconciler as dependencies. Jolt Web is used by this documentation site.

[Vue custom renderer API](https://vuejs.org/api/custom-renderer.html) · [NitroUI upstream](https://github.com/margelo/nitro-ui)
