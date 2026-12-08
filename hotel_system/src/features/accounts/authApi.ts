import type { Account } from '../../types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseAccount(value: unknown): Account {
  if (
    !isRecord(value)
    || typeof value.id !== 'number'
    || !Number.isInteger(value.id)
    || typeof value.email !== 'string'
    || (value.role !== 'customer' && value.role !== 'staff' && value.role !== 'admin')
    || typeof value.canAccessStaff !== 'boolean'
  ) {
    throw new Error('Palvelin palautti virheelliset käyttäjätilin tiedot.')
  }

  return {
    id: value.id,
    email: value.email,
    role: value.role,
    canAccessStaff: value.canAccessStaff,
  }
}

async function readResponse(response: Response): Promise<unknown> {
  let value: unknown
  try {
    value = await response.json()
  } catch {
    throw new Error(`Palvelinvirhe (${response.status}).`)
  }

  if (!response.ok) {
    const message = isRecord(value) && typeof value.error === 'string'
      ? value.error
      : `Palvelinvirhe (${response.status}).`
    throw new Error(message)
  }

  return value
}

async function sendCredentials(
  path: '/api/auth/register' | '/api/auth/login',
  email: string,
  password: string,
): Promise<Account> {
  const response = await fetch(path, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })

  return parseAccount(await readResponse(response))
}

export async function fetchCurrentAccount(): Promise<Account | null> {
  const response = await fetch('/api/auth/me', { credentials: 'same-origin' })
  if (response.status === 204) return null
  return parseAccount(await readResponse(response))
}

export function registerAccount(email: string, password: string): Promise<Account> {
  return sendCredentials('/api/auth/register', email, password)
}

export function loginAccount(email: string, password: string): Promise<Account> {
  return sendCredentials('/api/auth/login', email, password)
}

export async function logoutAccount(): Promise<void> {
  const response = await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'same-origin',
  })
  await readResponse(response)
}
