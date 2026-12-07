import { useCallback, useEffect, useState } from 'react'
import type { Account } from '../../types'
import {
  fetchCurrentAccount,
  loginAccount,
  logoutAccount,
  registerAccount,
} from './authApi'

type AuthStatus = 'loading' | 'anonymous' | 'authenticated' | 'error'

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Käyttäjätilin käsittely epäonnistui.'
}

export function useAuth() {
  const [account, setAccount] = useState<Account | null>(null)
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    setError('')
    setStatus('loading')

    try {
      const currentAccount = await fetchCurrentAccount()
      setAccount(currentAccount)
      setStatus(currentAccount ? 'authenticated' : 'anonymous')
    } catch (requestError) {
      setError(errorMessage(requestError))
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchCurrentAccount().then((currentAccount) => {
      if (!active) return
      setAccount(currentAccount)
      setStatus(currentAccount ? 'authenticated' : 'anonymous')
    }).catch((requestError: unknown) => {
      if (!active) return
      setError(errorMessage(requestError))
      setStatus('error')
    })

    return () => {
      active = false
    }
  }, [])

  const register = async (email: string, password: string): Promise<Account> => {
    try {
      const newAccount = await registerAccount(email, password)
      setAccount(newAccount)
      setError('')
      setStatus('authenticated')
      return newAccount
    } catch (requestError) {
      throw new Error(errorMessage(requestError))
    }
  }

  const login = async (email: string, password: string): Promise<Account> => {
    try {
      const signedInAccount = await loginAccount(email, password)
      setAccount(signedInAccount)
      setError('')
      setStatus('authenticated')
      return signedInAccount
    } catch (requestError) {
      throw new Error(errorMessage(requestError))
    }
  }

  const logout = async (): Promise<void> => {
    try {
      await logoutAccount()
      setAccount(null)
      setError('')
      setStatus('anonymous')
    } catch (requestError) {
      throw new Error(errorMessage(requestError))
    }
  }

  return { account, status, error, refresh, register, login, logout }
}
