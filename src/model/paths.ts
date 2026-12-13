/** Normalize separators while rejecting ambiguous paths before any disk access. */
export function normalizePath(path: string): string | null {
  const slashes = path.replace(/\\/g, '/')
  if (slashes.includes('\0') || slashes.startsWith('//') || path.startsWith('\\')) return null
  const drive = /^[A-Za-z]:\//.test(slashes) ? slashes.slice(0, 3) : ''
  const prefix = drive || (slashes.startsWith('/') ? '/' : '')
  const parts = slashes.slice(prefix.length).split('/').filter((part) => part !== '' && part !== '.')
  // Запрещаем выход через "..", Windows ADS и пути с диском без корня.
  if (parts.some((part) => part === '..' || part.includes(':'))) return null
  return prefix + parts.join('/') || null
}

export function isAbsolutePath(path: string): boolean {
  return path.startsWith('/') || /^[A-Za-z]:\//.test(path)
}

export function isMarkdownPath(path: string): boolean {
  return /\.md$/i.test(path)
}

export function pathKey(path: string): string {
  return /^[A-Za-z]:\//.test(path) ? path.toLowerCase() : path
}

/** Compare canonical paths case-sensitively, since Windows can have case-sensitive directories. */
export function relativeToRoot(root: string, path: string, canonical = false): string | null {
  const base = normalizePath(root)
  const target = normalizePath(path)
  if (!base || !target || !isAbsolutePath(base) || !isAbsolutePath(target)) return null
  const prefix = base.endsWith('/') ? base : base + '/'
  const comparable = canonical ? (value: string) => value.replace(/^[A-Z]:/, (drive) => drive.toLowerCase()) : pathKey
  return comparable(target).startsWith(comparable(prefix)) && target.length > prefix.length ? target.slice(prefix.length) : null
}
