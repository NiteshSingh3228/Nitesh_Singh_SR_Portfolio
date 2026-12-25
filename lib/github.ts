export async function getLanguages() {
  const languages = new Map<string, string>()
  try {
    const result = await fetch('https://api.github.com/users/NiteshSingh3228/repos?per_page=100', {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(2000),
      redirect: 'error',
    })
    if (!result.ok) return languages
    const data = await result.json()
    if (Array.isArray(data)) {
      for (const item of data.slice(0, 100)) {
        if (
          typeof item?.language === 'string' &&
          item.language.length <= 64 &&
          typeof item.html_url === 'string'
        ) {
          languages.set(item.html_url, item.language)
        }
      }
    }
  } catch {
    /* The reviewed repository links render even when GitHub is offline. */
  }
  return languages
}
