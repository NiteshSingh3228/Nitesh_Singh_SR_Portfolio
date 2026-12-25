const configured = process.env.NEXT_PUBLIC_SITE_URL || 'https://nitesh-singh-sr-portfolio.vercel.app'
const url = new URL(configured)
if (
  url.protocol !== 'https:' ||
  url.username ||
  url.password ||
  url.search ||
  url.hash ||
  url.pathname !== '/'
) {
  throw new Error('Set NEXT_PUBLIC_SITE_URL to the public HTTPS origin of the portfolio.')
}
export const siteOrigin = url.origin
