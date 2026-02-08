import { XMLParser } from 'fast-xml-parser'
import type { Listing } from './types'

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
      const id = guid || link

      if (!title || !link || !id) return null

      const description = item?.description?.toString()
      const priceEuro = extractPrice(title) ?? extractPrice(description)
      const surfaceM2 = extractSurface(title) ?? extractSurface(description)

      return {
        id: `${sourceId}:${id}`,
        title,
        url: link,
        sourceId,
        priceEuro,
        surfaceM2,
        city: undefined,
        publishedAt: item?.pubDate?.toString()
      }
    })
    .filter(Boolean) as Listing[]
}
