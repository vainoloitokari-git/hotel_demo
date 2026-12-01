import RoomCatalog from './features/rooms/RoomCatalog'
import ReservationList from './reservations/ReservationList'
import { useReservations } from './reservations/useReservations'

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

export default App
