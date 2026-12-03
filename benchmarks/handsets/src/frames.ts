export function frame(): Promise<number> {
  return new Promise(resolve => requestAnimationFrame(resolve))
}

export async function settle() {
  for (let i = 0; i < 5; i++) await frame()
}
