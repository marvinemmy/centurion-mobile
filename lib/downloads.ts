import * as FileSystem from 'expo-file-system'

// Use type assertion — documentDirectory exists on legacy API
const fs = FileSystem as any
const DOWNLOAD_DIR: string | undefined = fs.documentDirectory
  ? fs.documentDirectory + 'downloads/'
  : undefined

async function ensureDir() {
  if (!DOWNLOAD_DIR) return
  const info = await FileSystem.getInfoAsync(DOWNLOAD_DIR)
  if (!info.exists) await FileSystem.makeDirectoryAsync(DOWNLOAD_DIR, { intermediates: true })
}

function localPath(id: string): string | null {
  if (!DOWNLOAD_DIR) return null
  return DOWNLOAD_DIR + id.replace(/[^a-z0-9]/gi, '_') + '.mp3'
}

export async function isDownloaded(id: string): Promise<boolean> {
  const path = localPath(id)
  if (!path) return false
  try {
    const info = await FileSystem.getInfoAsync(path)
    return info.exists
  } catch { return false }
}

export async function getLocalUri(id: string): Promise<string | null> {
  const path = localPath(id)
  if (!path) return null
  try {
    const info = await FileSystem.getInfoAsync(path)
    return info.exists ? path : null
  } catch { return null }
}

export async function downloadAudio(
  id: string,
  remoteUri: string,
  onProgress?: (fraction: number) => void
): Promise<string> {
  await ensureDir()
  const dest = localPath(id)
  if (!dest) throw new Error('File system unavailable')

  const callback = onProgress
    ? (data: any) => {
        if (data.totalBytesExpectedToWrite > 0)
          onProgress(data.totalBytesWritten / data.totalBytesExpectedToWrite)
      }
    : undefined

  const dl = (FileSystem as any).createDownloadResumable(remoteUri, dest, {}, callback)
  const result = await dl.downloadAsync()
  if (!result) throw new Error('Download failed')
  return result.uri
}

export async function deleteDownload(id: string): Promise<void> {
  const path = localPath(id)
  if (!path) return
  try {
    const info = await FileSystem.getInfoAsync(path)
    if (info.exists) await FileSystem.deleteAsync(path)
  } catch {}
}

export async function getDownloadedSize(): Promise<string> {
  try {
    if (!DOWNLOAD_DIR) return '0 MB'
    const info = await FileSystem.getInfoAsync(DOWNLOAD_DIR)
    if (!info.exists) return '0 MB'
    const files = await FileSystem.readDirectoryAsync(DOWNLOAD_DIR)
    let total = 0
    for (const file of files) {
      try {
        const fi = await FileSystem.getInfoAsync(DOWNLOAD_DIR + file)
        if (fi.exists && 'size' in fi) total += (fi as any).size ?? 0
      } catch {}
    }
    return total > 1e6 ? `${(total / 1e6).toFixed(1)} MB` : `${(total / 1e3).toFixed(0)} KB`
  } catch { return '0 MB' }
}
