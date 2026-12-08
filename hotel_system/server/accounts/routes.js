import { createHash, randomBytes } from 'node:crypto'
import { DuplicateEmailError } from './AccountStore.js'
import { presentAccount } from './access.js'
import { hashPassword, verifyPassword } from './passwords.js'
import { validateLogin, validateRegistration } from './validation.js'

const sessionCookieName = 'hotel_session'
const sessionLifetimeMs = 7 * 24 * 60 * 60 * 1000
const fakeSalt = Buffer.alloc(16)
const fakePasswordHash = Buffer.alloc(64)

function hashSessionToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

function getSessionToken(request) {
  const cookieHeader = request.headers.cookie || ''
  const cookie = cookieHeader.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${sessionCookieName}=`))

  return cookie ? cookie.slice(sessionCookieName.length + 1) : null
}

function cookieAttributes(maxAge) {
  const attributes = [
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
  ]
  if (process.env.NODE_ENV === 'production' || process.env.COOKIE_SECURE === 'true') {
    attributes.push('Secure')
  }
  return attributes.join('; ')
}

function sendJson(response, statusCode, value, headers = {}) {
  response.writeHead(statusCode, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    ...headers,
  })
  response.end(value === undefined ? undefined : JSON.stringify(value))
}

async function readJsonBody(request) {
  const chunks = []
  let byteLength = 0

  for await (const chunk of request) {
    byteLength += chunk.length
    if (byteLength > 16_384) {
      return { error: 'Pyynnön sisältö on liian suuri.', statusCode: 413 }
    }
    chunks.push(chunk)
  }

  try {
    return { value: JSON.parse(Buffer.concat(chunks).toString('utf8')) }
  } catch {
    return { error: 'Pyynnön JSON-sisältö ei ole kelvollinen.', statusCode: 400 }
  }
}

function createSession(accountStore, account, request, response) {
  const previousToken = getSessionToken(request)
  if (previousToken) accountStore.deleteSession(hashSessionToken(previousToken))

  const token = randomBytes(32).toString('base64url')
  accountStore.createSession(
    hashSessionToken(token),
    account.id,
    Date.now() + sessionLifetimeMs,
  )

  response.setHeader('Set-Cookie', `${sessionCookieName}=${token}; ${cookieAttributes(
    Math.floor(sessionLifetimeMs / 1000),
  )}`)
}

function clearSession(accountStore, request, response) {
  const token = getSessionToken(request)
  if (token) accountStore.deleteSession(hashSessionToken(token))
  response.setHeader('Set-Cookie', `${sessionCookieName}=; ${cookieAttributes(0)}`)
}

export function getAuthenticatedAccount(accountStore, request) {
  const token = getSessionToken(request)
  return token ? accountStore.findAccountBySession(hashSessionToken(token)) : null
}

export async function handleAccountRequest(request, response, accountStore) {
  const { pathname } = new URL(request.url || '/', 'http://localhost')

  if (pathname === '/api/auth/register' && request.method === 'POST') {
    const body = await readJsonBody(request)
    if (body.error) {
      sendJson(response, body.statusCode, { error: body.error })
      return true
    }

    const validation = validateRegistration(body.value)
    if (validation.error) {
      sendJson(response, 400, { error: validation.error })
      return true
    }

    const { salt, hash } = await hashPassword(validation.value.password)
    let account
    try {
      account = accountStore.createCustomer(validation.value.email, salt, hash)
    } catch (error) {
      if (!(error instanceof DuplicateEmailError)) throw error
      sendJson(response, 409, { error: error.message })
      return true
    }

    createSession(accountStore, account, request, response)
    sendJson(response, 201, presentAccount(account))
    return true
  }

  if (pathname === '/api/auth/login' && request.method === 'POST') {
    const body = await readJsonBody(request)
    if (body.error) {
      sendJson(response, body.statusCode, { error: body.error })
      return true
    }

    const validation = validateLogin(body.value)
    if (validation.error) {
      sendJson(response, 400, { error: validation.error })
      return true
    }

    const credentials = accountStore.findCredentialsByEmail(validation.value.email)
    const passwordMatches = await verifyPassword(
      validation.value.password,
      credentials?.passwordSalt || fakeSalt,
      credentials?.passwordHash || fakePasswordHash,
    )
    if (!credentials || !passwordMatches) {
      sendJson(response, 401, { error: 'Sähköposti tai salasana on väärin.' })
      return true
    }

    createSession(accountStore, credentials, request, response)
    sendJson(response, 200, presentAccount({
      id: credentials.id,
      email: credentials.email,
      role: credentials.role,
    }))
    return true
  }

  if (pathname === '/api/auth/logout' && request.method === 'POST') {
    clearSession(accountStore, request, response)
    sendJson(response, 200, { ok: true })
    return true
  }

  if (pathname === '/api/auth/me' && request.method === 'GET') {
    const account = getAuthenticatedAccount(accountStore, request)
    if (!account) {
      response.writeHead(204, { 'Cache-Control': 'no-store' })
      response.end()
      return true
    }

    sendJson(response, 200, presentAccount(account))
    return true
  }

  if (pathname.startsWith('/api/auth/')) {
    sendJson(response, 404, { error: 'Tilin API-reittiä ei löytynyt.' })
    return true
  }

  return false
}
