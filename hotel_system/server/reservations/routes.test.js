import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import { createServer } from 'node:http'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, test } from 'node:test'
import { AccountStore } from '../accounts/AccountStore.js'
import { handleAccountRequest } from '../accounts/routes.js'
import { ReservationStore } from './ReservationStore.js'
import { handleReservationRequest } from './routes.js'

const temporaryDirectories = []
const activeServers = []

afterEach(async () => {
  for (const server of activeServers.splice(0)) {
    await server.close()
  }
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

async function createReservationTestServer() {
  const directory = mkdtempSync(join(tmpdir(), 'hotel-reservation-routes-'))
  temporaryDirectories.push(directory)
  const databasePath = join(directory, 'reservations.sqlite')
  const accounts = new AccountStore(databasePath)
  const reservations = new ReservationStore(databasePath)
  const server = createServer(async (request, response) => {
    if (await handleAccountRequest(request, response, accounts)) return
    if (await handleReservationRequest(request, response, accounts, reservations)) return
    response.writeHead(404)
    response.end()
  })

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  let closePromise

  return {
    accounts,
    reservations,
    baseUrl: `http://127.0.0.1:${address.port}`,
    close: () => {
      if (closePromise) return closePromise
      closePromise = new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve())
        server.closeAllConnections()
      }).then(() => {
        reservations.close()
        accounts.close()
      })
      return closePromise
    },
  }
}

function createAuthenticatedAccount(accountStore, role, email) {
  const salt = Buffer.alloc(16)
  const hash = Buffer.alloc(64)
  const account = role === 'staff'
    ? accountStore.createStaff(email, salt, hash)
    : accountStore.createCustomer(email, salt, hash)
  const token = randomBytes(32).toString('base64url')
  accountStore.createSession(
    createHash('sha256').update(token).digest('hex'),
    account.id,
    Date.now() + 60_000,
  )

  return { account, cookie: `hotel_session=${token}` }
}

async function request(server, path, { method = 'GET', body, cookie } = {}) {
  const response = await fetch(`${server.baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })

  return {
    status: response.status,
    body: response.status === 204 ? null : await response.json(),
    cacheControl: response.headers.get('cache-control'),
  }
}

function getDateOffset(offsetDays) {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  return date.toLocaleDateString('sv-SE')
}

function reservationDraft(overrides = {}) {
  return {
    roomId: 1,
    guestName: 'Test Guest',
    checkIn: getDateOffset(3),
    checkOut: getDateOffset(4),
    guests: 1,
    ...overrides,
  }
}

test('requires login for reservation APIs and exposes only anonymous availability data', async () => {
  const server = await createReservationTestServer()
  activeServers.push(server)
  server.reservations.create(reservationDraft())

  const privateReservations = await request(server, '/api/reservations')
  assert.equal(privateReservations.status, 401)
  assert.equal(privateReservations.cacheControl, 'no-store')

  const anonymousCreate = await request(server, '/api/reservations', {
    method: 'POST',
    body: reservationDraft({ roomId: 2 }),
  })
  assert.equal(anonymousCreate.status, 401)

  const anonymousUpdate = await request(server, '/api/reservations/1', {
    method: 'PUT',
    body: reservationDraft(),
  })
  assert.equal(anonymousUpdate.status, 401)

  const anonymousDelete = await request(server, '/api/reservations/1', { method: 'DELETE' })
  assert.equal(anonymousDelete.status, 401)

  const availability = await request(
    server,
    `/api/availability?checkIn=${getDateOffset(3)}&checkOut=${getDateOffset(4)}`,
  )
  assert.equal(availability.status, 200)
  assert.deepEqual(availability.body, { unavailableRoomIds: [1] })

  const invalidAvailability = await request(server, '/api/availability?checkIn=bad&checkOut=date')
  assert.equal(invalidAvailability.status, 400)
})

test('all authenticated accounts can manage all reservations in the presentation version', async () => {
  const server = await createReservationTestServer()
  activeServers.push(server)
  const customerOne = createAuthenticatedAccount(
    server.accounts,
    'customer',
    'one@example.com',
  )
  const customerTwo = createAuthenticatedAccount(
    server.accounts,
    'customer',
    'two@example.com',
  )
  const staff = createAuthenticatedAccount(server.accounts, 'staff', 'staff@example.com')

  const legacyReservation = server.reservations.create(reservationDraft({
    roomId: 3,
    guestName: 'Vanha varaus',
  }))
  const firstBooking = await request(server, '/api/reservations', {
    method: 'POST',
    cookie: customerOne.cookie,
    body: reservationDraft({ roomId: 1 }),
  })
  const secondBooking = await request(server, '/api/reservations', {
    method: 'POST',
    cookie: customerTwo.cookie,
    body: reservationDraft({ roomId: 2 }),
  })
  assert.equal(firstBooking.status, 201)
  assert.equal(secondBooking.status, 201)
  assert.deepEqual(server.reservations.listForUser(customerOne.account.id), [])

  const staffCreatedBooking = await request(server, '/api/reservations', {
    method: 'POST',
    cookie: staff.cookie,
    body: reservationDraft({ roomId: 4 }),
  })
  assert.equal(staffCreatedBooking.status, 201)
  assert.deepEqual(server.reservations.listForUser(staff.account.id), [])

  const ownBookings = await request(server, '/api/reservations', {
    cookie: customerOne.cookie,
  })
  assert.deepEqual(
    ownBookings.body.map((item) => item.id),
    [
      legacyReservation.id,
      firstBooking.body.id,
      secondBooking.body.id,
      staffCreatedBooking.body.id,
    ].sort((a, b) => a - b),
  )

  const updateOwnBooking = await request(
    server,
    `/api/reservations/${firstBooking.body.id}`,
    {
      method: 'PUT',
      cookie: customerOne.cookie,
      body: reservationDraft({ guestName: 'Own booking updated' }),
    },
  )
  assert.equal(updateOwnBooking.status, 200)
  assert.equal(updateOwnBooking.body.guestName, 'Own booking updated')

  const updateAnotherAccountBooking = await request(
    server,
    `/api/reservations/${secondBooking.body.id}`,
    {
      method: 'PUT',
      cookie: customerOne.cookie,
      body: reservationDraft({ roomId: 2, guestName: 'Presentation edit' }),
    },
  )
  assert.equal(updateAnotherAccountBooking.status, 200)
  assert.equal(updateAnotherAccountBooking.body.guestName, 'Presentation edit')

  const deleteOthersBooking = await request(
    server,
    `/api/reservations/${secondBooking.body.id}`,
    { method: 'DELETE', cookie: customerOne.cookie },
  )
  assert.equal(deleteOthersBooking.status, 204)

  const allBookings = await request(server, '/api/reservations', { cookie: staff.cookie })
  assert.deepEqual(
    allBookings.body.map((item) => item.id),
    [
      legacyReservation.id,
      firstBooking.body.id,
      staffCreatedBooking.body.id,
    ].sort((a, b) => a - b),
  )

  const staffUpdate = await request(server, `/api/reservations/${legacyReservation.id}`, {
    method: 'PUT',
    cookie: staff.cookie,
    body: reservationDraft({ roomId: 3, guestName: 'Henkilökunnan muokkaama' }),
  })
  assert.equal(staffUpdate.status, 200)
  assert.equal(staffUpdate.body.guestName, 'Henkilökunnan muokkaama')

  const staffDelete = await request(server, `/api/reservations/${firstBooking.body.id}`, {
    method: 'DELETE',
    cookie: staff.cookie,
  })
  assert.equal(staffDelete.status, 204)
})
