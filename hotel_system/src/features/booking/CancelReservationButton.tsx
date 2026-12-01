import { useState } from 'react'
import type { ReservationMutationResult } from './useReservations'
import './ReservationManagement.css'

type CancelReservationButtonProps = {
  onCancel: () => Promise<ReservationMutationResult>
}

function CancelReservationButton({ onCancel }: CancelReservationButtonProps) {
  const [confirming, setConfirming] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)
  const [error, setError] = useState('')

  const handleCancel = async () => {
    setIsCancelling(true)
    const result = await onCancel()
    setIsCancelling(false)

    if (!result.ok) {
      setError(result.message)
      return
    }

    setError('')
  }

  if (!confirming) {
    return (
      <>
        <button
          className="reservation-button reservation-button--danger"
          type="button"
          onClick={() => setConfirming(true)}
        >
          Peruuta varaus
        </button>
        {error && <p className="reservation-error" role="alert">{error}</p>}
      </>
    )
  }

  return (
    <div className="reservation-confirmation" role="group" aria-label="Vahvista peruutus">
      <span>Peruutetaanko tämä varaus?</span>
      <button
        className="reservation-button reservation-button--danger"
        type="button"
        onClick={() => void handleCancel()}
        disabled={isCancelling}
      >
        {isCancelling ? 'Peruutetaan…' : 'Vahvista peruutus'}
      </button>
      <button
        className="reservation-button"
        type="button"
        onClick={() => setConfirming(false)}
        disabled={isCancelling}
      >
        Säilytä varaus
      </button>
      {error && <p className="reservation-error" role="alert">{error}</p>}
    </div>
  )
}

export default CancelReservationButton