import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, test } from 'node:test'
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
  const firstStore = new ReservationStore(databasePath)
  const created = firstStore.create(reservationDraft())
  firstStore.close()

  const reopenedStore = new ReservationStore(databasePath)
  assert.deepEqual(reopenedStore.list(), [created])
  reopenedStore.close()
})

test('overlapping bookings conflict but a checkout-date arrival is allowed', () => {
  const store = new ReservationStore(':memory:')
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
  store.close()
})

test('updating a booking ignores itself but rejects another booking conflict', () => {
  const store = new ReservationStore(':memory:')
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
  store.close()
})
