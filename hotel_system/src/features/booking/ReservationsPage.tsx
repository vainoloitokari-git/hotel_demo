import { useState } from 'react'
import { useAuth } from '../accounts/useAuth'
import type { Account } from '../../types'
import ReservationList from './ReservationList'
import { useReservations } from './useReservations'

function ReservationsPage() {
  const { account, status: authStatus, logout } = useAuth()

  if (authStatus === 'loading') {
    return <main className="page reservations-page"><p role="status">Tarkistetaan kirjautumista…</p></main>
  }

  if (authStatus === 'error') {
    return (
      <main className="page reservations-page">
        <p role="alert">Kirjautumistietoja ei voitu tarkistaa.</p>
        <a className="header-link" href="/account">Yritä kirjautua uudelleen</a>
      </main>
    )
  }

  if (!account) {
    return (
      <main className="page reservations-page">
        <section className="intro" aria-labelledby="reservations-page-title">
          <p className="eyebrow">Varausten hallinta</p>
          <h1 id="reservations-page-title">Omat varaukset</h1>
          <p className="intro-copy">Kirjaudu sisään nähdäksesi omat varauksesi.</p>
          <a className="room-detail-book" href="/account?returnTo=%2Freservations">
            Kirjaudu sisään
          </a>
        </section>
      </main>
    )
  }

  if (account.role !== 'customer') {
    return (
      <main className="page reservations-page">
        <section className="intro" aria-labelledby="reservations-page-title">
          <p className="eyebrow">Henkilökunta</p>
          <h1 id="reservations-page-title">Varaukset</h1>
          <p className="intro-copy">Kaikkien varausten hallinta löytyy henkilökunnan sivulta.</p>
          <a className="room-detail-book" href="/staff">Avaa henkilökunnan sivu</a>
        </section>
      </main>
    )
  }

  return <CustomerReservations account={account} onLogout={logout} />
}

type CustomerReservationsProps = {
  account: Account
  onLogout: () => Promise<void>
}

function CustomerReservations({ account, onLogout }: CustomerReservationsProps) {
  const {
    reservations,
    status,
    loadError,
    reload,
    updateReservation,
    cancelReservation,
  } = useReservations()
  const [logoutError, setLogoutError] = useState('')

  const handleLogout = async () => {
    setLogoutError('')
    try {
      await onLogout()
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Uloskirjautuminen epäonnistui.')
    }
  }

  return (
    <main className="page reservations-page">
      <section className="reservations-page-heading">
        <div>
          <p className="eyebrow">Oma tili</p>
          <h1 id="reservations-page-title">Omat varaukset</h1>
          <p>{account.email}</p>
        </div>
        <button className="reservation-button" type="button" onClick={() => void handleLogout()}>
          Kirjaudu ulos
        </button>
      </section>
      {logoutError && <p className="account-error" role="alert">{logoutError}</p>}
      {status === 'error' && (
        <div className="empty-state" role="alert">
          <p>{loadError}</p>
          <button
            className="reservation-button reservation-button--primary"
            type="button"
            onClick={() => void reload()}
          >
            Yritä uudelleen
          </button>
        </div>
      )}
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
