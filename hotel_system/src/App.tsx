import RoomCatalog from './features/rooms/RoomCatalog'
import AccountPanel from './features/accounts/AccountPanel'
import ReservationList from './features/booking/ReservationList'
import { useReservations } from './features/booking/useReservations'

function App() {
  const {
    reservations,
    status,
    loadError,
    reload,
    createReservation,
    updateReservation,
    cancelReservation,
  } = useReservations()

  return (
    <>
      <AccountPanel />
      <RoomCatalog
        reservations={reservations}
        reservationStatus={status}
        reservationError={loadError}
        onRetryReservations={() => void reload()}
        onCreateReservation={createReservation}
      >
        <ReservationList
          reservations={reservations}
          status={status}
          onUpdate={updateReservation}
          onCancel={cancelReservation}
        />
      </RoomCatalog>
    </>
  )
}

export default App
