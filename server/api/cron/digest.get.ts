import { defineEventHandler, getHeader, getQuery, setResponseStatus } from 'h3'
import { SEARCH } from '../../config/search'
import { fetchHtmlListings, fetchRss } from '../../utils/fetchers'
import { buildDigestHtml } from '../../utils/email'
import { getStore } from '../../utils/store'
import type { Listing } from '../../utils/types'

const normalizeText = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

const matchesDistrict = (text: string) => {
  const normalized = normalizeText(text)
  return SEARCH.zone.districts.some((district) =>
    district.keywords.some((keyword) => normalized.includes(normalizeText(keyword)))
  )
}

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
    for (const source of SEARCH.sources) {
      if (source.type === 'rss') {
        const listings = await fetchRss(source.id, source.url)
        collected.push(...listings)
        continue
      }

      if (source.type === 'html') {
        const listings = await fetchHtmlListings({
          id: source.id,
          url: source.url,
          strategy: source.strategy
        })
        collected.push(...listings)
        continue
      }

      console.warn(`[cron] Source non supportée: ${source.id}. TODO.`)
    }

    const filtered = collected.filter((listing) => {
      const postalCode = listing.postalCode?.trim()
      const okPostal = postalCode ? SEARCH.zone.postalCodes.includes(postalCode) : true

      const textBlob = [
        listing.title,
        listing.address,
        listing.description,
        listing.city,
        listing.postalCode
      ]
        .filter(Boolean)
        .join(' ')

      const okDistrict = matchesDistrict(textBlob)

      if (!okDistrict && okPostal) {
        const normalized = normalizeText(textBlob)
        if (normalized.includes('nice')) {
          console.debug('[cron] Listing sans district matché, à analyser', listing.url)
        }
      }

      let okPrice = true
      if (typeof listing.priceEuro === 'number') {
        okPrice = listing.priceEuro <= SEARCH.filters.priceMaxEur
      } else {
        console.warn('[cron] Listing sans prix', listing.url)
      }

      let okM2 = true
      if (typeof listing.surfaceM2 === 'number') {
        okM2 = listing.surfaceM2 >= SEARCH.filters.areaMinM2
      } else {
        console.warn('[cron] Listing sans surface', listing.url)
      }

      return okPostal && okDistrict && okPrice && okM2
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

    const html = buildDigestHtml(deduped, `${SEARCH.zone.city} · ${SEARCH.transaction}`)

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
