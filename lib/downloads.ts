import * as FileSystem from 'expo-file-system/legacy'

const DOWNLOAD_DIR = (FileSystem as any).documentDirectory
  ? (FileSystem as any).documentDirectory + 'downloads/'
  : undefined

async function ensureDir() {
  if (!DOWNLOAD_DIR) return
  const info = await FileSystem.getInfoAsync(DOWNLOAD_DIR)
  if (!info.exists) await FileSystem.makeDirectoryAsync(DOWNLOAD_DIR, { intermediates: true })
}

function localPath(id: string) {
  if (!DOWNLOAD_DIR) return ''
  return DOWNLOAD_DIR + id.replace(/[^a-z0-9]/gi, '_') + '.mp3'
}

export async function isDownloaded(id: string): Promise<boolean> {
  const path = localPath(id)
  if (!path) return false
  const info = await FileSystem.getInfoAsync(path)
  return info.exists
}

export async function getLocalUri(id: string): Promise<string | null> {
  const path = localPath(id)
  if (!path) return null
  const info = await FileSystem.getInfoAsync(path)
  return info.exists ? path : null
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
    ? ({ totalBytesWritten, totalBytesExpectedToWrite }: { totalBytesWritten: number; totalBytesExpectedToWrite: number }) => {
        if (totalBytesExpectedToWrite > 0)
          onProgress(totalBytesWritten / totalBytesExpectedToWrite)
      }
    : undefined

  const dl = FileSystem.createDownloadResumable(remoteUri, dest, {}, callback)
  const result = await dl.downloadAsync()
  if (!result) throw new Error('Download failed')
  return result.uri
}

export async function deleteDownload(id: string): Promise<void> {
  const path = localPath(id)
  if (!path) return
  const info = await FileSystem.getInfoAsync(path)
  if (info.exists) await FileSystem.deleteAsync(path)
}

export async function getDownloadedSize(): Promise<string> {
  try {
    if (!DOWNLOAD_DIR) return '0 MB'
    const info = await FileSystem.getInfoAsync(DOWNLOAD_DIR)
    if (!info.exists) return '0 MB'
    // expo-file-system doesn't expose directory size directly — approximate via listing
    const files = await FileSystem.readDirectoryAsync(DOWNLOAD_DIR)
    let total = 0
    for (const file of files) {
      const fi = await FileSystem.getInfoAsync(DOWNLOAD_DIR + file)
      if (fi.exists && 'size' in fi) total += (fi as any).size ?? 0
    }
    return total > 1e6 ? `${(total / 1e6).toFixed(1)} MB` : `${(total / 1e3).toFixed(0)} KB`
  } catch {
    return '0 MB'
  }
}
