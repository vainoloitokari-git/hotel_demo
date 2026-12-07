import { createServer } from 'node:http'
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs'
import { extname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { AccountStore } from './accounts/AccountStore.js'
import { handleAccountRequest } from './accounts/routes.js'
import { ReservationConflictError, ReservationStore } from './reservations/ReservationStore.js'
import { handleReservationRequest } from './reservations/routes.js'

const serverDirectory = fileURLToPath(new URL('.', import.meta.url))
const staticDirectory = resolve(serverDirectory, '../dist')
const databasePath = process.env.DB_PATH || resolve(serverDirectory, '../data/hotel.sqlite')
const port = Number(process.env.PORT || 3001)

mkdirSync(resolve(databasePath, '..'), { recursive: true })
const accounts = new AccountStore(databasePath)
const reservations = new ReservationStore(databasePath)

function sendJson(response, statusCode, value) {
  response.writeHead(statusCode, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
  })
  response.end(value === undefined ? undefined : JSON.stringify(value))
}

function contentTypeFor(path) {
  const extension = extname(path)
  const contentTypes = new Map([
    ['.css', 'text/css; charset=utf-8'],
    ['.html', 'text/html; charset=utf-8'],
    ['.ico', 'image/x-icon'],
    ['.js', 'text/javascript; charset=utf-8'],
    ['.json', 'application/json; charset=utf-8'],
    ['.png', 'image/png'],
    ['.svg', 'image/svg+xml'],
    ['.woff2', 'font/woff2'],
  ])
  return contentTypes.get(extension) || 'application/octet-stream'
}

function serveStatic(request, response, pathname) {
  if (!existsSync(join(staticDirectory, 'index.html'))) {
    sendJson(response, 404, { error: 'API-palvelin toimii, mutta käyttöliittymää ei ole rakennettu.' })
    return
  }

  let decodedPath
  try {
    decodedPath = decodeURIComponent(pathname)
  } catch {
    sendJson(response, 400, { error: 'Virheellinen URL-polku.' })
    return
  }

  const requestedFile = resolve(staticDirectory, `.${decodedPath}`)
  const relativePath = relative(staticDirectory, requestedFile)
  const isWithinStaticDirectory = relativePath === ''
    || (!relativePath.startsWith(`..${sep}`) && relativePath !== '..')
  const filePath = isWithinStaticDirectory && existsSync(requestedFile)
    && statSync(requestedFile).isFile()
    ? requestedFile
    : join(staticDirectory, 'index.html')

  response.writeHead(200, { 'Content-Type': contentTypeFor(filePath) })
  if (request.method === 'HEAD') {
    response.end()
    return
  }
  createReadStream(filePath).pipe(response)
}

async function handleRequest(request, response) {
  const requestUrl = new URL(request.url || '/', 'http://localhost')
  const { pathname } = requestUrl

  if (await handleAccountRequest(request, response, accounts)) return
  if (await handleReservationRequest(request, response, accounts, reservations)) return

  if (pathname.startsWith('/api/')) {
    sendJson(response, 404, { error: 'API-reittiä ei löytynyt.' })
    return
  }

  if (request.method === 'GET' || request.method === 'HEAD') {
    serveStatic(request, response, pathname)
    return
  }

  sendJson(response, 405, { error: 'HTTP-metodia ei tueta.' })
}

const server = createServer((request, response) => {
  handleRequest(request, response).catch((error) => {
    if (error instanceof ReservationConflictError) {
      sendJson(response, 409, { error: error.message })
      return
    }

    if (error.statusCode) {
      sendJson(response, error.statusCode, { error: error.message })
      return
    }

    console.error('Request failed:', error)
    sendJson(response, 500, { error: 'Palvelimella tapahtui virhe.' })
  })
})

server.listen(port, '0.0.0.0', () => {
  console.log(`Hotel API listening on port ${port}`)
})

function closeServer() {
  server.close(() => {
    accounts.close()
    reservations.close()
    process.exit(0)
  })
}

process.on('SIGINT', closeServer)
process.on('SIGTERM', closeServer)
