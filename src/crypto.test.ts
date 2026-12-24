import { describe, expect, it } from 'vitest'
import {
  decryptFile,
  decryptText,
  encryptFile,
  encryptText,
  formatDecryptedText,
  formatPlainText,
  isCiphraFile,
  normalizeCiphertext,
} from './crypto'

describe('ciphra crypto', () => {
  it('round-trips text with the same key', async () => {
    const secret = 'correct horse battery staple'
    const encrypted = await encryptText('Meet me at the north gate.', secret)

    expect(encrypted.startsWith('CIPHRA1.')).toBe(true)
    await expect(decryptText(encrypted, secret)).resolves.toBe('Meet me at the north gate.')
  })

  it('rejects a wrong key', async () => {
    const encrypted = await encryptText('classified', 'right-key')
    await expect(decryptText(encrypted, 'wrong-key')).rejects.toThrow(
      'Could not decrypt. Check the password and the encrypted text.',
    )
  })

  it('pretty-prints JSON after decrypt formatting', () => {
    expect(formatDecryptedText('{"ok":true,"count":2}')).toBe('{\n  "ok": true,\n  "count": 2\n}')
  })

  it('formats unformatted JSON with extra gaps', () => {
    expect(formatPlainText('{\n\n  "ok"  :  true,\n  "count": 2\n\n}')).toBe(
      '{\n  "ok": true,\n  "count": 2\n}',
    )
  })

  it('tidies extra blank lines in plain text', () => {
    expect(formatPlainText('Meet me   \n\n\n\nat the gate.  ')).toBe('Meet me\n\nat the gate.')
  })

  it('decrypts ciphertext that contains spaces and line breaks', async () => {
    const secret = 'correct horse battery staple'
    const encrypted = await encryptText('Meet me at the north gate.', secret)
    const wrapped = `${encrypted.slice(0, 18)}\n ${encrypted.slice(18, 40)}  ${encrypted.slice(40)}`

    expect(normalizeCiphertext(wrapped).startsWith('CIPHRA1.')).toBe(true)
    await expect(decryptText(wrapped, secret)).resolves.toBe('Meet me at the north gate.')
  })

  it('round-trips a file and keeps its name and type', async () => {
    const secret = 'file-secret'
    const original = {
      name: 'notes.bin',
      type: 'application/octet-stream',
      bytes: new Uint8Array([0, 1, 2, 250, 255]),
    }

    const encrypted = await encryptFile(original, secret)
    expect(isCiphraFile(encrypted)).toBe(true)

    const restored = await decryptFile(encrypted, secret)
    expect(restored.name).toBe('notes.bin')
    expect(restored.type).toBe('application/octet-stream')
    expect(Array.from(restored.bytes)).toEqual([0, 1, 2, 250, 255])
  })

  it('rejects a wrong password for files', async () => {
    const encrypted = await encryptFile(
      {
        name: 'secret.dat',
        type: 'application/octet-stream',
        bytes: new Uint8Array([9, 8, 7]),
      },
      'right-key',
    )

    await expect(decryptFile(encrypted, 'wrong-key')).rejects.toThrow(
      'Could not decrypt. Check the password and the encrypted data.',
    )
  })
})
