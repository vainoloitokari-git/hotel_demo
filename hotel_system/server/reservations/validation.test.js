import assert from 'node:assert/strict'
import { test } from 'node:test'
import { validateReservationDraft } from './validation.js'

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
    checkOut: getDateOffset(3),
    guests: 1,
    ...overrides,
  }
}

test('validates and normalizes a valid reservation', () => {
  const result = validateReservationDraft(reservationDraft({ guestName: '  Test Guest  ' }))
  assert.deepEqual(result.value, reservationDraft())
})

test('rejects invalid calendar dates, past dates, unknown rooms, and excess guests', () => {
  assert.ok(validateReservationDraft(reservationDraft({ checkIn: '2026-02-31' })).error)
  assert.ok(validateReservationDraft(reservationDraft({
    checkIn: '2000-01-01',
    checkOut: '2000-01-02',
  })).error)
  assert.ok(validateReservationDraft(reservationDraft({ roomId: 99 })).error)
  assert.ok(validateReservationDraft(reservationDraft({ guests: 2 })).error)
})
