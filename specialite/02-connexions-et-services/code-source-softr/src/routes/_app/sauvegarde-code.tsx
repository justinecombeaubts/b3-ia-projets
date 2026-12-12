import { createFileRoute } from '@tanstack/react-router'
import { definePage, guardRoute, pageHead } from '@softr/sdk'
import { useServerFn } from '@tanstack/react-start'
import { useCallback, useEffect, useState } from 'react'
import {
  Archive,
  Download,
  FileCheck2,
  LoaderCircle,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import {
  sourceArchiveInfo,
  sourceArchiveChunk,
} from '#/server/source-archive.ts'
import { Button } from '#/components/ui/button.tsx'
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from '#/components/ui/card.tsx'

const pageSettings = definePage({
  visibility: {
    userGroupTypes: ['LOGGED_IN_USERS'],
    customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
  },
  title: 'Sauvegarder le code source | nocturne.tech_',
})
export const Route = createFileRoute('/_app/sauvegarde-code')({
  beforeLoad: guardRoute(pageSettings),
  head: pageHead(pageSettings),
  component: SourceBackupPage,
})

type HistoryItem = {
  id: string
  filename: string
  createdAt: string
  sourceFiles: number
  sha256: string
  size: number
  blob: Blob
}
type HistorySummary = Omit<HistoryItem, 'blob'>
const HISTORY_DATABASE = 'nocturne-tech-backups-v1'
const HISTORY_STORE = 'archives'
const MAX_HISTORY = 10

function openBackupDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(HISTORY_DATABASE, 1)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(HISTORY_STORE))
        db.createObjectStore(HISTORY_STORE, { keyPath: 'id' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () =>
      reject(request.error ?? new Error('Stockage local indisponible'))
  })
}

async function listLocalBackups(): Promise<HistorySummary[]> {
  const db = await openBackupDb()
  try {
    return await new Promise<HistorySummary[]>((resolve, reject) => {
      const transaction = db.transaction(HISTORY_STORE, 'readonly')
      const request = transaction.objectStore(HISTORY_STORE).getAll()
      request.onsuccess = () => {
        const stored = (request.result as HistoryItem[]).map(
          ({ blob: _blob, ...rest }) => rest,
        )
        resolve(stored.sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
      }
      request.onerror = () => reject(request.error)
    })
  } finally {
    db.close()
  }
}
async function saveLocalBackup(item: HistoryItem): Promise<void> {
  const db = await openBackupDb()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(HISTORY_STORE, 'readwrite')
      const store = tx.objectStore(HISTORY_STORE)
      const request = store.getAll()
      request.onsuccess = () => {
        const existing = (request.result as HistoryItem[]).sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt),
        )
        store.put(item)
        // Retenir au maximum les 10 derniers instantanés locaux
        for (const expired of existing.slice(MAX_HISTORY - 1))
          store.delete(expired.id)
      }
      request.onerror = () => tx.abort()
      tx.oncomplete = () => resolve()
      tx.onerror = () =>
        reject(tx.error ?? new Error('Impossible de sauvegarder localement'))
      tx.onabort = () =>
        reject(tx.error ?? new Error('Stockage local interrompu'))
    })
  } finally {
    db.close()
  }
}
async function readLocalBackup(id: string): Promise<HistoryItem | undefined> {
  const db = await openBackupDb()
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(HISTORY_STORE, 'readonly')
      const req = tx.objectStore(HISTORY_STORE).get(id)
      req.onsuccess = () => resolve(req.result as HistoryItem | undefined)
      req.onerror = () => reject(req.error)
    })
  } finally {
    db.close()
  }
}
async function removeLocalBackup(id: string): Promise<void> {
  const db = await openBackupDb()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(HISTORY_STORE, 'readwrite')
      tx.objectStore(HISTORY_STORE).delete(id)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}
function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const element = document.createElement('a')
  element.href = url
  element.download = filename
  document.body.appendChild(element)
  element.click()
  element.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
function displayDate(value: string) {
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}
function displaySize(size: number) {
  return (size / 1024).toFixed(1).replace('.', ',') + ' Ko'
}

function SourceBackupPage() {
  const getInfo = useServerFn(sourceArchiveInfo)
  const getChunk = useServerFn(sourceArchiveChunk)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [failure, setFailure] = useState('')
  const [storageMessage, setStorageMessage] = useState('')
  const [history, setHistory] = useState<HistorySummary[]>([])
  const [result, setResult] = useState<HistorySummary | null>(null)

  const refreshHistory = useCallback(async () => {
    try {
      setHistory(await listLocalBackups())
      setStorageMessage('')
    } catch {
      setHistory([])
      setStorageMessage('Historique local indisponible sur cet appareil.')
    }
  }, [])
  useEffect(() => {
    void refreshHistory()
  }, [refreshHistory])

  async function createBackup() {
    if (busy) return
    setBusy(true)
    setFailure('')
    setResult(null)
    setProgress('Lecture des fichiers du projet…')
    try {
      const meta = await getInfo()
      const output = new Uint8Array(meta.bytes)
      let offset = 0
      for (let i = 0; i < meta.chunks; i++) {
        setProgress(
          'Création du ZIP : ' + Math.round((100 * i) / meta.chunks) + ' %',
        )
        const chunk = await getChunk({
          data: {
            index: i,
            snapshotTime: meta.snapshotTime,
            expectedSha256: meta.sha256,
          },
        })
        if (
          chunk.index !== i ||
          chunk.totalBytes !== meta.bytes ||
          chunk.sha256 !== meta.sha256
        ) {
          throw new Error(
            'Les fichiers ont changé pendant le téléchargement. Relancez la sauvegarde.',
          )
        }
        const buffer = atob(chunk.base64)
        const bytes = Uint8Array.from(buffer, (char) => char.charCodeAt(0))
        output.set(bytes, offset)
        offset += bytes.length
      }
      if (offset !== meta.bytes) throw new Error('ZIP incomplet')
      setProgress('Vérification SHA-256…')
      const hashBuffer = await crypto.subtle.digest('SHA-256', output)
      const checksum = Array.from(new Uint8Array(hashBuffer))
        .map((value) => value.toString(16).padStart(2, '0'))
        .join('')
      if (checksum !== meta.sha256)
        throw new Error('Contrôle SHA-256 non conforme')
      const blob = new Blob([output], { type: 'application/zip' })
      // Déclencher le téléchargement avant le stockage d'historique :
      // l'indisponibilité d'IndexedDB ne doit jamais bloquer la sauvegarde.
      downloadBlob(blob, meta.filename)
      const item: HistoryItem = {
        id: meta.snapshotTime + '-' + meta.sha256,
        filename: meta.filename,
        createdAt: meta.snapshotTime,
        sourceFiles: meta.sourceFiles,
        sha256: meta.sha256,
        size: meta.bytes,
        blob,
      }
      setResult(item)
      try {
        await saveLocalBackup(item)
        await refreshHistory()
      } catch {
        setStorageMessage(
          'ZIP téléchargé, mais le navigateur n’a pas pu conserver une copie dans l’historique local.',
        )
      }
    } catch (error) {
      setFailure(
        error instanceof Error ? error.message : 'Impossible de créer le ZIP.',
      )
    } finally {
      setProgress('')
      setBusy(false)
    }
  }
  async function redownload(id: string) {
    setFailure('')
    try {
      const item = await readLocalBackup(id)
      if (!item) throw new Error('Sauvegarde introuvable sur cet appareil')
      downloadBlob(item.blob, item.filename)
    } catch (error) {
      setFailure(
        error instanceof Error ? error.message : 'Téléchargement impossible',
      )
    }
  }
  async function forget(id: string) {
    setFailure('')
    try {
      await removeLocalBackup(id)
      await refreshHistory()
    } catch (error) {
      setFailure(
        error instanceof Error
          ? error.message
          : 'Suppression locale impossible',
      )
    }
  }

  return (
    <main className="mx-auto w-full max-w-4xl space-y-7 px-4 py-10 sm:px-8">
      <header className="space-y-3">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          <Archive className="size-4" aria-hidden="true" /> Sauvegarde
          administrateur
        </p>
        <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
          Exporter le code source
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          Les nouveaux fichiers sont détectés automatiquement. Les fichiers
          supprimés ne sont plus inclus. Chaque téléchargement crée un
          instantané ZIP daté et contrôlé.
        </p>
      </header>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileCheck2
              className="size-5 shrink-0 text-primary"
              aria-hidden="true"
            />{' '}
            Sauvegarde complète du code
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Code source, styles et configuration du projet accessibles dans
            Softr, avec manifeste, tailles et SHA-256. Aucun workflow ou dossier
            client n’est exporté.
          </p>
          <Button
            type="button"
            disabled={busy}
            onClick={createBackup}
            className="w-full sm:w-auto"
          >
            {busy ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <Download className="size-4" />
            )}
            {busy
              ? 'Sauvegarde en cours…'
              : 'Créer et télécharger un nouveau ZIP'}
          </Button>
          {progress && (
            <p className="text-sm text-muted-foreground" role="status">
              {progress}
            </p>
          )}
          {failure && (
            <p className="text-sm text-destructive" role="alert">
              {failure}
            </p>
          )}
          {result && (
            <div
              className="rounded-lg border border-border bg-secondary p-4 text-sm"
              role="status"
            >
              <p className="font-medium">
                ZIP contrôlé : {result.sourceFiles} fichiers.
              </p>
              <p className="mt-1 break-all text-muted-foreground">
                {result.filename}
              </p>
              <p className="mt-1 break-all font-mono text-xs text-muted-foreground">
                SHA-256 : {result.sha256}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Historique local des sauvegardes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Les 10 derniers ZIP sont conservés dans ce navigateur, sur cet
            appareil uniquement. Ils ne sont pas synchronisés sur Softr, ni
            transférés entre appareils. Effacer les données du navigateur peut
            supprimer cet historique.
          </p>
          {storageMessage && (
            <p role="status" className="text-sm text-muted-foreground">
              {storageMessage}
            </p>
          )}
          {history.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
              Aucun ZIP enregistré dans ce navigateur. Créez une première
              sauvegarde.
            </p>
          ) : (
            <ul className="space-y-3">
              {history.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-semibold">
                      {displayDate(item.createdAt)}
                    </p>
                    <p className="break-all text-xs text-muted-foreground">
                      {item.filename}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.sourceFiles} fichiers · {displaySize(item.size)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void redownload(item.id)}
                    >
                      <Download className="size-4" /> Télécharger
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void forget(item.id)}
                      aria-label={
                        'Retirer de l’historique local la sauvegarde du ' +
                        displayDate(item.createdAt)
                      }
                    >
                      <Trash2 className="size-4" /> Retirer
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <div className="flex gap-3 rounded-xl border border-border p-5 text-sm leading-relaxed text-muted-foreground">
        <ShieldCheck
          className="mt-0.5 size-5 shrink-0 text-primary"
          aria-hidden="true"
        />
        <p>
          Accès réservé aux administrateurs. La création d’un ZIP ne modifie
          aucun fichier, aucune demande et aucun workflow. Le moteur interne de
          Softr, les données clients et les identifiants privés ne font pas
          partie de l’archive. Une copie ZIP téléchargée reste figée à sa date
          de création.
        </p>
      </div>
    </main>
  )
}
