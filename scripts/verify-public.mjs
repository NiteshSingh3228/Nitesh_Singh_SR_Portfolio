import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

// Check the files that Next actually serves, including ignored files accidentally
// copied back into public. Never print the name or contents of an unknown file.
const approved = new Map(Object.entries(JSON.parse(readFileSync(new URL('./public-assets.json', import.meta.url), 'utf8'))))
for (const entry of readdirSync('public', { recursive: true, withFileTypes: true })) {
  if (entry.isDirectory()) continue
  const file = join(entry.parentPath, entry.name)
  const key = relative('public', file).split(sep).join('/')
  if (!entry.isFile() || !approved.has(key)) throw Error('Unreviewed public asset. Check the public directory before release.')
  const digest = createHash('sha256').update(readFileSync(file)).digest('hex')
  if (approved.get(key) !== digest) throw Error('Public asset changed. Review the replacement before updating its digest.')
  approved.delete(key)
}
if (approved.size) throw Error('A reviewed public asset is missing.')
