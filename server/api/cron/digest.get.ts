import { defineEventHandler, getHeader, getQuery, setResponseStatus } from 'h3'
import { SOURCES, SEARCH_ZONE } from '../../config/search'
import { fetchRss } from '../../utils/fetchers'
import { buildDigestHtml } from '../../utils/email'
import { getStore } from '../../utils/store'
import type { Listing } from '../../utils/types'

const PRICE_MAX = 1200
const M2_MIN = 35

export default defineEventHandler(async (event) => {
  const runtimeConfig = useRuntimeConfig()
  const query = getQuery(event)
  const secret = (query.secret as string | undefined) || getHeader(event, 'x-cron-secret')

  if (!secret || secret !== runtimeConfig.cronSecret) {
    setResponseStatus(event, 401)
    return { ok: false, error: 'Unauthorized' }
  }

  const store = getStore()
  const collected: Listing[] = []

  try {
    for (const source of SOURCES) {
      if (source.type === 'rss') {
        const listings = await fetchRss(source.id, source.url)
        collected.push(...listings)
        continue
      }

      console.warn(`[cron] Source HTML non supportée: ${source.id}. TODO.`)
    }

    const filtered = collected.filter((listing) => {
      const priceOk = listing.priceEuro ? listing.priceEuro <= PRICE_MAX : true
      const surfaceOk = listing.surfaceM2 ? listing.surfaceM2 >= M2_MIN : true
      return priceOk && surfaceOk
    })

    // TODO: Lire les filtres depuis un stockage partagé si besoin.

    const deduped: Listing[] = []
    for (const listing of filtered) {
      const alreadySent = await store.has(listing.id)
      if (!alreadySent) deduped.push(listing)
    }

    if (deduped.length === 0) {
      return {
        ok: true,
        sent: 0,
        collected: collected.length,
        filtered: filtered.length
      }
    }

    const html = buildDigestHtml(deduped, SEARCH_ZONE.label)

    if (!runtimeConfig.resendApiKey || !runtimeConfig.mailFrom || !runtimeConfig.mailTo) {
      throw new Error('Missing mail configuration')
    }

    await $fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${runtimeConfig.resendApiKey}`
      },
      body: {
        from: runtimeConfig.mailFrom,
        to: runtimeConfig.mailTo,
        subject: `Immo Digest · ${deduped.length} nouvelles annonces`,
        html
      }
    })

    await store.markMany(deduped.map((listing) => listing.id))

    return {
      ok: true,
      sent: deduped.length,
      collected: collected.length,
      filtered: filtered.length
    }
  } catch (error) {
    console.error('[cron] digest failed', error)
    setResponseStatus(event, 500)
    return { ok: false, error: 'Digest failed' }
  }
})
