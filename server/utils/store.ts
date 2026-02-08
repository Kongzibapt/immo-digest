import { createClient } from '@vercel/kv'

const DEFAULT_KEY = 'immo-digest:sent'

export type Store = {
  has: (id: string) => Promise<boolean>
  mark: (id: string) => Promise<void>
  markMany: (ids: string[]) => Promise<void>
}

class MemoryStore implements Store {
  private readonly sent = new Set<string>()

  async has(id: string) {
    return this.sent.has(id)
  }

  async mark(id: string) {
    this.sent.add(id)
  }

  async markMany(ids: string[]) {
    ids.forEach((id) => this.sent.add(id))
  }
}

class KvStore implements Store {
  private readonly key: string
  private readonly client: ReturnType<typeof createClient>

  constructor(url: string, token: string, key = DEFAULT_KEY) {
    this.key = key
    this.client = createClient({ url, token })
  }

  async has(id: string) {
    const result = await this.client.sismember(this.key, id)
    return result === 1
  }

  async mark(id: string) {
    await this.client.sadd(this.key, id)
  }

  async markMany(ids: string[]) {
    if (!ids.length) return
    await this.client.sadd(this.key, ...ids)
  }
}

export const getStore = () => {
  const url = process.env.KV_REST_API_URL
  const token = process.env.KV_REST_API_TOKEN

  if (url && token) {
    return new KvStore(url, token)
  }

  return new MemoryStore()
}
