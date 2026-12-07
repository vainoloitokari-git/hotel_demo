import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, test } from 'node:test'
import { DatabaseSync } from 'node:sqlite'
import { AccountStore } from '../accounts/AccountStore.js'
import {
  ReservationConflictError,
  ReservationStore,
} from './ReservationStore.js'

const temporaryDirectories = []

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

function createTemporaryDatabase() {
  const directory = mkdtempSync(join(tmpdir(), 'hotel-reservations-'))
  temporaryDirectories.push(directory)
  return join(directory, 'reservations.sqlite')
}

function createStores(databasePath = createTemporaryDatabase()) {
  const accounts = new AccountStore(databasePath)
  const reservations = new ReservationStore(databasePath)
  return { accounts, reservations, databasePath }
}

function closeStores({ accounts, reservations }) {
  reservations.close()
  accounts.close()
}

function getDateOffset(offsetDays) {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  return date.toLocaleDateString('sv-SE')
}

function reservationDraft(overrides = {}) {
  return {
    roomId: 3,
    guestName: 'Test Guest',
    checkIn: getDateOffset(2),
    checkOut: getDateOffset(4),
    guests: 1,
    ...overrides,
  }
}

test('reservations are retained after reopening the SQLite database', () => {
  const databasePath = createTemporaryDatabase()
  const firstStores = createStores(databasePath)
  const created = firstStores.reservations.create(reservationDraft())
  closeStores(firstStores)

  const reopenedStores = createStores(databasePath)
  assert.deepEqual(reopenedStores.reservations.list(), [created])
  closeStores(reopenedStores)
})

test('overlapping bookings conflict but a checkout-date arrival is allowed', () => {
  const { reservations: store, accounts } = createStores()
  const firstCheckIn = getDateOffset(2)
  const firstCheckOut = getDateOffset(4)
  store.create(reservationDraft({ checkIn: firstCheckIn, checkOut: firstCheckOut }))

  assert.throws(
    () => store.create(reservationDraft({
      checkIn: getDateOffset(3),
      checkOut: getDateOffset(5),
    })),
    ReservationConflictError,
  )

  assert.doesNotThrow(() => store.create(reservationDraft({
    checkIn: firstCheckOut,
    checkOut: getDateOffset(6),
  })))
  closeStores({ reservations: store, accounts })
})

test('updating a booking ignores itself but rejects another booking conflict', () => {
  const { reservations: store, accounts } = createStores()
  const first = store.create(reservationDraft())
  const second = store.create(reservationDraft({
    roomId: 4,
    checkIn: getDateOffset(6),
    checkOut: getDateOffset(8),
    guests: 2,
  }))

  const updated = store.update(first.id, reservationDraft({
    checkIn: getDateOffset(3),
    checkOut: getDateOffset(5),
  }))
  assert.equal(updated.checkIn, getDateOffset(3))

  assert.throws(
    () => store.update(first.id, reservationDraft({
      roomId: second.roomId,
      checkIn: second.checkIn,
      checkOut: second.checkOut,
      guests: 2,
    })),
    ReservationConflictError,
  )
  closeStores({ reservations: store, accounts })
})

test('migrates existing reservations as unassigned', () => {
  const databasePath = createTemporaryDatabase()
  const legacyDatabase = new DatabaseSync(databasePath)
  legacyDatabase.exec(`
    CREATE TABLE reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_id INTEGER NOT NULL,
      guest_name TEXT NOT NULL,
      check_in TEXT NOT NULL,
      check_out TEXT NOT NULL,
      guests INTEGER NOT NULL CHECK (guests > 0),
      CHECK (check_in < check_out)
    );
    INSERT INTO reservations (room_id, guest_name, check_in, check_out, guests)
    VALUES (3, 'Vanha varaus', '2027-01-10', '2027-01-11', 1);
  `)
  legacyDatabase.close()

  const stores = createStores(databasePath)
  const [reservation] = stores.reservations.list()
  assert.equal(reservation.guestName, 'Vanha varaus')
  assert.deepEqual(stores.reservations.listForUser(1), [])
  assert.deepEqual(stores.reservations.listUnavailableRoomIds('2027-01-10', '2027-01-11'), [3])
  closeStores(stores)
})
