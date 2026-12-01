import { useState } from 'react'
import { rooms } from '../data'
import type { Reservation } from '../types'
import CancelReservationButton from './CancelReservationButton'
import EditReservationForm from './EditReservationForm'
import type { ReservationDraft, ReservationMutationResult } from './useReservations'
import './ReservationManagement.css'

type ReservationListProps = {
  reservations: Reservation[]
  onUpdate: (reservationId: number, draft: ReservationDraft) => ReservationMutationResult
  onCancel: (reservationId: number) => void
}

const dateFormatter = new Intl.DateTimeFormat('fi-FI', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

function formatDate(date: string): string {
  return dateFormatter.format(new Date(`${date}T00:00:00Z`))
}

function ReservationList({ reservations, onUpdate, onCancel }: ReservationListProps) {
  const [editingReservationId, setEditingReservationId] = useState<number | null>(null)

  return (
    <section className="reservation-section" aria-labelledby="reservations-title">
      <h2 id="reservations-title">Varaukset</h2>
      {reservations.length === 0 ? (
        <p className="reservation-empty">Ei varauksia vielä.</p>
      ) : (
        <div className="reservation-list">
          {reservations.map((reservation) => {
            const room = rooms.find((item) => item.id === reservation.roomId)
            const roomName = room ? room.name : `Huone ${reservation.roomId} (ei saatavilla)`

            return (
              <article className="reservation-card" key={reservation.id}>
                {editingReservationId === reservation.id ? (
                  <EditReservationForm
                    reservation={reservation}
                    onSubmit={(draft) => {
                      const result = onUpdate(reservation.id, draft)
                      if (result.ok) setEditingReservationId(null)
                      return result
                    }}
                    onCancel={() => setEditingReservationId(null)}
                  />
                ) : (
                  <>
                    <h3>{reservation.guestName}</h3>
                    <p className="reservation-summary">
                      {roomName} · {formatDate(reservation.checkIn)} – {formatDate(reservation.checkOut)}
                      {' · '}{reservation.guests} {reservation.guests === 1 ? 'henkilö' : 'henkilöä'}
                    </p>
                    <div className="reservation-actions">
                      <button
                        className="reservation-button"
                        type="button"
                        onClick={() => setEditingReservationId(reservation.id)}
                      >
                        Muokkaa
                      </button>
                      <CancelReservationButton
                        onCancel={() => onCancel(reservation.id)}
                      />
                    </div>
                  </>
                )}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default ReservationList
