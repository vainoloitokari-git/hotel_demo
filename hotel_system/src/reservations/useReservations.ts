import { useRef, useState } from 'react'
import { reservations as initialReservations, rooms } from '../data'
import type { Reservation } from '../types'
import { getDateOffsetFromToday, isRoomAvailable, isValidDateRange } from '../features/rooms/availability'

export type ReservationDraft = Omit<Reservation, 'id'>

export type ReservationMutationResult =
  | { ok: true }
  | { ok: false; message: string }

function getValidationError(
  draft: ReservationDraft,
  existingReservations: Reservation[],
): string | null {
  const room = rooms.find((item) => item.id === draft.roomId)
  if (!room) return 'Valittua huonetta ei löytynyt.'
  if (!draft.guestName.trim()) return 'Anna varaajan nimi.'
  if (!Number.isInteger(draft.guests) || draft.guests < 1) {
    return 'Vierasmäärän tulee olla vähintään yksi.'
  }
  if (draft.guests > room.capacity) {
    return `Huoneeseen mahtuu enintään ${room.capacity} henkilöä.`
  }
  if (!isValidDateRange(draft.checkIn, draft.checkOut)) {
    return 'Uloskirjautumisen tulee olla sisäänkirjautumisen jälkeen.'
  }
  if (draft.checkIn < getDateOffsetFromToday(0)) {
    return 'Varausta ei voi tehdä menneille päiville.'
  }
  if (!isRoomAvailable(
    draft.roomId,
    draft.checkIn,
    draft.checkOut,
    existingReservations,
  )) {
    return 'Huone on jo varattu valitulle ajalle.'
  }

  return null
}

export function useReservations() {
  const [reservations, setReservations] = useState<Reservation[]>(initialReservations)
  const nextId = useRef(
    initialReservations.reduce((maxId, reservation) => Math.max(maxId, reservation.id), 0) + 1,
  )

  const createReservation = (draft: ReservationDraft): ReservationMutationResult => {
    const error = getValidationError(draft, reservations)
    if (error) return { ok: false, message: error }

    const reservation: Reservation = {
      ...draft,
      guestName: draft.guestName.trim(),
      id: nextId.current,
    }
    nextId.current += 1
    setReservations((current) => [...current, reservation])
    return { ok: true }
  }

  const updateReservation = (
    reservationId: number,
    draft: ReservationDraft,
  ): ReservationMutationResult => {
    const reservationExists = reservations.some((reservation) => reservation.id === reservationId)
    if (!reservationExists) return { ok: false, message: 'Varausta ei enää löytynyt.' }

    const otherReservations = reservations.filter((reservation) => reservation.id !== reservationId)
    const error = getValidationError(draft, otherReservations)
    if (error) return { ok: false, message: error }

    setReservations((current) =>
      current.map((reservation) =>
        reservation.id === reservationId
          ? { ...draft, guestName: draft.guestName.trim(), id: reservationId }
          : reservation,
      ),
    )
    return { ok: true }
  }

  const cancelReservation = (reservationId: number): void => {
    setReservations((current) =>
      current.filter((reservation) => reservation.id !== reservationId),
    )
  }

  return {
    reservations,
    createReservation,
    updateReservation,
    cancelReservation,
  }
}
