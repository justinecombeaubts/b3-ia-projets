import { createServerFn } from '@tanstack/react-start'
import { readdir, readFile, lstat } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { createHash } from 'node:crypto'
import { deflateRawSync, inflateRawSync } from 'node:zlib'
import { z } from 'zod'

/**
 * Export dynamique en lecture seule. N'ouvre aucune base de données.
 * Chaque téléchargement reconstitue le ZIP depuis les fichiers courants du projet.
 * Les morceaux d'un même téléchargement doivent avoir le même horodatage et SHA-256.
 */
const ADMIN_GROUP_ID = '750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'
const ROOT = process.cwd()
const CHUNK_BYTES = 48 * 1024
const MAX_FILES = 2000
const MAX_FILE_BYTES = 15 * 1024 * 1024
const MAX_TOTAL_BYTES = 65 * 1024 * 1024
const SOURCE_FOLDERS = new Set([
  'src',
  'app',
  'public',
  'docs',
  'scripts',
  'tests',
  'assets',
  'config',
])
const HIDDEN_EXCLUSIONS = new Set([
  '.git',
  '.env',
  '.next',
  '.output',
  '.cache',
  '.turbo',
  '.vercel',
  '.vite',
  '.softr',
  '.DS_Store',
])
const EXCLUDED_FOLDERS = new Set([
  'node_modules',
  'dist',
  'build',
  'coverage',
  'tmp',
  'temp',
  'out',
  '.git',
  '.next',
  '.output',
  '.cache',
  '.turbo',
  '.vercel',
  '.vite',
  '.softr',
])
const EXCLUDED_FILES = new Set([
  '.npmrc',
  '.pypirc',
  '.netrc',
  '.pem',
  '.key',
  'id_rsa',
  'id_ed25519',
])
const ROOT_FILE_EXTENSIONS =
  /\.(?:[cm]?[jt]sx?|json|jsonc|css|scss|sass|md|mdx|html|ya?ml|toml|d\.ts|lock|txt|svg)$/i
type ArchiveEntry = { path: string; bytes: Buffer }

function checkAdmin(context: { user?: { userGroupIds?: string[] } | null }) {
  if (!context.user?.userGroupIds?.includes(ADMIN_GROUP_ID))
    throw new Error('Accès réservé aux administrateurs')
}
function isExcluded(name: string) {
  return (
    name.startsWith('.') ||
    HIDDEN_EXCLUSIONS.has(name) ||
    EXCLUDED_FILES.has(name) ||
    name.endsWith('.pem') ||
    name.endsWith('.key') ||
    name.endsWith('.crt') ||
    name.endsWith('.p12') ||
    name.endsWith('.pfx')
  )
}
function sha256(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex')
}
function crc32(data: Buffer): number {
  let crc = 0xffffffff
  for (const value of data) {
    crc ^= value
    for (let i = 0; i < 8; i++)
      crc = ((crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)) >>> 0
  }
  return (crc ^ 0xffffffff) >>> 0
}

async function discoverFiles(): Promise<ArchiveEntry[]> {
  const files: ArchiveEntry[] = []
  let accumulatedBytes = 0

  async function addFile(fullPath: string) {
    const stats = await lstat(fullPath)
    if (!stats.isFile() || stats.isSymbolicLink()) return
    const rel = relative(ROOT, fullPath).split(sep).join('/')
    if (rel.startsWith('..') || rel.startsWith('/'))
      throw new Error('Chemin non autorisé')
    if (stats.size > MAX_FILE_BYTES)
      throw new Error('Fichier trop volumineux : ' + rel)
    accumulatedBytes += stats.size
    if (accumulatedBytes > MAX_TOTAL_BYTES)
      throw new Error('Taille totale de sauvegarde trop élevée')
    const bytes = await readFile(fullPath)
    files.push({ path: rel, bytes })
    if (files.length > MAX_FILES)
      throw new Error('Trop de fichiers pour cet export')
  }

  async function explore(folder: string) {
    const entries = await readdir(folder, { withFileTypes: true })
    for (const entry of entries) {
      if (isExcluded(entry.name) || EXCLUDED_FOLDERS.has(entry.name)) continue
      const location = join(folder, entry.name)
      if (entry.isSymbolicLink()) continue
      if (entry.isDirectory()) await explore(location)
      else if (entry.isFile()) await addFile(location)
    }
  }

  for (const entry of await readdir(ROOT, { withFileTypes: true })) {
    if (
      isExcluded(entry.name) ||
      EXCLUDED_FOLDERS.has(entry.name) ||
      entry.isSymbolicLink()
    )
      continue
    const fullPath = join(ROOT, entry.name)
    if (entry.isDirectory() && SOURCE_FOLDERS.has(entry.name)) {
      await explore(fullPath)
    } else if (entry.isFile() && ROOT_FILE_EXTENSIONS.test(entry.name)) {
      await addFile(fullPath)
    }
  }
  files.sort((a, b) => a.path.localeCompare(b.path))
  if (
    !files.some((f) => f.path === 'src/server/source-archive.ts') ||
    !files.some((f) => f.path === 'src/routes/_app/sauvegarde-code.tsx')
  ) {
    throw new Error('Inventaire incomplet : code de sauvegarde introuvable')
  }
  return files
}

function zipEntries(entries: ArchiveEntry[]): Buffer {
  if (entries.length >= 65536) throw new Error('ZIP64 non pris en charge')
  const chunks: Buffer[] = []
  const central: Buffer[] = []
  let offset = 0
  for (const { path, bytes } of entries) {
    const name = Buffer.from(path, 'utf8')
    const compressed = deflateRawSync(bytes, { level: 9 })
    if (!inflateRawSync(compressed).equals(bytes))
      throw new Error('Échec du contrôle ZIP : ' + path)
    const crc = crc32(bytes)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(0x0800, 6)
    local.writeUInt16LE(8, 8)
    local.writeUInt16LE(0, 10)
    local.writeUInt16LE(0x5d75, 12)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(compressed.length, 18)
    local.writeUInt32LE(bytes.length, 22)
    local.writeUInt16LE(name.length, 26)
    chunks.push(local, name, compressed)

    const item = Buffer.alloc(46)
    item.writeUInt32LE(0x02014b50, 0)
    item.writeUInt16LE(20, 4)
    item.writeUInt16LE(20, 6)
    item.writeUInt16LE(0x0800, 8)
    item.writeUInt16LE(8, 10)
    item.writeUInt16LE(0, 12)
    item.writeUInt16LE(0x5d75, 14)
    item.writeUInt32LE(crc, 16)
    item.writeUInt32LE(compressed.length, 20)
    item.writeUInt32LE(bytes.length, 24)
    item.writeUInt16LE(name.length, 28)
    item.writeUInt32LE(offset, 42)
    central.push(item, name)
    offset += local.length + name.length + compressed.length
  }
  const centralSize = central.reduce((sum, b) => sum + b.length, 0)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(entries.length, 8)
  end.writeUInt16LE(entries.length, 10)
  end.writeUInt32LE(centralSize, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...chunks, ...central, end])
}

async function buildArchive(timestamp: string) {
  const source = await discoverFiles()
  const inventory = source.map((f) => ({
    path: f.path,
    bytes: f.bytes.length,
    sha256: sha256(f.bytes),
  }))
  const manifest = {
    application: 'nocturne.tech_',
    applicationId: '01f9767f-2de6-4224-898b-082ebf73e003',
    createdAt: timestamp,
    sourceFiles: source.length,
    includedFiles: source.length,
    scope:
      'Fichiers locaux du projet accessibles en lecture dans la racine de l’application',
    exclusions: [
      'node_modules, fichiers temporaires, build et caches',
      'fichiers .env, clés et certificats',
      'comptes et dossiers clients',
      'workflows et moteur interne Softr',
    ],
    files: inventory,
  }
  const readme = [
    '# Sauvegarde du code — nocturne.tech_',
    '',
    'Créée le ' + timestamp + '.',
    source.length +
      ' fichiers source inclus, plus BACKUP_MANIFEST.json et README_SAUVEGARDE.md.',
    'Chaque fichier est contrôlé par son empreinte SHA-256.',
    '',
    'Cette archive n’exporte pas les données clients, les comptes, les workflows de Justine',
    'ou le moteur propriétaire de Softr. Une migration hors Softr requiert des adaptations.',
    '',
    'Le fichier ZIP téléchargé est un instantané : il ne change pas après son téléchargement.',
    'Le prochain téléchargement générera un nouvel instantané à partir des fichiers actuels.',
    '',
  ].join('\n')
  const entries = [
    ...source,
    {
      path: 'BACKUP_MANIFEST.json',
      bytes: Buffer.from(JSON.stringify(manifest, null, 2) + '\n', 'utf8'),
    },
    { path: 'README_SAUVEGARDE.md', bytes: Buffer.from(readme, 'utf8') },
  ]
  const zip = zipEntries(entries)
  const stamp = timestamp
    .replace(/[-:]/g, '')
    .replace('T', '-')
    .replace(/\.\d{3}Z$/, 'Z')
  return {
    zip,
    info: {
      filename: 'nocturne-tech-code-source-' + stamp + '.zip',
      sourceFiles: source.length,
      archiveEntries: entries.length,
      bytes: zip.length,
      sha256: sha256(zip),
      chunks: Math.ceil(zip.length / CHUNK_BYTES),
      snapshotTime: timestamp,
    },
  }
}

export const sourceArchiveInventory = createServerFn().handler(
  async ({ context }) => {
    checkAdmin(context)
    return (await discoverFiles()).map((file) => file.path)
  },
)

export const sourceArchiveInfo = createServerFn().handler(
  async ({ context }) => {
    checkAdmin(context)
    return (await buildArchive(new Date().toISOString())).info
  },
)

export const sourceArchiveChunk = createServerFn()
  .validator(
    z.object({
      index: z.number().int().nonnegative(),
      snapshotTime: z.string().datetime({ offset: true }),
      expectedSha256: z.string().regex(/^[a-f0-9]{64}$/),
    }),
  )
  .handler(async ({ context, data }) => {
    checkAdmin(context)
    const { zip, info } = await buildArchive(data.snapshotTime)
    if (info.sha256 !== data.expectedSha256) {
      throw new Error(
        'Le projet a changé pendant la sauvegarde. Recommencez pour créer un instantané cohérent.',
      )
    }
    if (data.index >= info.chunks) throw new Error('Index de bloc ZIP invalide')
    return {
      index: data.index,
      base64: zip
        .subarray(data.index * CHUNK_BYTES, (data.index + 1) * CHUNK_BYTES)
        .toString('base64'),
      totalBytes: info.bytes,
      sha256: info.sha256,
    }
  })
