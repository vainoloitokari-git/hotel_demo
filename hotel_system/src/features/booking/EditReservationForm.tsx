import { useState, type FormEvent } from 'react'
import { rooms } from '../../data'
import type { Reservation } from '../../types'
import { getDateOffset, getDateOffsetFromToday } from '../rooms/availability'
import type { ReservationDraft, ReservationMutationResult } from './useReservations'
import './ReservationManagement.css'

type EditReservationFormProps = {
  reservation: Reservation
  onSubmit: (draft: ReservationDraft) => Promise<ReservationMutationResult>
  onCancel: () => void
}

function EditReservationForm({
  reservation,
  onSubmit,
  onCancel,
}: EditReservationFormProps) {
  const [roomId, setRoomId] = useState(reservation.roomId)
  const [guestName, setGuestName] = useState(reservation.guestName)
  const [checkIn, setCheckIn] = useState(reservation.checkIn)
  const [checkOut, setCheckOut] = useState(reservation.checkOut)
  const [guests, setGuests] = useState(reservation.guests)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleCheckInChange = (value: string) => {
    setCheckIn(value)
    if (value && value >= checkOut) {
      setCheckOut(getDateOffset(value, 1))
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSubmitting(true)
    try {
      const result = await onSubmit({
        roomId,
        guestName,
        checkIn,
        checkOut,
        guests,
      })

      if (!result.ok) {
        setError(result.message)
        return
      }

      setError('')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="reservation-form" onSubmit={handleSubmit}>
      <h3>Muokkaa varausta</h3>
      <div className="reservation-form-grid">
        <label className="reservation-field">
          <span>Varaajan nimi</span>
          <input
            autoComplete="name"
            required
            value={guestName}
            onChange={(event) => setGuestName(event.target.value)}
          />
        </label>
        <label className="reservation-field">
          <span>Huonetyyppi</span>
          <select
            value={roomId}
            onChange={(event) => setRoomId(Number(event.target.value))}
          >
            {rooms.map((room) => (
              <option key={room.id} value={room.id}>{room.name}</option>
            ))}
          </select>
        </label>
        <label className="reservation-field">
          <span>Sisäänkirjautuminen</span>
          <input
            type="date"
            min={getDateOffsetFromToday(0)}
            value={checkIn}
            onChange={(event) => handleCheckInChange(event.target.value)}
          />
        </label>
        <label className="reservation-field">
          <span>Uloskirjautuminen</span>
          <input
            type="date"
            min={checkIn ? getDateOffset(checkIn, 1) : getDateOffsetFromToday(1)}
            value={checkOut}
            onChange={(event) => setCheckOut(event.target.value)}
          />
        </label>
        <label className="reservation-field">
          <span>Vieraita</span>
          <select
            value={guests}
            onChange={(event) => setGuests(Number(event.target.value))}
          >
            {[1, 2, 3, 4].map((count) => (
              <option key={count} value={count}>
                {count} {count === 1 ? 'henkilö' : 'henkilöä'}
              </option>
            ))}
          </select>
        </label>
      </div>
      {error && <p className="reservation-error" role="alert">{error}</p>}
      <div className="reservation-form-actions">
        <button
          className="reservation-button reservation-button--primary"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Tallennetaan…' : 'Tallenna muutokset'}
        </button>
        <button
          className="reservation-button"
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Hylkää muutokset
        </button>
      </div>
    </form>
  )
}

export default EditReservationForm