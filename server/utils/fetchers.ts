import { XMLParser } from 'fast-xml-parser'
import * as cheerio from 'cheerio'
import type { Listing } from './types'
import { hashStringFNV1a } from './hash'

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: ''
})

const parseNumber = (input?: string): number | undefined => {
  if (!input) return undefined
  const match = input.replace(/\s/g, '').match(/(\d+[\d.,]*)/)
  if (!match) return undefined
  const normalized = match[1].replace(/\./g, '').replace(',', '.')
  const value = Number.parseFloat(normalized)
  return Number.isFinite(value) ? value : undefined
}

const extractPrice = (text?: string): number | undefined => {
  if (!text) return undefined
  const euroMatch = text.match(/(\d[\d\s.,]*)\s?€/)?.[1]
  return parseNumber(euroMatch)
}

const extractSurface = (text?: string): number | undefined => {
  if (!text) return undefined
  const surfaceMatch = text.match(/(\d[\d\s.,]*)\s?m²/)?.[1]
  return parseNumber(surfaceMatch)
}

const normalizeWhitespace = (value?: string) => value?.replace(/\s+/g, ' ').trim()

const buildListingId = (sourceId: string, rawId?: string, url?: string) => {
  const stable = rawId || url || ''
  if (!stable) return `${sourceId}:${hashStringFNV1a(`${sourceId}:${Date.now()}`)}`
  const hashed = rawId ? rawId.toString() : hashStringFNV1a(stable)
  return `${sourceId}:${hashed}`
}

export const fetchRss = async (sourceId: string, url: string): Promise<Listing[]> => {
  const xml = await $fetch<string>(url, { method: 'GET' })
  const parsed = parser.parse(xml) as any
  const items = parsed?.rss?.channel?.item ?? []
  const normalized = Array.isArray(items) ? items : [items]

  return normalized
    .map((item: any): Listing | null => {
      const title = item?.title?.toString()?.trim()
      const link = item?.link?.toString()?.trim()
      const guid = item?.guid?.['#text'] || item?.guid?.toString()

      if (!title || !link) return null

      const description = item?.description?.toString()
      const priceEuro = extractPrice(title) ?? extractPrice(description)
      const surfaceM2 = extractSurface(title) ?? extractSurface(description)

      return {
        id: buildListingId(sourceId, guid, link),
        title,
        url: link,
        sourceId,
        priceEuro,
        surfaceM2,
        description,
        publishedAt: item?.pubDate?.toString()
      }
    })
    .filter(Boolean) as Listing[]
}

type HtmlStrategy = (html: string, sourceId: string, sourceUrl: string) => Listing[]

type HtmlSource = {
  id: string
  url: string
  strategy?: string
}

const buildListingFromHtml = (sourceId: string, payload: Partial<Listing>) => {
  const url = payload.url
  const id = buildListingId(sourceId, payload.id, url)
  if (!payload.title || !url) return null

  return {
    id,
    title: payload.title,
    url,
    sourceId,
    priceEuro: payload.priceEuro,
    surfaceM2: payload.surfaceM2,
    city: payload.city,
    address: payload.address,
    postalCode: payload.postalCode,
    description: payload.description,
    publishedAt: payload.publishedAt
  } satisfies Listing
}

const extractWithFonciaStrategy: HtmlStrategy = (html, sourceId, sourceUrl) => {
  const $ = cheerio.load(html)
  const listings: Listing[] = []

  const candidates = [
    '[data-testid="listing-card"]',
    '[data-testid="product-card"]',
    'article',
    '.listing-card',
    '.search-result'
  ]

  let nodes = $(candidates.join(', '))
  if (!nodes.length) {
    nodes = $('a[href*="/achat/"]')
  }

  nodes.each((_, element) => {
    const node = $(element)
    const linkNode = node.is('a') ? node : node.find('a').first()
    const href = linkNode.attr('href')

    if (!href) return

    const absoluteUrl = href.startsWith('http') ? href : new URL(href, sourceUrl).toString()
    const title =
      normalizeWhitespace(node.find('h2, h3, .title, .card-title').first().text()) ||
      normalizeWhitespace(linkNode.text())

    if (!title) return

    const description = normalizeWhitespace(node.find('p, .description').first().text())
    const detailsText = normalizeWhitespace(node.text())
    const priceEuro = extractPrice(detailsText)
    const surfaceM2 = extractSurface(detailsText)
    const address = normalizeWhitespace(node.find('[class*="address"], .location').first().text())

    const listing = buildListingFromHtml(sourceId, {
      title,
      url: absoluteUrl,
      description,
      priceEuro,
      surfaceM2,
      address
    })

    if (listing) listings.push(listing)
  })

  return listings
}

const HTML_STRATEGIES: Record<string, HtmlStrategy> = {
  foncia: extractWithFonciaStrategy
}

export const fetchHtmlListings = async (source: HtmlSource): Promise<Listing[]> => {
  const strategy = source.strategy ? HTML_STRATEGIES[source.strategy] : undefined
  if (!strategy) {
    console.warn(`[fetchHtmlListings] Unknown strategy: ${source.strategy ?? 'none'}`)
    return []
  }

  try {
    const html = await $fetch<string>(source.url, {
      method: 'GET',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 13_6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8'
      },
      retry: 2,
      retryDelay: 500
    })

    return strategy(html, source.id, source.url)
  } catch (error) {
    console.warn('[fetchHtmlListings] failed', source.url, error)
    return []
  }
}
