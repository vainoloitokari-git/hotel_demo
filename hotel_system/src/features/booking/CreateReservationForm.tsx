import { useState, type FormEvent } from 'react'
import type { Room } from '../../types'
import type { ReservationDraft, ReservationMutationResult } from './useReservations'
import './ReservationManagement.css'

type CreateReservationFormProps = {
  room: Room
  checkIn: string
  checkOut: string
  guests: number
  onSubmit: (draft: ReservationDraft) => Promise<ReservationMutationResult>
  onCancel: () => void
}

function CreateReservationForm({
  room,
  checkIn,
  checkOut,
  guests,
  onSubmit,
  onCancel,
}: CreateReservationFormProps) {
  const [guestName, setGuestName] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSubmitting(true)
    try {
      const result = await onSubmit({
        roomId: room.id,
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
      <h3>Varaa {room.name}</h3>
      <p className="reservation-summary">
        {checkIn} – {checkOut} · {guests} {guests === 1 ? 'henkilö' : 'henkilöä'}
      </p>
      <label className="reservation-field">
        <span>Varaajan nimi</span>
        <input
          autoComplete="name"
          required
          value={guestName}
          onChange={(event) => setGuestName(event.target.value)}
        />
      </label>
      {error && <p className="reservation-error" role="alert">{error}</p>}
      <div className="reservation-form-actions">
        <button
          className="reservation-button reservation-button--primary"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Tallennetaan…' : 'Vahvista varaus'}
        </button>
        <button
          className="reservation-button"
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Sulje
        </button>
      </div>
    </form>
  )
}

export default CreateReservationForm
