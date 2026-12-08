import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, test } from 'node:test'
import { AccountStore } from './AccountStore.js'
import { handleAccountRequest } from './routes.js'

const temporaryDirectories = []

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

async function createAuthTestServer(databasePath) {
  const accountStore = new AccountStore(databasePath)
  const server = createServer((request, response) => {
    handleAccountRequest(request, response, accountStore).catch((error) => {
      response.writeHead(500, { 'Content-Type': 'application/json' })
      response.end(JSON.stringify({ error: error.message }))
    })
  })

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  let closePromise

  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    accountStore,
    close: () => {
      if (closePromise) return closePromise
      const closing = new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve())
      })
      server.closeAllConnections()
      closePromise = closing.then(() => accountStore.close())
      return closePromise
    },
  }
}

async function postJson(baseUrl, route, body, cookie) {
  const response = await fetch(`${baseUrl}${route}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: JSON.stringify(body),
  })

  return {
    response,
    body: response.status === 204 ? null : await response.json(),
    setCookie: response.headers.get('set-cookie'),
  }
}

function cookiePair(setCookie) {
  return setCookie.split(';')[0]
}

test('registers a customer, persists the session, and logs out', async (context) => {
  const directory = mkdtempSync(join(tmpdir(), 'hotel-accounts-'))
  temporaryDirectories.push(directory)
  const databasePath = join(directory, 'accounts.sqlite')
  const firstServer = await createAuthTestServer(databasePath)
  context.after(() => firstServer.close())

  const registration = await postJson(firstServer.baseUrl, '/api/auth/register', {
    email: '  Guest@Example.com ',
    password: 'a-strong-password',
    role: 'admin',
  })
  assert.equal(registration.response.status, 201)
  assert.equal(registration.body.email, 'guest@example.com')
  assert.equal(registration.body.role, 'customer')
  assert.equal(registration.body.canAccessStaff, true)
  assert.match(registration.setCookie, /HttpOnly/)
  assert.match(registration.setCookie, /SameSite=Lax/)
  assert.doesNotMatch(registration.setCookie, /Secure/)

  const cookie = cookiePair(registration.setCookie)
  const currentUser = await fetch(`${firstServer.baseUrl}/api/auth/me`, {
    headers: { Cookie: cookie },
  })
  assert.equal(currentUser.status, 200)
  const currentUserBody = await currentUser.json()
  assert.equal(currentUserBody.email, 'guest@example.com')
  assert.equal(currentUserBody.canAccessStaff, true)

  const duplicate = await postJson(firstServer.baseUrl, '/api/auth/register', {
    email: 'guest@example.com',
    password: 'another-strong-password',
  })
  assert.equal(duplicate.response.status, 409)

  const wrongPassword = await postJson(firstServer.baseUrl, '/api/auth/login', {
    email: 'guest@example.com',
    password: 'incorrect-password',
  })
  assert.equal(wrongPassword.response.status, 401)

  await firstServer.close()
  const restartedServer = await createAuthTestServer(databasePath)
  context.after(() => restartedServer.close())
  const persistedSession = await fetch(`${restartedServer.baseUrl}/api/auth/me`, {
    headers: { Cookie: cookie },
  })
  assert.equal(persistedSession.status, 200)

  const login = await postJson(restartedServer.baseUrl, '/api/auth/login', {
    email: 'GUEST@example.com',
    password: 'a-strong-password',
  }, cookie)
  assert.equal(login.response.status, 200)
  assert.equal(login.body.role, 'customer')
  assert.equal(login.body.canAccessStaff, true)
  const loginCookie = cookiePair(login.setCookie)

  const rotatedSession = await fetch(`${restartedServer.baseUrl}/api/auth/me`, {
    headers: { Cookie: cookie },
  })
  assert.equal(rotatedSession.status, 204)

  const logout = await postJson(restartedServer.baseUrl, '/api/auth/logout', {}, loginCookie)
  assert.equal(logout.response.status, 200)
  assert.match(logout.setCookie, /Max-Age=0/)
  const loggedOut = await fetch(`${restartedServer.baseUrl}/api/auth/me`, {
    headers: { Cookie: cookie },
  })
  assert.equal(loggedOut.status, 204)
  await restartedServer.close()
})

test('rejects short passwords and invalid email addresses', async (context) => {
  const server = await createAuthTestServer(':memory:')
  context.after(() => server.close())

  const shortPassword = await postJson(server.baseUrl, '/api/auth/register', {
    email: 'guest@example.com',
    password: 'short',
  })
  assert.equal(shortPassword.response.status, 400)

  const invalidEmail = await postJson(server.baseUrl, '/api/auth/register', {
    email: 'not-an-email',
    password: 'a-strong-password',
  })
  assert.equal(invalidEmail.response.status, 400)
  await server.close()
})
