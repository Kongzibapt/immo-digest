export type SourceConfig = {
  id: string
  label: string
  type: 'rss' | 'html'
  url: string
}

export const SEARCH_ZONE = {
  label: 'Paris intra-muros',
  notes: 'Ajuster la zone en fonction des besoins.'
}

export const SOURCES: SourceConfig[] = [
  {
    id: 'example-rss',
    label: 'Exemple RSS',
    type: 'rss',
    url: 'https://example.com/listings.rss'
  }
  // TODO: Ajouter d’autres agences RSS ou HTML (pas de scraping headless).
]
