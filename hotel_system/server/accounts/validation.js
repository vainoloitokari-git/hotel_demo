function normalizeEmail(email) {
  return email.trim().toLowerCase()
}

function isValidEmail(email) {
  return email.length <= 254
    && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function validateRegistration(value) {
  if (!isPlainObject(value)) return { error: 'Tilitiedot puuttuvat.' }
  if (typeof value.email !== 'string' || typeof value.password !== 'string') {
    return { error: 'Anna sähköpostiosoite ja salasana.' }
  }

  const email = normalizeEmail(value.email)
  if (!isValidEmail(email)) return { error: 'Anna kelvollinen sähköpostiosoite.' }

  const passwordLength = Array.from(value.password).length
  if (passwordLength < 12) {
    return { error: 'Salasanassa tulee olla vähintään 12 merkkiä.' }
  }
  if (passwordLength > 128 || Buffer.byteLength(value.password, 'utf8') > 1024) {
    return { error: 'Salasana on liian pitkä.' }
  }

  return { value: { email, password: value.password } }
}

export function validateLogin(value) {
  if (!isPlainObject(value)) return { error: 'Kirjautumistiedot puuttuvat.' }
  if (typeof value.email !== 'string' || typeof value.password !== 'string') {
    return { error: 'Anna sähköpostiosoite ja salasana.' }
  }

  const email = normalizeEmail(value.email)
  if (!isValidEmail(email)) return { error: 'Sähköposti tai salasana on väärin.' }
  if (Array.from(value.password).length > 128
    || Buffer.byteLength(value.password, 'utf8') > 1024) {
    return { error: 'Sähköposti tai salasana on väärin.' }
  }

  return { value: { email, password: value.password } }
}
