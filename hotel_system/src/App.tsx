import AccountPage from './features/accounts/AccountPage'
import HomePage from './features/home/HomePage'
import ReservationsPage from './features/booking/ReservationsPage'
import StaffLoginPage from './features/staff/StaffLoginPage'
import StaffPage from './features/staff/StaffPage'
import RoomsPage from './features/rooms/RoomsPage'
import RoomDetail from './features/rooms/RoomDetail'

function App() {
  const pathname = window.location.pathname
  const roomMatch = pathname.match(/^\/rooms\/(\d+)\/?$/)
  const roomId = roomMatch ? Number(roomMatch[1]) : null
  const isHomePage = pathname === '/'
  const isRoomsPage = pathname === '/rooms' || pathname === '/rooms/'
  const isReservationsPage = pathname === '/reservations' || pathname === '/reservations/'
  const isStaffLoginPage = pathname === '/staff/login' || pathname === '/staff/login/'
  const isStaffPage = pathname === '/staff' || pathname === '/staff/'
  const isAccountPage = pathname === '/account' || pathname === '/account/'

  return (
    <div className="app-shell">
      <header className="site-header page">
        <a className="brand" href="/" aria-label="Hotel Demo etusivu">
          <span className="brand-mark" aria-hidden="true">H</span>
          <span>HOTEL DEMO</span>
        </a>
        <nav className="site-nav" aria-label="Päänavigaatio">
          <a className="header-link" href="/" aria-current={isHomePage ? 'page' : undefined}>
            Etusivu
          </a>
          <a
            className="header-link"
            href="/rooms"
            aria-current={isRoomsPage || roomId !== null ? 'page' : undefined}
          >
            Huoneet
          </a>
          <a
            className="header-link"
            href="/reservations"
            aria-current={isReservationsPage ? 'page' : undefined}
          >
            Varaukset
          </a>
          <a
            className="header-link"
            href="/staff/login"
            aria-current={isStaffPage || isStaffLoginPage ? 'page' : undefined}
          >
            Henkilökunnalle
          </a>
          <a
            className="header-link"
            href="/account"
            aria-current={isAccountPage ? 'page' : undefined}
          >
            Kirjaudu / Oma tili
          </a>
        </nav>
      </header>

      {isHomePage ? (
        <HomePage />
      ) : isAccountPage ? (
        <AccountPage />
      ) : isRoomsPage ? (
        <RoomsPage />
      ) : isReservationsPage ? (
        <ReservationsPage />
      ) : isStaffLoginPage ? (
        <StaffLoginPage />
      ) : isStaffPage ? (
        <StaffPage />
      ) : roomId !== null ? (
        <RoomDetail roomId={roomId} />
      ) : (
        <main className="page not-found-page">
          <h1>Sivua ei löytynyt</h1>
          <a className="header-link" href="/">Palaa etusivulle</a>
        </main>
      )}

      <footer className="site-footer page">Hotel Demo <span>·</span> Tervetuloa viihtymään</footer>
    </div>
  )
}

export default App
