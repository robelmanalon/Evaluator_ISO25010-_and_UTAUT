export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

export function toDate(value) {
  if (!value) return null
  if (typeof value.toDate === 'function') {
    try {
      return value.toDate()
    } catch {
      return null
    }
  }
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDate(value) {
  const date = toDate(value)
  if (!date) return '—'
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export function toIsoString(value) {
  const date = toDate(value)
  return date ? date.toISOString() : ''
}

export function toast(message, type = 'info') {
  const area = document.getElementById('toast-area')
  if (!area) return

  const item = document.createElement('div')
  item.className = `toast toast-${type}`
  item.setAttribute('role', type === 'error' ? 'alert' : 'status')
  item.innerHTML = `
    <span class="toast-message">${escapeHtml(message)}</span>
    <button type="button" class="toast-close" aria-label="Dismiss notification">&times;</button>
  `

  area.appendChild(item)
  const remove = () => item.remove()
  item.querySelector('.toast-close').addEventListener('click', remove)
  window.setTimeout(remove, type === 'error' ? 9000 : 6000)
}

export function openModal({
  title,
  bodyHtml = '',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  danger = false,
  size = 'medium',
  onConfirm,
  onMount
}) {
  return new Promise((resolve) => {
    const root = document.getElementById('modal-root')
    if (!root) {
      resolve(false)
      return
    }

    root.innerHTML = `
      <div class="modal-backdrop">
        <section class="modal modal-${size}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <header class="modal-header">
            <div>
              <p class="modal-eyebrow">ROADRESCUE</p>
              <h2 id="modal-title" class="modal-title">${escapeHtml(title)}</h2>
            </div>
            <button type="button" class="icon-button" data-modal-close aria-label="Close dialog">&times;</button>
          </header>
          <div class="modal-body">${bodyHtml}</div>
          <footer class="modal-footer">
            <button type="button" class="btn btn-ghost" data-modal-cancel>${escapeHtml(cancelText)}</button>
            <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-modal-confirm>
              ${escapeHtml(confirmText)}
            </button>
          </footer>
        </section>
      </div>
    `

    const modal = root.querySelector('.modal')
    const confirmButton = root.querySelector('[data-modal-confirm]')
    const cancelButton = root.querySelector('[data-modal-cancel]')
    const closeButton = root.querySelector('[data-modal-close]')
    const backdrop = root.querySelector('.modal-backdrop')
    let settled = false

    function cleanup() {
      document.removeEventListener('keydown', handleKeydown)
      root.innerHTML = ''
    }

    function finish(value) {
      if (settled) return
      settled = true
      cleanup()
      resolve(value)
    }

    function handleKeydown(event) {
      if (event.key === 'Escape') finish(false)
    }

    async function handleConfirm() {
      const originalText = confirmButton.textContent
      confirmButton.disabled = true
      confirmButton.textContent = 'Please wait…'
      try {
        const result = onConfirm ? await onConfirm(modal) : true
        if (result !== false) finish(true)
      } catch (error) {
        toast(error?.message || 'The action could not be completed.', 'error')
      } finally {
        if (!settled) {
          confirmButton.disabled = false
          confirmButton.textContent = originalText
        }
      }
    }

    confirmButton.addEventListener('click', handleConfirm)
    cancelButton.addEventListener('click', () => finish(false))
    closeButton.addEventListener('click', () => finish(false))
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) finish(false)
    })
    document.addEventListener('keydown', handleKeydown)

    if (typeof onMount === 'function') onMount(modal)
    const firstFocus = modal.querySelector('[autofocus], input:not([type="radio"]), textarea, select')
    firstFocus?.focus()
  })
}

export function confirmDialog(message, options = {}) {
  return openModal({
    title: options.title || 'Please confirm',
    bodyHtml: `<p class="modal-text">${escapeHtml(message)}</p>${options.bodyHtml || ''}`,
    confirmText: options.confirmText || 'Confirm',
    cancelText: options.cancelText || 'Cancel',
    danger: Boolean(options.danger),
    size: options.size || 'small',
    onConfirm: options.onConfirm,
    onMount: options.onMount
  })
}

export function showInlineMessage(container, message, type = 'error') {
  if (!container) return
  if (!message) {
    container.innerHTML = ''
    container.classList.add('hidden')
    return
  }
  container.className = `inline-message inline-${type}`
  container.innerHTML = escapeHtml(message)
}
