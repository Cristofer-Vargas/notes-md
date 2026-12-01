export function insertImageBlocks(value: string, position: number, blocks: string[]): { value: string; cursor: number } {
  const before = value.slice(0, position)
  const after = value.slice(position)
  const newline = value.includes('\r\n') ? '\r\n' : '\n'
  const separation = newline + newline
  const leading = !before || before.endsWith(separation) ? '' : before.endsWith(newline) ? newline : separation
  const trailing = !after || after.startsWith(separation) ? '' : after.startsWith(newline) ? newline : separation
  const insert = leading + blocks.join(separation)
  return { value: before + insert + trailing + after, cursor: position + insert.length }
}

export function mapSourceImagePosition(previous: string, next: string, position: number): number {
  if (previous === next) return position
  let start = 0
  while (start < previous.length && start < next.length && previous[start] === next[start]) start++
  let oldEnd = previous.length
  let newEnd = next.length
  while (oldEnd > start && newEnd > start && previous[oldEnd - 1] === next[newEnd - 1]) {
    oldEnd--
    newEnd--
  }
  if (position < start) return position
  return position >= oldEnd ? position + newEnd - oldEnd : newEnd
}
