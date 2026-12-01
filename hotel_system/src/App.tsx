import RoomCatalog from './features/rooms/RoomCatalog'
import ReservationList from './features/reservations/ReservationList'
import { useReservations } from './features/reservations/useReservations'

function App() {
  const {
    reservations,
    createReservation,
    updateReservation,
    cancelReservation,
  } = useReservations()

  return (
    <RoomCatalog
      reservations={reservations}
      onCreateReservation={createReservation}
    >
      <ReservationList
        reservations={reservations}
        onUpdate={updateReservation}
        onCancel={cancelReservation}
      />
    </RoomCatalog>
  )
}
