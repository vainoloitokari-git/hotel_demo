import AccountPanel from './AccountPanel'

function AccountPage() {
  const requestedReturnTo = new URLSearchParams(window.location.search).get('returnTo')
  const returnTo = requestedReturnTo === '/reservations'
    || requestedReturnTo === '/rooms'
    ? requestedReturnTo
    : undefined

  return (
    <main className="page account-page">
      <section className="intro" aria-labelledby="account-page-title">
        <p className="eyebrow">Käyttäjätili</p>
        <h1 id="account-page-title">Oma tili</h1>
        <p className="intro-copy">Kirjaudu sisään tai luo uusi asiakastili.</p>
      </section>
      <AccountPanel returnTo={returnTo} />
    </main>
  )
}

export default AccountPage
