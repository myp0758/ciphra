const PREFIX = 'CIPHRA1.'
const FILE_MAGIC = 'CIPHRAF1'
const FILE_VERSION = 1
const SALT_LENGTH = 16
const IV_LENGTH = 12
const TAG_LENGTH = 16
const ITERATIONS = 310_000
const MAX_NAME_BYTES = 255
const MAX_TYPE_BYTES = 127

export const MAX_FILE_BYTES = 25 * 1024 * 1024

export type FilePayload = {
  name: string
  type: string
  bytes: Uint8Array
}

export class CryptoError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CryptoError'
  }
}

function toBufferSource(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  return copy
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function fromBase64Url(value: string): Uint8Array {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
  const padding = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4))
  const binary = atob(normalized + padding)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes
}

async function deriveKey(secret: string, salt: Uint8Array): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey(
    'raw',
    toBufferSource(new TextEncoder().encode(secret)),
    'PBKDF2',
    false,
    ['deriveKey'],
  )

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: toBufferSource(salt),
      iterations: ITERATIONS,
      hash: 'SHA-256',
    },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

async function encryptBytes(plainBytes: Uint8Array, secret: string): Promise<Uint8Array> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH))
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH))
  const key = await deriveKey(secret, salt)
  const cipherBytes = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: toBufferSource(iv) },
      key,
      toBufferSource(plainBytes),
    ),
  )

  const packed = new Uint8Array(SALT_LENGTH + IV_LENGTH + cipherBytes.length)
  packed.set(salt, 0)
  packed.set(iv, SALT_LENGTH)
  packed.set(cipherBytes, SALT_LENGTH + IV_LENGTH)
  return packed
}

async function decryptBytes(packed: Uint8Array, secret: string): Promise<Uint8Array> {
  if (packed.length < SALT_LENGTH + IV_LENGTH + TAG_LENGTH) {
    throw new CryptoError('Could not decrypt. Check the password and the encrypted data.')
  }

  const salt = packed.slice(0, SALT_LENGTH)
  const iv = packed.slice(SALT_LENGTH, SALT_LENGTH + IV_LENGTH)
  const cipherBytes = packed.slice(SALT_LENGTH + IV_LENGTH)

  try {
    const key = await deriveKey(secret, salt)
    const plainBytes = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: toBufferSource(iv) },
      key,
      toBufferSource(cipherBytes),
    )
    return new Uint8Array(plainBytes)
  } catch {
    throw new CryptoError('Could not decrypt. Check the password and the encrypted data.')
  }
}

function writeUint16(target: Uint8Array, offset: number, value: number): void {
  target[offset] = (value >> 8) & 0xff
  target[offset + 1] = value & 0xff
}

function readUint16(source: Uint8Array, offset: number): number {
  return (source[offset] << 8) | source[offset + 1]
}

function packFilePayload(file: FilePayload): Uint8Array {
  const nameBytes = new TextEncoder().encode(file.name)
  const typeBytes = new TextEncoder().encode(file.type || 'application/octet-stream')

  if (nameBytes.length === 0 || nameBytes.length > MAX_NAME_BYTES) {
    throw new CryptoError('That file name cannot be encrypted.')
  }
  if (typeBytes.length > MAX_TYPE_BYTES) {
    throw new CryptoError('That file type cannot be encrypted.')
  }

  const packed = new Uint8Array(2 + nameBytes.length + 2 + typeBytes.length + file.bytes.length)
  writeUint16(packed, 0, nameBytes.length)
  packed.set(nameBytes, 2)
  writeUint16(packed, 2 + nameBytes.length, typeBytes.length)
  packed.set(typeBytes, 4 + nameBytes.length)
  packed.set(file.bytes, 4 + nameBytes.length + typeBytes.length)
  return packed
}

function unpackFilePayload(payload: Uint8Array): FilePayload {
  if (payload.length < 4) {
    throw new CryptoError('Could not decrypt. Check the password and the encrypted data.')
  }

  const nameLength = readUint16(payload, 0)
  const typeOffset = 2 + nameLength
  if (nameLength === 0 || typeOffset + 2 > payload.length) {
    throw new CryptoError('Could not decrypt. Check the password and the encrypted data.')
  }

  const typeLength = readUint16(payload, typeOffset)
  const dataOffset = typeOffset + 2 + typeLength
  if (dataOffset > payload.length) {
    throw new CryptoError('Could not decrypt. Check the password and the encrypted data.')
  }

  return {
    name: new TextDecoder().decode(payload.slice(2, 2 + nameLength)),
    type: new TextDecoder().decode(payload.slice(typeOffset + 2, dataOffset)),
    bytes: payload.slice(dataOffset),
  }
}

export function isCiphraFile(bytes: Uint8Array): boolean {
  if (bytes.length < FILE_MAGIC.length + 1) {
    return false
  }
  return new TextDecoder().decode(bytes.slice(0, FILE_MAGIC.length)) === FILE_MAGIC
}

export async function encryptText(plainText: string, secret: string): Promise<string> {
  const packed = await encryptBytes(new TextEncoder().encode(plainText), secret)
  return `${PREFIX}${toBase64Url(packed)}`
}

export function normalizeCiphertext(payload: string): string {
  return payload.replace(/\s+/g, '')
}

export async function decryptText(payload: string, secret: string): Promise<string> {
  const compact = normalizeCiphertext(payload)
  if (!compact.startsWith(PREFIX)) {
    throw new CryptoError('This does not look like Ciphra encrypted text.')
  }

  let packed: Uint8Array
  try {
    packed = fromBase64Url(compact.slice(PREFIX.length))
  } catch {
    throw new CryptoError('Could not decrypt. Check the password and the encrypted text.')
  }

  try {
    return new TextDecoder().decode(await decryptBytes(packed, secret))
  } catch (caught) {
    if (caught instanceof CryptoError) {
      throw new CryptoError('Could not decrypt. Check the password and the encrypted text.')
    }
    throw caught
  }
}

export async function encryptFile(file: FilePayload, secret: string): Promise<Uint8Array> {
  if (file.bytes.length > MAX_FILE_BYTES) {
    throw new CryptoError('That file is larger than 25 MB.')
  }

  const encrypted = await encryptBytes(packFilePayload(file), secret)
  const magic = new TextEncoder().encode(FILE_MAGIC)
  const packed = new Uint8Array(magic.length + 1 + encrypted.length)
  packed.set(magic, 0)
  packed[magic.length] = FILE_VERSION
  packed.set(encrypted, magic.length + 1)
  return packed
}

export async function decryptFile(packed: Uint8Array, secret: string): Promise<FilePayload> {
  if (!isCiphraFile(packed) || packed[FILE_MAGIC.length] !== FILE_VERSION) {
    throw new CryptoError('This does not look like a Ciphra encrypted file.')
  }

  const payload = await decryptBytes(packed.slice(FILE_MAGIC.length + 1), secret)
  return unpackFilePayload(payload)
}

function tidyPlainText(value: string): string {
  return value.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n')
}

function formatJsonValue(value: string): string | null {
  try {
    const parsed: unknown = JSON.parse(value)
    if (typeof parsed === 'string') {
      return formatJsonValue(parsed.trim())
    }
    if (parsed !== null && typeof parsed === 'object') {
      return JSON.stringify(parsed, null, 2)
    }
    return null
  } catch {
    return null
  }
}

export function formatPlainText(value: string): string {
  const trimmed = value.replace(/^\uFEFF/, '').trim()
  if (!trimmed) {
    return value
  }

  const json = formatJsonValue(trimmed)
  if (json !== null) {
    return json
  }

  return tidyPlainText(value)
}

export function formatDecryptedText(value: string): string {
  return formatPlainText(value)
}
