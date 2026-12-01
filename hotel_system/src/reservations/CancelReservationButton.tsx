import { useState } from 'react'
import './ReservationManagement.css'

type CancelReservationButtonProps = {
  onCancel: () => void
}

function CancelReservationButton({ onCancel }: CancelReservationButtonProps) {
  const [confirming, setConfirming] = useState(false)

  if (!confirming) {
    return (
      <button
        className="reservation-button reservation-button--danger"
        type="button"
        onClick={() => setConfirming(true)}
      >
        Peruuta varaus
      </button>
    )
  }

  return (
    <div className="reservation-confirmation" role="group" aria-label="Vahvista peruutus">
      <span>Peruutetaanko tämä varaus?</span>
      <button
        className="reservation-button reservation-button--danger"
        type="button"
        onClick={onCancel}
      >
        Vahvista peruutus
      </button>
      <button
        className="reservation-button"
        type="button"
        onClick={() => setConfirming(false)}
      >
        Säilytä varaus
      </button>
    </div>
  )
}

export default CancelReservationButton