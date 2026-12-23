import { getCurrentUser, getData, getLibraries, getTorrents } from '@/lib/api'
import { staticPageMetadata } from '@/lib/pageMetadata'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import AddTorrentClient from './AddTorrentClient'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  return staticPageMetadata('TitleAudiobookshelfAddTorrent')
}

export default async function AddTorrentPage({ params }: { params: Promise<{ library: string }> }) {
  const { library: libraryId } = await params
  const [currentUser, librariesResponse] = await getData(getCurrentUser(), getLibraries())

  const isAdmin = currentUser?.user?.type === 'admin' || currentUser?.user?.type === 'root'
  const library = librariesResponse?.libraries?.find((l) => l.id === libraryId)
  if (!isAdmin || library?.mediaType === 'podcast') {
    redirect(`/library/${libraryId}`)
  }

  const [{ torrents }] = await getData(getTorrents())

  return <AddTorrentClient initialTorrents={torrents} />
}
