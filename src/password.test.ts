import { describe, expect, it } from 'vitest'
import { generatePassword, scorePassword } from './password'

describe('password helpers', () => {
  it('generates a password of the requested length', () => {
    expect(generatePassword(18)).toHaveLength(18)
  })

  it('scores a short password as weak and a mixed password as strong', () => {
    expect(scorePassword('abc')).toBe(1)
    expect(scorePassword('CorrectHorse9!')).toBe(4)
  })
})
