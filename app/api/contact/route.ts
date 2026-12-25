import { createHash } from 'node:crypto'
import { isIP } from 'node:net'
import nodemailer from 'nodemailer'
import { z } from 'zod'
import sanitizeHtml from 'sanitize-html'

const singleLine = z
  .string()
  .trim()
  .max(100)
  .regex(/^[^\p{Cc}\u2028\u2029]*$/u)
const contactSchema = z.strictObject({
  name: singleLine.min(1),
  email: z.string().trim().max(254).pipe(z.email()),
  occupation: singleLine.optional(),
  organization: singleLine.optional(),
  purpose: z.string().trim().max(150).optional(),
  message: z.string().trim().min(1).max(5000),
  bot_field: z.literal('').optional(),
})

const WINDOW_MS = 60_000
const MAX_BYTES = 40 * 1024
const MAX_CLIENTS = 500
const clients = new Map<string, { count: number; submissions: Set<string> }>()
const noStore = { 'Cache-Control': 'no-store' }

function failure(status: number, error: string) {
  const headers = status === 429 ? { ...noStore, 'Retry-After': '60' } : noStore
  return Response.json({ error }, { status, headers })
}

function takeSlot(req: Request) {
  // Only use a single client address behind a proxy configured to overwrite it.
  const trusted = process.env.VERCEL === '1' || process.env.TRUST_PROXY === '1'
  const address = trusted ? req.headers.get('x-real-ip')?.trim() : undefined
  const key = address && isIP(address) ? address : 'shared'
  let client = clients.get(key)
  if (!client) {
    if (clients.size >= MAX_CLIENTS) return
    client = { count: 0, submissions: new Set() }
    clients.set(key, client)
    setTimeout(() => clients.delete(key), WINDOW_MS).unref()
  }
  if (client.count >= 3) return
  client.count++
  return client
}

async function readSubmission(req: Request) {
  // Enforce the byte budget even for a streamed body without a declared size.
  if (Number(req.headers.get('content-length')) > MAX_BYTES) return failure(413, 'Message too large.')
  const reader = req.body?.getReader()
  if (!reader) return failure(400, 'A message is required.')
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let text = ''
  let bytes = 0
  let expired = false
  const cancel = () => void reader.cancel().catch(() => {})
  const timer = setTimeout(() => {
    expired = true
    cancel()
  }, 8000)
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (expired) return failure(408, 'Submission timed out.')
      if (done) break
      bytes += value.byteLength
      if (bytes > MAX_BYTES) {
        cancel()
        return failure(413, 'Message too large.')
      }
      text += decoder.decode(value, { stream: true })
    }
    const result = contactSchema.safeParse(JSON.parse(text + decoder.decode()))
    if (result.success) return result.data
    return failure(400, 'Check your name, email and message.')
  } catch {
    return failure(400, 'Could not read the submission.')
  } finally {
    clearTimeout(timer)
    reader.releaseLock()
  }
}

export async function POST(req: Request) {
  const origin = req.headers.get('origin')
  const site = req.headers.get('sec-fetch-site')
  const url = new URL(req.url)
  const host = req.headers.get('host') || url.host
  if ((site && site !== 'same-origin') || (origin && origin !== url.protocol + '//' + host)) {
    return failure(403, 'Please use the contact form on this site.')
  }
  const type = req.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase()
  if (type !== 'application/json' || req.headers.has('content-encoding')) {
    return failure(415, 'Please enable JavaScript or use the email link.')
  }
  const client = takeSlot(req)
  if (!client) return failure(429, 'Too many requests. Please try again in a minute.')
  const data = await readSubmission(req)
  if (data instanceof Response) return data
  const { name, email, occupation, organization, purpose, message } = data
  if (!process.env.SMTP_EMAIL || !process.env.SMTP_PASSWORD) {
    return failure(503, 'The contact form is temporarily unavailable. Please use the email link.')
  }

  // Keep only a short-lived fingerprint. Allow a retry after a failed delivery.
  const fingerprint = createHash('sha256').update(JSON.stringify(data)).digest('hex')
  if (client.submissions.has(fingerprint)) {
    return failure(409, 'This message was already submitted. Please wait before retrying.')
  }
  client.submissions.add(fingerprint)
  let sent = false
  try {
    const strip = { allowedTags: [], allowedAttributes: {} }
    if (!sanitizeHtml(message, strip).trim() || !sanitizeHtml(name, strip).trim()) {
      return failure(400, 'Please include a name and a message.')
    }

    const transporter = nodemailer.createTransport({
      connectionTimeout: 8000,
      greetingTimeout: 5000,
      socketTimeout: 10000,
      service: 'gmail',
      disableFileAccess: true,
      disableUrlAccess: true,
      auth: {
        user: process.env.SMTP_EMAIL,
        pass: process.env.SMTP_PASSWORD,
      },
    })

    const safeName = sanitizeHtml(name.trim(), strip)
    const safeEmail = sanitizeHtml(email.trim(), strip)
    const safeOccupation = sanitizeHtml(occupation?.trim() || 'Not specified', strip)
    const safeOrganization = sanitizeHtml(organization?.trim() || 'Not specified', strip)
    const safePurpose = sanitizeHtml(purpose?.trim() || 'Not specified', strip)

    let safeMessage = sanitizeHtml(message.trim(), {
      allowedTags: ['b', 'i', 'em', 'strong', 'br'],
      allowedAttributes: {},
    })
    safeMessage = safeMessage.replace(/\n/g, '<br/>')

    const htmlContent = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 672px; margin: 0 auto; padding: 20px; background-color: #f9f9f9; color: #333;">
        <div style="background-color: #ffffff; border-radius: 12px; padding: 30px; box-shadow: 0 4px 6px rgba(0,0,0,0.05); border: 1px solid #eaeaea;">
          <h2 style="margin-top: 0; color: #111; font-size: 24px; border-bottom: 2px solid #f0f0f0; padding-bottom: 15px;">
            New Portfolio Inquiry
          </h2>

          <table style="width: 100%; border-collapse: collapse; margin: 25px 0;">
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #666; width: 120px;"><strong>Name</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; font-weight: 500;">${safeName}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #666;"><strong>Email</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0;"><a href="mailto:${safeEmail}" style="color: #0066cc; text-decoration: none;">${safeEmail}</a></td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #666;"><strong>Occupation</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0;">${safeOccupation}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #666;"><strong>Organization</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0;">${safeOrganization}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #666;"><strong>Purpose</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0;">${safePurpose}</td>
            </tr>
          </table>

          <h3 style="color: #444; font-size: 16px; margin-bottom: 10px;">Message:</h3>
          <div style="background-color: #f5f5f5; padding: 20px; border-radius: 8px; font-size: 15px; line-height: 1.6; border-left: 4px solid #333;">
            ${safeMessage}
          </div>

          <div style="margin-top: 30px; text-align: center; font-size: 12px; color: #999;">
            This email was automatically generated from your portfolio contact form.
          </div>
        </div>
      </div>
    `

    const mailOptions = {
      from: process.env.SMTP_EMAIL,
      to: process.env.SMTP_EMAIL,
      replyTo: email,
      subject: 'New portfolio inquiry',
      html: htmlContent,
    }

    const receipt = await transporter.sendMail(mailOptions)
    if (!receipt.accepted?.length) return failure(502, 'Delivery was not accepted.')
    sent = true
    return Response.json({ sent: true }, { headers: noStore })
  } catch {
    return failure(500, 'Failed to send message.')
  } finally {
    if (!sent) client.submissions.delete(fingerprint)
  }
}
