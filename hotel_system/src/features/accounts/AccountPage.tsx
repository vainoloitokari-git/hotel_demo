import AccountPanel from './AccountPanel'

function AccountPage() {
  return (
    <main className="page account-page">
      <section className="intro" aria-labelledby="account-page-title">
        <p className="eyebrow">Käyttäjätili</p>
        <h1 id="account-page-title">Oma tili</h1>
        <p className="intro-copy">Kirjaudu sisään tai luo uusi asiakastili.</p>
      </section>
      <AccountPanel />
    </main>
  )
}

export default AccountPage
