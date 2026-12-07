import RoomCatalog from './RoomCatalog'
import { useAuth } from '../accounts/useAuth'
import { createReservation } from '../booking/reservationApi'
import type {
  ReservationDraft,
  ReservationMutationResult,
} from '../booking/useReservations'

function RoomsPage() {
  const { status } = useAuth()

  const handleCreateReservation = async (
    draft: ReservationDraft,
  ): Promise<ReservationMutationResult> => {
    try {
      await createReservation(draft)
      return { ok: true }
    } catch (error) {
      return {
        ok: false,
        message: error instanceof Error ? error.message : 'Varauksen käsittely epäonnistui.',
      }
    }
  }

  return (
    <RoomCatalog
      isAuthenticated={status === 'authenticated'}
      onCreateReservation={handleCreateReservation}
    />
  )
}

export default RoomsPage
