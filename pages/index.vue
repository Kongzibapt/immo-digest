<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'

type UiFilters = {
  priceMax: number | null
  surfaceMin: number | null
}

const STORAGE_KEY = 'immo:filters'

const priceMax = ref<number | null>(300000)
const surfaceMin = ref<number | null>(45)

const saveFilters = () => {
  const payload: UiFilters = {
    priceMax: priceMax.value,
    surfaceMin: surfaceMin.value
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
}

const loadFilters = () => {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return
  try {
    const parsed = JSON.parse(raw) as UiFilters
    priceMax.value = typeof parsed.priceMax === 'number' ? parsed.priceMax : null
    surfaceMin.value = typeof parsed.surfaceMin === 'number' ? parsed.surfaceMin : null
  } catch {
    // ignore invalid storage
  }
}

onMounted(() => {
  loadFilters()
})

watch([priceMax, surfaceMin], () => {
  saveFilters()
})

useHead({
  title: 'Immo Digest',
  meta: [{ name: 'description', content: 'Alertes immobilières minimalistes.' }],
  link: [
    {
      rel: 'stylesheet',
      href: 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap'
    }
  ]
})
</script>

<template>
  <main class="min-h-screen px-6 py-16">
    <section class="mx-auto max-w-2xl space-y-10">
      <header class="space-y-3">
        <span class="badge">immo-digest</span>
        <h1 class="text-4xl font-semibold tracking-tight md:text-5xl">Suivi d'annonces immobilier.</h1>
        <p class="text-base text-[color:var(--pastel-subtle)]">
          Ajuste tes filtres personnels. Ces valeurs ne pilotent pas encore le cron (v1).
        </p>
      </header>

      <div class="container-card rounded-3xl p-8">
        <div class="grid gap-6 md:grid-cols-2">
          <label class="space-y-2">
            <span class="text-sm font-semibold uppercase tracking-wide text-[color:var(--pastel-subtle)]">Prix max (€)</span>
            <input
              v-model.number="priceMax"
              type="number"
              min="0"
              step="50"
              class="input"
              placeholder="300000"
            />
          </label>

          <label class="space-y-2">
            <span class="text-sm font-semibold uppercase tracking-wide text-[color:var(--pastel-subtle)]">Surface min (m²)</span>
            <input
              v-model.number="surfaceMin"
              type="number"
              min="0"
              step="1"
              class="input"
              placeholder="45"
            />
          </label>
        </div>

        <div class="mt-8 rounded-2xl bg-white/70 p-4 text-sm text-[color:var(--pastel-subtle)]">
          <p>Persisté en local via <code>localStorage</code> (clé <code>immo:filters</code>).</p>
        </div>
      </div>
    </section>
  </main>
</template>
