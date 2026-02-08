import { defineNuxtConfig } from 'nuxt/config'

export default defineNuxtConfig({
  modules: ['@nuxtjs/tailwindcss'],
  css: ['~/assets/css/main.css'],
  nitro: {
    preset: 'vercel'
  },
  runtimeConfig: {
    cronSecret: process.env.CRON_SECRET || '',
    resendApiKey: process.env.RESEND_API_KEY || '',
    mailFrom: process.env.MAIL_FROM || '',
    mailTo: process.env.MAIL_TO || '',
    kv: {
      url: process.env.KV_REST_API_URL || '',
      token: process.env.KV_REST_API_TOKEN || ''
    }
  },
  typescript: {
    strict: true
  }
})
