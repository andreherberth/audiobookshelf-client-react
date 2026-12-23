import { getServerBaseUrl } from '@/lib/api'
import { proxyMultipartUploadRoute } from '@/lib/proxyMultipartUpload'
import { cookies } from 'next/headers'
import { NextRequest } from 'next/server'
import { rejectCrossOriginRequest } from '@/lib/sameOriginRequest'

/**
 * Proxy endpoint for adding a torrent (magnet link or .torrent file).
 */
export async function POST(request: NextRequest) {
  const rejected = rejectCrossOriginRequest(request)
  if (rejected) return rejected

  const cookieStore = await cookies()
  const backendUrl = `${getServerBaseUrl()}/api/torrents`

  return proxyMultipartUploadRoute(request, backendUrl, cookieStore, {
    logLabel: 'TorrentUploadProxy',
    errorMessage: 'Failed to add torrent',
    forwardJsonResponse: true
  })
}
