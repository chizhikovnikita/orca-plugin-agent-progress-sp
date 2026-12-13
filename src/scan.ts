// Lecteur du disque : lit les fichiers Superpowers d'un workspace avec un cache par date et taille.
import { readdir, readFile, realpath, stat } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { isAbsolutePath, isMarkdownPath, normalizePath, relativeToRoot } from './model/paths'
import type { DocFile, WorkspaceFiles } from './model/workstream'

export type ScanFs = {
  readdir(path: string): Promise<string[]>
  realpath(path: string): Promise<string>
  stat(path: string): Promise<{ mtimeMs: number; size: number; isFile(): boolean; isDirectory(): boolean }>
  readFile(path: string, encoding: 'utf8'): Promise<string>
}

export const nodeScanFs: ScanFs = {
  readdir,
  realpath,
  stat,
  readFile,
}

type CacheEntry = { mtimeMs: number; size: number; text: string }

/** Taille maximale lue : 1 Mio. */
const MAX_FILE_BYTES = 1_048_576

const DOC_KINDS = ['intents', 'specs', 'plans'] as const
type CanonicalRoot = { path: string; real: string }

/** ENOENT, ou ENOTDIR quand un parent du chemin est un fichier : dans les deux cas, rien à lire. */
function isNotFound(error: unknown): boolean {
  return typeof error === 'object' && error !== null && ['ENOENT', 'ENOTDIR', 'ELOOP'].includes((error as { code?: string }).code ?? '')
}

export function createScanner(fs: ScanFs = nodeScanFs): {
  scanWorkspace(root: string): Promise<WorkspaceFiles>
  readExternal(paths: readonly string[], roots: readonly string[]): Promise<Record<string, DocFile>>
  editorPath(root: string, relative: string): Promise<string | null>
} {
  const cache = new Map<string, CacheEntry>()

  async function realPath(path: string): Promise<string | null> {
    try {
      return await fs.realpath(path)
    } catch (error) {
      if (isNotFound(error)) return null
      throw error
    }
  }

  async function canonicalRoot(path: string): Promise<CanonicalRoot | null> {
    if (!isAbsolute(path) || !normalizePath(path)) return null
    const real = await realPath(path)
    return real && isAbsolute(real) && normalizePath(real) ? { path, real } : null
  }

  async function confinedPath(root: CanonicalRoot, path: string): Promise<string | null> {
    if (!isAbsolute(path) || relativeToRoot(root.path, path) === null) return null
    // Проверяем фактический путь до доступа к файлу или каталогу, включая символьные ссылки и Windows junction.
    const real = await realPath(path)
    return real && relativeToRoot(root.real, real, true) !== null ? real : null
  }

  /** Un dossier absent vaut une liste vide ; toute autre erreur remonte. */
  async function listDir(root: CanonicalRoot, dir: string): Promise<string[]> {
    const real = await confinedPath(root, dir)
    if (!real) return []
    try {
      return (await fs.readdir(real)).sort()
    } catch (error) {
      if (isNotFound(error)) return []
      throw error
    }
  }

  /** Lit un fichier via le cache ; null si le chemin n'existe pas (ou disparaît entre deux appels) ou n'est pas un fichier. */
  async function readDoc(root: CanonicalRoot, path: string): Promise<DocFile | null> {
    if (!isMarkdownPath(path)) return null
    const real = await confinedPath(root, path)
    if (!real || !isMarkdownPath(real)) return null
    let info
    try {
      info = await fs.stat(real)
    } catch (error) {
      if (isNotFound(error)) return null
      throw error
    }
    // Un fichier trop gros n'est pas un document Superpowers (le plus gros observé : 98,6 Ko) : absent, jamais lu.
    if (!info.isFile() || info.size > MAX_FILE_BYTES) return null
    const cached = cache.get(real)
    if (cached && cached.mtimeMs === info.mtimeMs && cached.size === info.size) {
      return { path, text: cached.text, mtimeMs: info.mtimeMs }
    }
    let text: string
    try {
      text = await fs.readFile(real, 'utf8')
    } catch (error) {
      if (isNotFound(error)) return null
      throw error
    }
    cache.set(real, { mtimeMs: info.mtimeMs, size: info.size, text })
    return { path, text, mtimeMs: info.mtimeMs }
  }

  async function readAll(root: CanonicalRoot, paths: string[]): Promise<DocFile[]> {
    const docs = await Promise.all(paths.map((path) => readDoc(root, path)))
    return docs.filter((doc): doc is DocFile => doc !== null)
  }

  async function scanDocs(root: CanonicalRoot, kind: (typeof DOC_KINDS)[number]): Promise<DocFile[]> {
    const dir = join(root.path, 'docs', 'superpowers', kind)
    const names = await listDir(root, dir)
    return readAll(root, names.filter(isMarkdownPath).map((name) => join(dir, name)))
  }

  async function scanLedgers(root: CanonicalRoot): Promise<DocFile[]> {
    const sddDir = join(root.path, '.superpowers', 'sdd')
    const names = await listDir(root, sddDir)
    // Ancien emplacement, puis un progress.md par sous-dossier ; les sous-dossiers sans ledger sont ignorés.
    const candidates = [join(sddDir, 'progress.md')]
    for (const name of names) {
      if (name === 'progress.md') continue
      candidates.push(join(sddDir, name, 'progress.md'))
    }
    return readAll(root, candidates)
  }

  return {
    async scanWorkspace(path) {
      const root = await canonicalRoot(path)
      if (!root) return { intents: [], specs: [], plans: [], ledgers: [] }
      const [intents, specs, plans, ledgers] = await Promise.all([
        scanDocs(root, 'intents'),
        scanDocs(root, 'specs'),
        scanDocs(root, 'plans'),
        scanLedgers(root),
      ])
      return { intents, specs, plans, ledgers }
    },

    async readExternal(paths, roots) {
      const canonical = new Map<string, CanonicalRoot | null>()
      const result: Record<string, DocFile> = {}
      for (const path of paths) {
        if (!isMarkdownPath(path)) continue
        const owner = roots.filter((root) => relativeToRoot(root, path) !== null).sort((a, b) => b.length - a.length)[0]
        if (!owner) continue
        // Un fichier désigné par un document ne doit jamais bloquer le projet : toute erreur de lecture vaut « absent ».
        try {
          if (!canonical.has(owner)) canonical.set(owner, await canonicalRoot(owner))
          const root = canonical.get(owner)
          const doc = root && await readDoc(root, path)
          if (doc) result[path] = doc
        } catch {
          continue
        }
      }
      return result
    },

    async editorPath(path, relative) {
      const normalized = normalizePath(relative)
      if (!normalized || isAbsolutePath(normalized) || !isMarkdownPath(normalized)) return null
      try {
        const root = await canonicalRoot(path)
        const real = root && await confinedPath(root, join(path, normalized))
        if (!root || !real || !isMarkdownPath(real) || !(await fs.stat(real)).isFile()) return null
        return relativeToRoot(root.real, real, true)
      } catch {
        return null
      }
    },
  }
}
