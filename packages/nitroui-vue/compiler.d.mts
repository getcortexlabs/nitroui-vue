/** Compile a Vue entry and its local imports to one module for NitroUI. Requires Bun. */
export function compileVue(entry: string, output: string): Promise<void>

/** Recompile after edits under the source directory. Close the watcher to stop. */
export function watchVue(entry: string, output: string, directory?: string): Promise<{ close(): void }>
