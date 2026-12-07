import RoomCatalog from './RoomCatalog'
import { useReservations } from '../booking/useReservations'

function RoomsPage() {
  const {
    reservations,
    status,
    loadError,
    reload,
    createReservation,
  } = useReservations()

  return (
    <RoomCatalog
      reservations={reservations}
      reservationStatus={status}
      reservationError={loadError}
      onRetryReservations={() => void reload()}
      onCreateReservation={createReservation}
    />
  )
}

export default RoomsPage
