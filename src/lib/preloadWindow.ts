export function getPreloadIndices(current: number, length: number, windowSize: number, loop: boolean): number[] {
  if (length <= 0) return []

  const indices: number[] = []
  for (let offset = 0; offset <= windowSize; offset++) {
    const raw = current + offset
    if (loop) {
      indices.push(((raw % length) + length) % length)
    } else if (raw < length) {
      indices.push(raw)
    }
  }
  return Array.from(new Set(indices))
}
