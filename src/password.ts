const CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*-_=+'

export type PasswordScore = 0 | 1 | 2 | 3 | 4

export function generatePassword(length = 18): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  return Array.from(bytes, (byte) => CHARSET[byte % CHARSET.length]).join('')
}

export function scorePassword(password: string): PasswordScore {
  if (!password) {
    return 0
  }

  let score = 1
  if (password.length >= 8) score += 1
  if (password.length >= 12) score += 1
  if (/[a-z]/.test(password) && /[A-Z]/.test(password) && (/\d/.test(password) || /[^A-Za-z0-9]/.test(password))) {
    score += 1
  }

  return Math.min(score, 4) as PasswordScore
}

export function passwordLabel(score: PasswordScore): string {
  switch (score) {
    case 0:
      return 'Enter a password'
    case 1:
      return 'Weak'
    case 2:
      return 'Okay'
    case 3:
      return 'Good'
    case 4:
      return 'Strong'
  }
}
