import type { Metadata, Viewport } from 'next'
import Script from 'next/script'
import { siteOrigin } from '@/lib/site'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/jetbrains-mono'
import './globals.css'
import './alpine.css'

const title = 'Nitesh Singh | Applied ML & Data Analytics'
const description =
  'Computer science undergraduate in Gurugram. Explore my work on earthquake damage, road defects, traffic signals and sales data.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: siteOrigin },
  openGraph: { title, description, type: 'website', url: siteOrigin },
}

export const viewport: Viewport = { colorScheme: 'dark', themeColor: '#09121e' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Script id="home-on-refresh" strategy="beforeInteractive">
          {`
            if (performance.getEntriesByType('navigation')[0]?.type === 'reload') {
              const previous = history.scrollRestoration
              history.scrollRestoration = 'manual'
              if (location.hash) history.replaceState(history.state, '', location.pathname + location.search)
              window.scrollTo(0, 0)
              // Chrome can restore the previous offset just after pageshow.
              const finishReload = () => requestAnimationFrame(() => {
                window.scrollTo(0, 0)
                history.scrollRestoration = previous
              })
              if (document.readyState === 'complete') finishReload()
              else window.addEventListener('pageshow', finishReload, { once: true })
            }
          `}
        </Script>
        {children}
      </body>
    </html>
  )
}
