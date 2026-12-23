'use server'

import * as api from '@/lib/api'

export async function getTorrentsAction() {
  return api.getTorrents()
}

export async function cancelTorrentAction(id: string) {
  return api.cancelTorrent(id)
}

export async function retryTorrentAction(id: string) {
  return api.retryTorrent(id)
}
