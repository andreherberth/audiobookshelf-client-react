'use client'

import { useCallback, useEffect, useState } from 'react'

import Btn from '@/components/ui/Btn'
import Dropdown from '@/components/ui/Dropdown'
import ProgressIndicator from '@/components/ui/ProgressIndicator'
import TextInput from '@/components/ui/TextInput'
import FilePicker from '@/components/widgets/FilePicker'
import { useLibrary } from '@/contexts/LibraryContext'
import { useSocketEvent } from '@/contexts/SocketContext'
import { useGlobalToast } from '@/contexts/ToastContext'
import { useTypeSafeTranslations } from '@/hooks/useTypeSafeTranslations'
import { bytesPretty } from '@/lib/string'
import type { TorrentDownload } from '@/types/torrent'
import { cancelTorrentAction, getTorrentsAction, retryTorrentAction } from './actions'

export default function AddTorrentClient({ initialTorrents }: { initialTorrents: TorrentDownload[] }) {
  const t = useTypeSafeTranslations()
  const { showToast } = useGlobalToast()
  const { library } = useLibrary()

  const firstFolderId = library.folders?.[0]?.id
  const [folderId, setFolderId] = useState<string | undefined>(firstFolderId)
  const [magnet, setMagnet] = useState('')
  const [torrentFile, setTorrentFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [series, setSeries] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  const [torrents, setTorrents] = useState<TorrentDownload[]>(initialTorrents)

  useEffect(() => {
    setFolderId(firstFolderId)
  }, [firstFolderId])

  const handleUpdate = useCallback((torrent: TorrentDownload) => {
    setTorrents((current) =>
      current.some((item) => item.id === torrent.id) ? current.map((item) => (item.id === torrent.id ? torrent : item)) : [...current, torrent]
    )
  }, [])

  const handleRemoved = useCallback(({ id }: { id: string }) => {
    setTorrents((current) => current.filter((item) => item.id !== id))
  }, [])

  useSocketEvent<TorrentDownload>('torrent_update', handleUpdate)
  useSocketEvent<{ id: string }>('torrent_removed', handleRemoved)

  const refresh = async () => {
    const response = await getTorrentsAction()
    setTorrents(response.torrents)
  }

  const handleAdd = async () => {
    const formData = new FormData()
    formData.set('library', library.id)
    formData.set('folder', folderId ?? '')
    formData.set('title', title.trim())
    formData.set('author', author.trim())
    formData.set('series', series.trim())
    if (torrentFile) {
      formData.set('torrent', torrentFile)
    } else {
      formData.set('magnet', magnet.trim())
    }

    setIsAdding(true)
    try {
      const response = await fetch('/internal-api/torrents', { method: 'POST', body: formData })
      if (!response.ok) {
        const data = await response.json().catch(() => null)
        showToast(data?.error || t('ToastTorrentAddFailed'), { type: 'error' })
        return
      }
      setMagnet('')
      setTorrentFile(null)
      setTitle('')
      setAuthor('')
      setSeries('')
      await refresh()
    } catch (error) {
      console.error('Failed to add torrent', error)
      showToast(t('ToastTorrentAddFailed'), { type: 'error' })
    } finally {
      setIsAdding(false)
    }
  }

  const runAction = async (action: (id: string) => Promise<unknown>, id: string) => {
    try {
      await action(id)
      await refresh()
    } catch (error) {
      console.error('Torrent action failed', error)
      showToast(t('ToastFailedToUpdate'), { type: 'error' })
    }
  }

  const getStatus = (torrent: TorrentDownload) => {
    if (torrent.status === 'metadata') return t('LabelTorrentFetchingDetails')
    if (torrent.status === 'moving') return t('LabelTorrentMoving')
    if (torrent.status === 'failed') return torrent.error
    return t('LabelTorrentDownloading', { 0: `${bytesPretty(torrent.downloadSpeed)}/s`, 1: torrent.numPeers })
  }

  const libraryTorrents = torrents.filter((torrent) => torrent.libraryId === library.id)
  const canAdd = !!folderId && (!!torrentFile || magnet.trim().startsWith('magnet:?'))

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 p-4 md:p-8">
      <h1 className="text-xl font-semibold">{t('HeaderAddFromTorrent')}</h1>

      <div>
        <label className="mb-1 block px-1 text-sm font-medium">{t('LabelFolder')}</label>
        <Dropdown
          items={library.folders?.map((folder) => ({ value: folder.id, text: folder.fullPath }))}
          value={folderId}
          onChange={(value) => setFolderId(value as string)}
        />
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[200px] flex-1">
          <TextInput label={t('LabelMagnetLink')} value={magnet} disabled={!!torrentFile} onChange={setMagnet} />
        </div>
        <FilePicker accept=".torrent" onFilesSelected={(files) => setTorrentFile(files[0] ?? null)}>
          {t('ButtonChooseTorrentFile')}
        </FilePicker>
      </div>
      {torrentFile && (
        <div className="flex items-center gap-2">
          <p className="min-w-0 truncate text-sm">{torrentFile.name}</p>
          <Btn size="small" onClick={() => setTorrentFile(null)}>
            {t('ButtonRemove')}
          </Btn>
        </div>
      )}

      <div className="grid gap-2 md:grid-cols-3">
        <TextInput label={t('LabelTitle')} placeholder={t('LabelTorrentTitlePlaceholder')} value={title} onChange={setTitle} />
        <TextInput label={t('LabelAuthor')} value={author} onChange={setAuthor} />
        <TextInput label={t('LabelSeries')} value={series} onChange={setSeries} />
      </div>

      <div className="flex justify-end">
        <Btn color="bg-success text-success-foreground" disabled={!canAdd || isAdding} loading={isAdding} onClick={handleAdd}>
          {t('ButtonAdd')}
        </Btn>
      </div>

      {libraryTorrents.length > 0 && (
        <ul className="space-y-3">
          {libraryTorrents.map((torrent) => (
            <li key={torrent.id} className="border-border rounded-md border p-4">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{torrent.title || torrent.name}</p>
                  <p className={torrent.status === 'failed' ? 'text-error text-sm' : 'text-foreground-muted text-sm'}>
                    {getStatus(torrent)}
                    {torrent.size > 0 && ` · ${bytesPretty(torrent.size)}`}
                  </p>
                </div>
                {torrent.canRetry && (
                  <Btn size="small" onClick={() => runAction(retryTorrentAction, torrent.id)}>
                    {t('ButtonRetry')}
                  </Btn>
                )}
                <Btn size="small" onClick={() => runAction(cancelTorrentAction, torrent.id)}>
                  {torrent.status === 'failed' ? t('ButtonRemove') : t('ButtonCancel')}
                </Btn>
              </div>
              {torrent.status === 'downloading' && <ProgressIndicator progress={torrent.progress * 100} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
