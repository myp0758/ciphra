const TEXT_EXTENSIONS = /\.(txt|md|csv|json|xml|html|css|js|ts|svg)$/i

export function formatBytes(size: number): string {
  if (size < 1024) {
    return `${size} B`
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`
  }
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

export function isTextLikeFile(file: File): boolean {
  return file.type.startsWith('text/') || TEXT_EXTENSIONS.test(file.name)
}

export function encryptedFileName(name: string): string {
  return `${name}.ciphra`
}
