import { useState, type FormEvent } from 'react'
import { useAuth } from './useAuth'
import './AccountPanel.css'

type FormMode = 'login' | 'register'

type AccountPanelProps = {
  returnTo?: '/reservations' | '/rooms'
}

const roleLabels = {
  customer: 'Asiakas',
  staff: 'Henkilökunta',
  admin: 'Ylläpitäjä',
}

function AccountPanel({ returnTo }: AccountPanelProps) {
  const { account, status, error, refresh, register, login, logout } = useAuth()
  const [mode, setMode] = useState<FormMode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSubmitting(true)
    setFormError('')
    setMessage('')

    try {
      if (mode === 'register') {
        const newAccount = await register(email, password)
        if (
          (returnTo === '/reservations' || returnTo === '/rooms')
          && newAccount.role === 'customer'
        ) {
          window.location.assign(returnTo)
          return
        }
        setMessage('Tili luotiin ja olet kirjautunut sisään.')
      } else {
        await login(email, password)
        if (
          returnTo === '/reservations'
          || returnTo === '/rooms'
        ) {
          window.location.assign(returnTo)
          return
        }
        setMessage('Kirjautuminen onnistui.')
      }
      setPassword('')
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

  const handleLogout = async () => {
    setIsSubmitting(true)
    setFormError('')
    setMessage('')

    try {
      await logout()
      setMessage('Kirjauduit ulos.')
      setPassword('')
    } catch (requestError) {
      setFormError(
        requestError instanceof Error
          ? requestError.message
          : 'Uloskirjautuminen epäonnistui.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="account-panel" aria-labelledby="account-title">
      <div className="account-panel-heading">
        <div>
          <p className="account-eyebrow">Käyttäjätili</p>
          <h2 id="account-title">
            {account ? 'Olet kirjautunut sisään' : 'Kirjaudu tai luo tili'}
          </h2>
        </div>
        {account && (
          <span className="account-role">
            {account.role === 'customer' && account.canAccessStaff
              ? 'Asiakas · esittelytila'
              : roleLabels[account.role]}
          </span>
        )}
      </div>

      {status === 'loading' ? (
        <p className="account-message" role="status">Tarkistetaan kirjautumista…</p>
      ) : status === 'error' ? (
        <div className="account-feedback">
          <p className="account-error" role="alert">{error}</p>
          <button
            className="account-button"
            type="button"
            onClick={() => void refresh()}
          >
            Yritä uudelleen
          </button>
        </div>
      ) : account ? (
        <div className="account-signed-in">
          <p className="account-email">{account.email}</p>
          {formError && <p className="account-error" role="alert">{formError}</p>}
          <a
            className="account-link"
            href={account.canAccessStaff ? '/staff' : '/reservations'}
          >
            {account.canAccessStaff ? 'Avaa henkilökunnan sivu' : 'Katso omat varaukset'}
          </a>
          <button
            className="account-button"
            type="button"
            onClick={() => void handleLogout()}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Kirjaudutaan ulos…' : 'Kirjaudu ulos'}
          </button>
        </div>
      ) : (
        <>
          <div className="account-mode" aria-label="Valitse toiminto">
            <button
              className={mode === 'login' ? 'is-selected' : ''}
              type="button"
              onClick={() => {
                setMode('login')
                setFormError('')
                setMessage('')
              }}
            >
              Kirjaudu sisään
            </button>
            <button
              className={mode === 'register' ? 'is-selected' : ''}
              type="button"
              onClick={() => {
                setMode('register')
                setFormError('')
                setMessage('')
              }}
            >
              Luo asiakastili
            </button>
          </div>
          <form className="account-form" onSubmit={handleSubmit}>
            <label className="account-field">
              <span>Sähköposti</span>
              <input
                autoComplete="email"
                type="email"
                maxLength={254}
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <label className="account-field">
              <span>Salasana</span>
              <input
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                type="password"
                minLength={mode === 'register' ? 12 : undefined}
                maxLength={128}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              {mode === 'register' && (
                <small>Vähintään 12 merkkiä. Tili luodaan asiakasroolilla.</small>
              )}
            </label>
            {formError && <p className="account-error" role="alert">{formError}</p>}
            {message && <p className="account-message" role="status">{message}</p>}
            <button
              className="account-button account-button--primary"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? 'Hetki…'
                : mode === 'register'
                  ? 'Luo tili'
                  : 'Kirjaudu sisään'}
            </button>
          </form>
        </>
      )}
    </section>
  )
}

export default AccountPanel
