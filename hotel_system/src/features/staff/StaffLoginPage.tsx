import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../accounts/useAuth'
import './StaffLoginPage.css'

function StaffLoginPage() {
  const { account, status, error, refresh, login, logout } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (account && account.role !== 'customer') {
      window.location.replace('/staff')
    }
  }, [account])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError('')
    setIsSubmitting(true)

    try {
      const signedInAccount = await login(email, password)
      if (signedInAccount.role === 'customer') {
        await logout()
        setFormError('Tällä tilillä ei ole henkilökunnan käyttöoikeuksia.')
        return
      }

      window.location.assign('/staff')
    } catch (requestError) {
      setFormError(
        requestError instanceof Error
          ? requestError.message
          : 'Kirjautuminen epäonnistui.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="page staff-login-page">
      <section className="staff-login-card" aria-labelledby="staff-login-title">
        <p className="eyebrow">Henkilökunnan kirjautuminen</p>
        <h1 id="staff-login-title">Kirjaudu sisään</h1>

        {status === 'loading' ? (
          <p className="staff-login-message" role="status">Tarkistetaan kirjautumista…</p>
        ) : status === 'error' ? (
          <div className="staff-login-feedback">
            <p className="staff-login-error" role="alert">{error}</p>
            <button
              className="staff-login-button"
              type="button"
              onClick={() => void refresh()}
            >
              Yritä uudelleen
            </button>
          </div>
        ) : account && account.role !== 'customer' ? (
          <p className="staff-login-message" role="status">Avataan henkilökunnan työtilaa…</p>
        ) : (
          <form className="staff-login-form" onSubmit={handleSubmit}>
            <label className="staff-login-field">
              <span>Sähköposti</span>
              <input
                autoComplete="username"
                type="email"
                maxLength={254}
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <label className="staff-login-field">
              <span>Salasana</span>
              <input
                autoComplete="current-password"
                type="password"
                maxLength={128}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            {formError && <p className="staff-login-error" role="alert">{formError}</p>}
            <button
              className="staff-login-button staff-login-button--primary"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Kirjaudutaan…' : 'Kirjaudu henkilökuntana'}
            </button>
          </form>
        )}

        <a className="staff-login-account-link" href="/account">Asiakastilille</a>
      </section>
    </main>
  )
}

export default StaffLoginPage
