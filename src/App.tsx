import { useEffect, useMemo, useRef, useState } from 'react'
import {
  decryptFile,
  decryptText,
  encryptFile,
  encryptText,
  formatPlainText,
  isCiphraFile,
  normalizeCiphertext,
  MAX_FILE_BYTES,
  type FilePayload,
} from './crypto'
import { downloadBytesFile, downloadTextFile } from './download'
import { encryptedFileName, formatBytes, isTextLikeFile } from './files'
import {
  ClearIcon,
  CopyIcon,
  DownloadIcon,
  EyeIcon,
  EyeOffIcon,
  FolderIcon,
  LockIcon,
  MarkIcon,
  PasteIcon,
  SparkIcon,
  UnlockIcon,
} from './icons'
import { generatePassword, passwordLabel, scorePassword } from './password'

type Mode = 'encrypt' | 'decrypt'

type HistoryItem = {
  id: string
  createdAt: string
  ciphertext: string
}

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const CIPHER_PREFIX = 'CIPHRA1.'

function countWords(value: string): number {
  const trimmed = value.trim()
  return trimmed ? trimmed.split(/\s+/).length : 0
}

export default function App() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const installEventRef = useRef<BeforeInstallPromptEvent | null>(null)
  const [mode, setMode] = useState<Mode>('encrypt')
  const [source, setSource] = useState('')
  const [sourceFile, setSourceFile] = useState<FilePayload | null>(null)
  const [secret, setSecret] = useState('')
  const [confirmSecret, setConfirmSecret] = useState('')
  const [showSecret, setShowSecret] = useState(false)
  const [result, setResult] = useState('')
  const [resultFile, setResultFile] = useState<FilePayload | null>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [copiedPassword, setCopiedPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [canInstall, setCanInstall] = useState(false)

  const fileMode = sourceFile !== null
  const strength = scorePassword(secret)
  const copy = useMemo(() => {
    if (fileMode) {
      return mode === 'encrypt'
        ? {
            title: 'Encrypt a file',
            sourceLabel: 'File',
            sourcePlaceholder: '',
            action: 'Encrypt',
            busyAction: 'Encrypting...',
            resultLabel: 'Encrypted file',
            downloadName: 'ciphra-encrypted.ciphra',
          }
        : {
            title: 'Decrypt a file',
            sourceLabel: 'Encrypted file',
            sourcePlaceholder: '',
            action: 'Decrypt',
            busyAction: 'Decrypting...',
            resultLabel: 'Restored file',
            downloadName: 'ciphra-decrypted',
          }
    }

    return mode === 'encrypt'
      ? {
          title: 'Encrypt a message',
          sourceLabel: 'Plain text',
          sourcePlaceholder: 'Type, paste, or drop a file here',
          action: 'Encrypt',
          busyAction: 'Encrypting...',
          resultLabel: 'Encrypted output',
          downloadName: 'ciphra-encrypted.txt',
        }
      : {
          title: 'Decrypt a message',
          sourceLabel: 'Encrypted text',
          sourcePlaceholder: 'Paste text that starts with CIPHRA1.',
          action: 'Decrypt',
          busyAction: 'Decrypting...',
          resultLabel: 'Decrypted output',
          downloadName: 'ciphra-decrypted.txt',
        }
  }, [fileMode, mode])

  useEffect(() => {
    function onBeforeInstall(event: Event) {
      event.preventDefault()
      installEventRef.current = event as BeforeInstallPromptEvent
      setCanInstall(true)
    }

    function onInstalled() {
      installEventRef.current = null
      setCanInstall(false)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  function resetFeedback() {
    setResult('')
    setResultFile(null)
    setError('')
    setCopied(false)
  }

  function switchMode(nextMode: Mode) {
    setMode(nextMode)
    setSource('')
    setSourceFile(null)
    setSecret('')
    setConfirmSecret('')
    setShowSecret(false)
    setCopiedPassword(false)
    resetFeedback()
  }

  function clearAll() {
    setSource('')
    setSourceFile(null)
    setSecret('')
    setConfirmSecret('')
    setShowSecret(false)
    setCopiedPassword(false)
    resetFeedback()
  }

  function updateSource(value: string, options?: { format?: boolean }) {
    setSourceFile(null)
    const compactCipher = normalizeCiphertext(value)
    if (compactCipher.startsWith(CIPHER_PREFIX)) {
      setMode('decrypt')
      setSource(compactCipher)
      setConfirmSecret('')
      resetFeedback()
      return
    }

    setSource(options?.format && mode === 'encrypt' ? formatPlainText(value) : value)
    resetFeedback()
  }

  function makePassword() {
    const next = generatePassword()
    setSecret(next)
    setConfirmSecret(next)
    setShowSecret(true)
    setCopiedPassword(false)
    resetFeedback()
  }

  async function openFile(file: File | undefined) {
    if (!file) {
      return
    }

    if (file.size > MAX_FILE_BYTES) {
      setError('That file is larger than 25 MB.')
      return
    }

    try {
      const bytes = new Uint8Array(await file.arrayBuffer())

      if (isCiphraFile(bytes) || file.name.toLowerCase().endsWith('.ciphra')) {
        setMode('decrypt')
        setSource('')
        setSourceFile({
          name: file.name,
          type: file.type || 'application/octet-stream',
          bytes,
        })
        setConfirmSecret('')
        resetFeedback()
        return
      }

      if (isTextLikeFile(file)) {
        updateSource(new TextDecoder().decode(bytes), { format: true })
        return
      }

      if (mode === 'decrypt') {
        setError('Open a .ciphra file, or paste encrypted text that starts with CIPHRA1.')
        return
      }

      setSource('')
      setSourceFile({
        name: file.name,
        type: file.type || 'application/octet-stream',
        bytes,
      })
      resetFeedback()
    } catch {
      setError('Could not read that file.')
    }
  }

  async function pasteSource() {
    try {
      const text = await navigator.clipboard.readText()
      updateSource(text, { format: true })
    } catch {
      setError('Could not paste. Paste into the text box instead.')
    }
  }

  async function copyText(value: string, onCopied: (copied: boolean) => void) {
    try {
      await navigator.clipboard.writeText(value)
      onCopied(true)
      setError('')
      return
    } catch {
      onCopied(false)
      setError('Could not copy. Select the text and copy it manually.')
    }
  }

  async function installApp() {
    const event = installEventRef.current
    if (!event) {
      return
    }

    await event.prompt()
    await event.userChoice
    installEventRef.current = null
    setCanInstall(false)
  }

  async function run() {
    resetFeedback()

    if ((!fileMode && !source.trim()) || !secret) {
      setError(fileMode ? 'Choose a file and enter a password.' : 'Enter both the text and a password.')
      return
    }

    if (mode === 'encrypt' && secret !== confirmSecret) {
      setError('The two passwords do not match.')
      return
    }

    setBusy(true)
    try {
      if (fileMode && sourceFile) {
        if (mode === 'encrypt') {
          const encrypted = await encryptFile(sourceFile, secret)
          setResultFile({
            name: encryptedFileName(sourceFile.name),
            type: 'application/octet-stream',
            bytes: encrypted,
          })
          return
        }

        const restored = await decryptFile(sourceFile.bytes, secret)
        setResultFile(restored)
        return
      }

      if (mode === 'encrypt') {
        const formatted = formatPlainText(source)
        setSource(formatted)
        const encrypted = await encryptText(formatted, secret)
        setResult(encrypted)
        setHistory((current) =>
          [
            {
              id: `${Date.now()}`,
              createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              ciphertext: encrypted,
            },
            ...current,
          ].slice(0, 6),
        )
        return
      }

      const compactSource = normalizeCiphertext(source)
      setSource(compactSource)
      const decrypted = await decryptText(compactSource, secret)
      setResult(formatPlainText(decrypted))
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Could not decrypt. Check the password and the encrypted data.',
      )
    } finally {
      setBusy(false)
    }
  }

  function decryptThisResult() {
    setMode('decrypt')
    setConfirmSecret('')
    if (resultFile) {
      setSource('')
      setSourceFile(resultFile)
    } else {
      setSourceFile(null)
      setSource(result)
    }
    resetFeedback()
  }

  function openHistoryItem(item: HistoryItem) {
    setMode('decrypt')
    setSourceFile(null)
    setSource(item.ciphertext)
    setConfirmSecret('')
    resetFeedback()
  }

  function downloadResult() {
    if (resultFile) {
      downloadBytesFile(resultFile.bytes, resultFile.name, resultFile.type)
      return
    }
    downloadTextFile(result, copy.downloadName)
  }

  const resultPreview =
    resultFile && resultFile.type.startsWith('text/')
      ? new TextDecoder().decode(resultFile.bytes)
      : ''

  return (
    <div className="page">
      <header className="topbar">
        <a className="brand" href="/">
          <MarkIcon className="brand-mark" />
          <span>
            <strong>Ciphra</strong>
            <small>Lock a message. Open it later.</small>
          </span>
        </a>

        {canInstall ? (
          <div className="topbar-actions">
            <button
              className="tool-button install-button"
              type="button"
              title="Install Ciphra on this device"
              onClick={() => void installApp()}
            >
              Install
            </button>
          </div>
        ) : null}
      </header>

      <main className="workspace">
        <div className="mode-switch" role="tablist" aria-label="Encrypt or decrypt">
          <button
            className={mode === 'encrypt' ? 'mode active' : 'mode'}
            type="button"
            role="tab"
            aria-selected={mode === 'encrypt'}
            onClick={() => switchMode('encrypt')}
          >
            <LockIcon className="icon" />
            Encrypt
          </button>
          <button
            className={mode === 'decrypt' ? 'mode active' : 'mode'}
            type="button"
            role="tab"
            aria-selected={mode === 'decrypt'}
            onClick={() => switchMode('decrypt')}
          >
            <UnlockIcon className="icon" />
            Decrypt
          </button>
        </div>

        <div className="main-head">
          <div>
            <p className="kicker">{mode === 'encrypt' ? 'Encrypt' : 'Decrypt'}</p>
            <h1>{copy.title}</h1>
          </div>
          <div className="head-actions">
            <button
              className="tool-button"
              type="button"
              onClick={() => fileInputRef.current?.click()}
            >
              <FolderIcon className="icon" />
              Open file
            </button>
            <button className="tool-button" type="button" onClick={() => void pasteSource()}>
              <PasteIcon className="icon" />
              Paste
            </button>
            <input
              ref={fileInputRef}
              className="sr-only"
              type="file"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(event) => {
                void openFile(event.target.files?.[0])
                event.target.value = ''
              }}
            />
          </div>
        </div>

        <form
          className="board"
          onSubmit={(event) => {
            event.preventDefault()
            void run()
          }}
          onKeyDown={(event) => {
            if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
              event.preventDefault()
              void run()
            }
          }}
        >
          <section
            className={dragging ? 'pane dragging' : 'pane'}
            onDragOver={(event) => {
              event.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault()
              setDragging(false)
              void openFile(event.dataTransfer.files[0])
            }}
          >
            <div className="pane-head">
              <label htmlFor={fileMode ? undefined : 'source-text'}>{copy.sourceLabel}</label>
              <span>
                {fileMode && sourceFile
                  ? formatBytes(sourceFile.bytes.length)
                  : `${source.length} characters · ${countWords(source)} words`}
              </span>
            </div>

            {fileMode && sourceFile ? (
              <div className="file-card">
                <FolderIcon className="icon" />
                <div>
                  <strong>{sourceFile.name}</strong>
                  <span>{sourceFile.type || 'Unknown type'}</span>
                </div>
              </div>
            ) : (
              <textarea
                id="source-text"
                value={source}
                onChange={(event) => updateSource(event.target.value)}
                placeholder={copy.sourcePlaceholder}
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
              />
            )}

            <div className="field">
              <div className="pane-head">
                <label htmlFor="secret-key">Password</label>
                <div className="inline-actions">
                  {mode === 'encrypt' ? (
                    <button className="tool-button" type="button" onClick={makePassword}>
                      <SparkIcon className="icon" />
                      Generate
                    </button>
                  ) : null}
                  <button
                    className="tool-button icon-only"
                    type="button"
                    disabled={!secret}
                    aria-label={copiedPassword ? 'Password copied' : 'Copy password'}
                    title={copiedPassword ? 'Copied' : 'Copy password'}
                    onClick={() => void copyText(secret, setCopiedPassword)}
                  >
                    <CopyIcon className="icon" />
                  </button>
                </div>
              </div>
              <div className="password-row">
                <input
                  id="secret-key"
                  type={showSecret ? 'text' : 'password'}
                  value={secret}
                  onChange={(event) => {
                    setSecret(event.target.value)
                    setCopiedPassword(false)
                    resetFeedback()
                  }}
                  autoComplete="new-password"
                />
                <button
                  className="tool-button icon-only"
                  type="button"
                  aria-label={showSecret ? 'Hide password' : 'Show password'}
                  title={showSecret ? 'Hide password' : 'Show password'}
                  onClick={() => setShowSecret((current) => !current)}
                >
                  {showSecret ? <EyeOffIcon className="icon" /> : <EyeIcon className="icon" />}
                </button>
              </div>
              <div className="strength" aria-live="polite">
                <div className="strength-bars" aria-hidden="true">
                  {[1, 2, 3, 4].map((level) => (
                    <span
                      key={level}
                      className={strength >= level ? `bar on score-${strength}` : 'bar'}
                    />
                  ))}
                </div>
                <span>{passwordLabel(strength)}</span>
              </div>
            </div>

            {mode === 'encrypt' ? (
              <div className="field">
                <label htmlFor="confirm-key">Confirm password</label>
                <input
                  id="confirm-key"
                  type={showSecret ? 'text' : 'password'}
                  value={confirmSecret}
                  onChange={(event) => {
                    setConfirmSecret(event.target.value)
                    resetFeedback()
                  }}
                  autoComplete="new-password"
                />
              </div>
            ) : null}

            <div className="actions">
              <button className="primary" type="submit" disabled={busy}>
                {mode === 'encrypt' ? <LockIcon className="icon" /> : <UnlockIcon className="icon" />}
                {busy ? copy.busyAction : copy.action}
              </button>
              <button className="tool-button" type="button" onClick={clearAll} disabled={busy}>
                <ClearIcon className="icon" />
                Clear
              </button>
              <span className="shortcut">Ctrl + Enter</span>
            </div>

            {error ? (
              <p className="error" role="alert">
                {error}
              </p>
            ) : null}
          </section>

          <section className="pane result-pane">
            <div className="pane-head">
              <label htmlFor={resultFile ? undefined : 'result-text'}>{copy.resultLabel}</label>
              <div className="result-actions">
                <button
                  className="tool-button icon-only"
                  type="button"
                  onClick={() => void copyText(result, setCopied)}
                  disabled={!result}
                  aria-label={copied ? 'Result copied' : 'Copy result'}
                  title={copied ? 'Copied' : 'Copy result'}
                >
                  <CopyIcon className="icon" />
                </button>
                <button
                  className="tool-button icon-only"
                  type="button"
                  disabled={!result && !resultFile}
                  aria-label="Download result"
                  title="Download result"
                  onClick={downloadResult}
                >
                  <DownloadIcon className="icon" />
                </button>
              </div>
            </div>

            {resultFile ? (
              <div className="file-card result-file">
                <FolderIcon className="icon" />
                <div>
                  <strong>{resultFile.name}</strong>
                  <span>
                    {formatBytes(resultFile.bytes.length)}
                    {resultPreview ? ` · ${resultPreview.slice(0, 80)}` : ''}
                  </span>
                </div>
              </div>
            ) : result ? (
              <textarea
                id="result-text"
                className="result-text"
                value={result}
                readOnly
                spellCheck={false}
              />
            ) : (
              <div className="empty-result">
                <p>No output yet</p>
                <span>The result will show here after you {mode}.</span>
              </div>
            )}

            {mode === 'encrypt' && (result || resultFile) ? (
              <button className="tool-button decrypt-next" type="button" onClick={decryptThisResult}>
                <UnlockIcon className="icon" />
                Decrypt this result
              </button>
            ) : (
              <p className="hint">Keep the password. It is the only way to open this later.</p>
            )}
          </section>
        </form>

        <section className="history">
          <div className="pane-head">
            <h2>This session</h2>
            <span>Encrypted text only. Cleared when you refresh.</span>
          </div>
          {history.length === 0 ? (
            <p className="hint">No encrypted messages yet.</p>
          ) : (
            <ul>
              {history.map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={() => openHistoryItem(item)}>
                    <span className="history-meta">
                      <LockIcon className="icon" />
                      <strong>{item.createdAt}</strong>
                    </span>
                    <span>{item.ciphertext.slice(0, 42)}...</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      <footer className="footer">
        <p>Runs in this browser. Nothing is uploaded.</p>
        <p>Ciphra</p>
      </footer>
    </div>
  )
}
