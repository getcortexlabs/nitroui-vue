/** Compile one SFC, keeping native asset imports for the NitroUI bundler. */
export function compileSfc(source: string, path: string, isProd?: boolean): { code: string; map?: unknown }

/** Compile a Vue entry and its local imports to one module for NitroUI. Requires Bun. */
export function compileVue(entry: string, output: string): Promise<void>

/** Recompile after edits under the source directory. Close the watcher to stop. */
export function watchVue(entry: string, output: string, directory?: string): Promise<{ close(): void }>
