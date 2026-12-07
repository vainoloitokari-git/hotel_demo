import type { Reservation } from '../../types'

type ReservationDraft = Omit<Reservation, 'id'>

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseReservation(value: unknown): Reservation {
  if (
    !isRecord(value)
    || typeof value.id !== 'number'
    || !Number.isInteger(value.id)
    || typeof value.roomId !== 'number'
    || !Number.isInteger(value.roomId)
    || typeof value.guestName !== 'string'
    || typeof value.checkIn !== 'string'
    || typeof value.checkOut !== 'string'
    || typeof value.guests !== 'number'
    || !Number.isInteger(value.guests)
  ) {
    throw new Error('Palvelin palautti virheelliset varaustiedot.')
  }

  return {
    id: value.id,
    roomId: value.roomId,
    guestName: value.guestName,
    checkIn: value.checkIn,
    checkOut: value.checkOut,
    guests: value.guests,
  }
}

async function parseResponse(response: Response): Promise<unknown> {
  let value: unknown
  try {
    value = await response.json()
  } catch {
    if (response.ok) throw new Error('Palvelin palautti virheellisen vastauksen.')
    throw new Error(`Palvelinvirhe (${response.status}).`)
  }

  if (!response.ok) {
    const message = isRecord(value) && typeof value.error === 'string'
      ? value.error
      : `Palvelinvirhe (${response.status}).`
    throw new Error(message)
  }

  return value
}

async function sendReservation(
  url: string,
  method: 'POST' | 'PUT',
  draft: ReservationDraft,
): Promise<Reservation> {
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draft),
  })

  return parseReservation(await parseResponse(response))
}

export async function fetchReservations(): Promise<Reservation[]> {
  const response = await fetch('/api/reservations', {
    credentials: 'same-origin',
    cache: 'no-store',
  })
  const value = await parseResponse(response)

  if (!Array.isArray(value)) {
    throw new Error('Palvelin palautti virheellisen varauslistan.')
  }

  return value.map(parseReservation)
}

export function createReservation(draft: ReservationDraft): Promise<Reservation> {
  return sendReservation('/api/reservations', 'POST', draft)
}

export function updateReservation(
  id: number,
  draft: ReservationDraft,
): Promise<Reservation> {
  return sendReservation(`/api/reservations/${id}`, 'PUT', draft)
}

export async function deleteReservation(id: number): Promise<void> {
  const response = await fetch(`/api/reservations/${id}`, { method: 'DELETE' })
  if (response.status === 204) return
  await parseResponse(response)
  throw new Error('Palvelin palautti odottamattoman vastauksen peruutukseen.')
}
