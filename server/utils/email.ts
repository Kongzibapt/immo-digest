import type { Listing } from './types'

export const buildDigestHtml = (listings: Listing[], zoneLabel: string) => {
  const items = listings
    .map(
      (listing) => `
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #eee;">
            <a href="${listing.url}" style="color:#2a2a3b;text-decoration:none;font-weight:600;">
              ${listing.title}
            </a>
            <div style="color:#8a8aa6;font-size:12px;margin-top:4px;">
              ${listing.priceEuro ? `${listing.priceEuro} €` : 'Prix NC'} ·
              ${listing.surfaceM2 ? `${listing.surfaceM2} m²` : 'Surface NC'} ·
              Source: ${listing.sourceId}
            </div>
          </td>
        </tr>
      `
    )
    .join('')

  return `
    <div style="font-family:'Space Grotesk', Arial, sans-serif;background:#f7f5ff;padding:24px;">
      <div style="max-width:640px;margin:0 auto;background:#fff;border-radius:16px;padding:24px;">
        <h2 style="margin:0 0 8px;">Immo Digest</h2>
        <p style="margin:0 0 16px;color:#8a8aa6;">Zone: ${zoneLabel}</p>
        <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
          ${items || '<tr><td>Aucune nouvelle annonce.</td></tr>'}
        </table>
      </div>
    </div>
  `
}
