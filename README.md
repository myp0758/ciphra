# Ciphra

Text and file encryption that runs in your browser.

Ciphra encrypts and decrypts on this device. The page does not upload text, files, or passwords, and it does not save them.

## Use

1. Choose **Encrypt** or **Decrypt**.
2. Enter text, or open any file. On encrypt, confirm the password.
3. Copy or download the result. Encrypted files download as `.ciphra`. Use the same password later to decrypt.

You can generate or copy a password, drop a file, paste from the clipboard, and send an encrypted result straight to Decrypt. Encrypted text from this session stays on the page until you refresh. Clear sits next to Encrypt.

If the plain text or decrypted result is JSON, Ciphra pretty-prints it. Extra spaces and line breaks in encrypted text are ignored so a wrapped paste can still decrypt.

Encrypted text starts with `CIPHRA1.` Encrypted files use the `.ciphra` format. Both use AES-256-GCM with PBKDF2.

Ciphra can be installed as an app and used offline after the first visit.

## Scripts

```bash
npm install
npm run dev
npm test
npm run build
```
