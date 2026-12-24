function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function downloadTextFile(contents: string, filename: string): void {
  saveBlob(new Blob([contents], { type: 'text/plain;charset=utf-8' }), filename)
}

export function downloadBytesFile(bytes: Uint8Array, filename: string, type: string): void {
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  saveBlob(new Blob([copy], { type: type || 'application/octet-stream' }), filename)
}
