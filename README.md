# immo-digest

App Nuxt 4 + Vue 3 + Tailwind v4 pour envoyer un digest d'annonces immobilières via un cron Vercel.

## Prérequis

- Node.js 20+
- Un compte Vercel
- Un compte Resend

## Installation

```bash
npm install
```

## Variables d'environnement

Créer un fichier `.env` :

```
CRON_SECRET=change-me
RESEND_API_KEY=your-resend-key
MAIL_FROM=Digest <digest@votredomaine.com>
MAIL_TO=you@votredomaine.com

# Optionnel: Vercel KV
KV_REST_API_URL=
KV_REST_API_TOKEN=
```

## Développement local

```bash
npm run dev
```

Test manuel de l'endpoint :

```bash
curl "http://localhost:3000/api/cron/digest?secret=change-me"
```

## Déploiement Vercel

1. Pousser le dépôt sur GitHub/GitLab.
2. Importer le projet dans Vercel.
3. Renseigner les variables d'environnement.
4. Déployer. Le cron est configuré en UTC dans `vercel.json`.

## Notes

- Les filtres UI sont persistés côté client mais ne pilotent pas encore le cron (v1).
- Les critères du cron sont codés en dur dans l'endpoint (PRICE_MAX=300000, M2_MIN=45).
- Les sources HTML sont mentionnées uniquement avec un TODO (pas de scraping headless).
