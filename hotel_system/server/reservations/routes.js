import { getAuthenticatedAccount } from '../accounts/routes.js'
import { hasStaffAccess } from '../accounts/access.js'
import { validateAvailabilityRange, validateReservationDraft } from './validation.js'

function sendJson(response, statusCode, value) {
  response.writeHead(statusCode, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
  })
  response.end(value === undefined ? undefined : JSON.stringify(value))
}

function requireAccount(request, response, accountStore) {
  const account = getAuthenticatedAccount(accountStore, request)
  if (!account) {
    sendJson(response, 401, { error: 'Kirjaudu sisään jatkaaksesi.' })
    return null
  }
  return account
}

function ownerFilterFor(account) {
  return hasStaffAccess(account) ? undefined : account.id
}

export async function handleReservationRequest(
  request,
  response,
  accountStore,
  reservationStore,
) {
  const requestUrl = new URL(request.url || '/', 'http://localhost')
  const { pathname } = requestUrl

  if (pathname === '/api/availability' && request.method === 'GET') {
    const validation = validateAvailabilityRange(
      requestUrl.searchParams.get('checkIn'),
      requestUrl.searchParams.get('checkOut'),
    )
    if (validation.error) {
      sendJson(response, 400, { error: validation.error })
      return true
    }

    sendJson(response, 200, {
      unavailableRoomIds: reservationStore.listUnavailableRoomIds(
        validation.value.checkIn,
        validation.value.checkOut,
      ),
    })
    return true
  }

  if (pathname === '/api/reservations' && request.method === 'GET') {
    const account = requireAccount(request, response, accountStore)
    if (!account) return true

    const reservations = hasStaffAccess(account)
      ? reservationStore.list()
      : reservationStore.listForUser(account.id)
    sendJson(response, 200, reservations)
    return true
  }

  if (pathname === '/api/reservations' && request.method === 'POST') {
    const account = requireAccount(request, response, accountStore)
    if (!account) return true

    const body = await readJsonBody(request)
    if (body.error) {
      sendJson(response, body.statusCode, { error: body.error })
      return true
    }

    const validation = validateReservationDraft(body.value)
    if (validation.error) {
      sendJson(response, 400, { error: validation.error })
      return true
    }

    const ownerId = hasStaffAccess(account) ? null : account.id
    sendJson(response, 201, reservationStore.create(validation.value, ownerId))
    return true
  }

  const reservationMatch = pathname.match(/^\/api\/reservations\/(\d+)$/)
  if (reservationMatch && (request.method === 'PUT' || request.method === 'DELETE')) {
    const account = requireAccount(request, response, accountStore)
    if (!account) return true

    const id = Number(reservationMatch[1])
    const ownerFilter = ownerFilterFor(account)

    if (request.method === 'PUT') {
      const body = await readJsonBody(request)
      if (body.error) {
        sendJson(response, body.statusCode, { error: body.error })
        return true
      }

      const validation = validateReservationDraft(body.value)
      if (validation.error) {
        sendJson(response, 400, { error: validation.error })
        return true
      }

      const reservation = reservationStore.update(id, validation.value, ownerFilter)
      if (!reservation) {
        sendJson(response, 404, { error: 'Varausta ei löytynyt.' })
        return true
      }
      sendJson(response, 200, reservation)
      return true
    }

    if (!reservationStore.delete(id, ownerFilter)) {
      sendJson(response, 404, { error: 'Varausta ei löytynyt.' })
      return true
    }
    response.writeHead(204, { 'Cache-Control': 'no-store' })
    response.end()
    return true
  }

  if (pathname.startsWith('/api/reservations') || pathname.startsWith('/api/availability')) {
    sendJson(response, 404, { error: 'Varausrajapinnan reittiä ei löytynyt.' })
    return true
  }

  return false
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
