export interface TorrentDownload {
  id: string
  status: 'metadata' | 'downloading' | 'moving' | 'failed'
  libraryId: string
  folderId: string
  title: string | null
  author: string | null
  series: string | null
  name: string
  size: number
  /** 0 to 1 */
  progress: number
  /** Bytes per second */
  downloadSpeed: number
  numPeers: number
  error: string | null
  canRetry: boolean
}
