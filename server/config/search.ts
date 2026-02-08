export type District = {
  id?: number
  name: string
  keywords: string[]
}

export type SourceConfig = {
  id: string
  name: string
  type: 'rss' | 'html'
  url: string
  strategy?: string
}

export type SearchConfig = {
  transaction: 'buy'
  filters: {
    priceMaxEur: number
    areaMinM2: number
  }
  zone: {
    city: string
    postalCodes: string[]
    districts: District[]
  }
  sources: SourceConfig[]
}

export const SEARCH: SearchConfig = {
  transaction: 'buy',
  filters: {
    priceMaxEur: 300000,
    areaMinM2: 45
  },
  zone: {
    city: 'Nice',
    postalCodes: ['06000', '06100', '06200', '06300'],
    districts: [
      { id: 15, name: 'Libération', keywords: ['libération', 'gare du sud'] },
      { id: 17, name: 'Carabacel', keywords: ['carabacel'] },
      { id: 18, name: 'Vernier', keywords: ['vernier'] },
      { id: 19, name: 'Le Piol', keywords: ['le piol', 'piol'] },
      {
        id: 22,
        name: 'Médecin',
        keywords: ['jean médecin', 'medecin', 'massena', 'durandy']
      },
      { id: 23, name: 'Thiers', keywords: ['thiers', 'gare', 'avenue thiers'] },
      {
        id: 24,
        name: 'Rue de France',
        keywords: ['rue de france', 'promenade des anglais']
      },
      { id: 25, name: 'Gambetta', keywords: ['gambetta'] },
      {
        name: "Carré d'Or",
        keywords: [
          "carré d'or",
          "carre d'or",
          'carre dor',
          'carré dor',
          'place massena',
          'massena'
        ]
      },
      {
        name: 'Musiciens',
        keywords: ['musiciens', 'quartier des musiciens', 'rossini', 'verdi', 'gounod']
      },
      {
        name: 'Fleurs',
        keywords: [
          'fleurs',
          'rue des fleurs',
          'boulevard francois grosso',
          'françois grosso',
          'grosso'
        ]
      }
    ]
  },
  sources: [
    {
      id: 'foncia-nice-html',
      name: 'Foncia (Nice) — exemple HTML',
      type: 'html',
      url: 'https://fr.foncia.com/achat/nice-06',
      strategy: 'foncia'
    }
    // TODO: Ajouter d’autres agences via RSS / sitemap / HTML.
  ]
}
