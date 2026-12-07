import ReservationList from './ReservationList'
import { useReservations } from './useReservations'

function ReservationsPage() {
  const {
    reservations,
    status,
    updateReservation,
    cancelReservation,
  } = useReservations()

  return (
    <main className="page reservations-page">
      <section className="intro" aria-labelledby="reservations-page-title">
        <p className="eyebrow">Varausten hallinta</p>
        <h1 id="reservations-page-title">Varaukset</h1>
        <p className="intro-copy">
          Tarkastele, muokkaa tai peru varauksia.
        </p>
      </section>
      <ReservationList
        reservations={reservations}
        status={status}
        onUpdate={updateReservation}
        onCancel={cancelReservation}
      />
    </main>
  )
}

export default ReservationsPage
