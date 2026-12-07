import { useAuth } from '../accounts/useAuth'
import StaffWorkspace from './StaffWorkspace'

function StaffPage() {
  const { account, status, logout } = useAuth()

  if (status === 'loading') {
    return <main className="page staff-page"><p role="status">Tarkistetaan kirjautumista…</p></main>
  }

  if (status === 'error') {
    return (
      <main className="page staff-page">
        <p role="alert">Kirjautumistietoja ei voitu tarkistaa.</p>
        <a className="header-link" href="/staff/login">Yritä kirjautua uudelleen</a>
      </main>
    )
  }

  if (!account) {
    return (
      <main className="page staff-page">
        <section className="intro" aria-labelledby="staff-page-title">
          <p className="eyebrow">Henkilökunnan työtila</p>
          <h1 id="staff-page-title">Kirjaudu henkilökuntatilillä</h1>
          <a className="room-detail-book" href="/staff/login">
            Kirjaudu sisään
          </a>
        </section>
      </main>
    )
  }

  if (account.role === 'customer') {
    return (
      <main className="page staff-page">
        <section className="intro" aria-labelledby="staff-page-title">
          <p className="eyebrow">Henkilökunnan työtila</p>
          <h1 id="staff-page-title">Käyttö estetty</h1>
          <p className="intro-copy">Tällä tilillä ei ole henkilökunnan käyttöoikeuksia.</p>
          <a className="header-link" href="/staff/login">Kirjaudu henkilökuntatilillä</a>
        </section>
      </main>
    )
  }

  return <StaffWorkspace account={account} onLogout={logout} />
}

export default StaffPage
