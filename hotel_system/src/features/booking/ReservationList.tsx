import { useState } from 'react'
import { rooms } from '../../data'
import type { Reservation } from '../../types'
import CancelReservationButton from './CancelReservationButton'
import EditReservationForm from './EditReservationForm'
import type {
  ReservationDraft,
  ReservationMutationResult,
  ReservationStatus,
} from './useReservations'
import './ReservationManagement.css'

type ReservationListProps = {
  reservations: Reservation[]
  status: ReservationStatus
  onUpdate: (
    reservationId: number,
    draft: ReservationDraft,
  ) => Promise<ReservationMutationResult>
  onCancel: (reservationId: number) => Promise<ReservationMutationResult>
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

function ReservationList({ reservations, status, onUpdate, onCancel }: ReservationListProps) {
  const [editingReservationId, setEditingReservationId] = useState<number | null>(null)

  return (
    <section className="reservation-section" aria-labelledby="reservations-title">
      <h2 id="reservations-title">Varaukset</h2>
      {status === 'loading' ? (
        <p className="reservation-empty" role="status">Ladataan varauksia…</p>
      ) : status === 'error' ? (
        <p className="reservation-empty" role="alert">Varauslista ei ole tällä hetkellä saatavilla.</p>
      ) : reservations.length === 0 ? (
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
                    onSubmit={async (draft) => {
                      const result = await onUpdate(reservation.id, draft)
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
