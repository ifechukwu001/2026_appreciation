/** Copies text using the Clipboard API when available, with a legacy fallback. */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (import.meta.client && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    }
    catch {
      // Permission can be denied in some embedded browsers; try the fallback.
    }
  }

  if (!import.meta.client) {
    return false
  }

  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.top = '0'
    textarea.style.left = '-9999px'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const copied = document.execCommand('copy')
    textarea.remove()
    return copied
  }
  catch {
    return false
  }
}
