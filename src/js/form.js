import { createResponse } from './data.js'
import { renderRatingForm } from './ratingForm.js'
import { allQuestions } from './questions.js'
import { confirmDialog, escapeHtml, openModal, showInlineMessage, toast } from './ui.js'

let controller = null
let isSaving = false

function saveReviewHtml(data, unanswered) {
  const unansweredList = unanswered.length
    ? `
      <div class="review-warning">
        <strong>${unanswered.length} unanswered statement${unanswered.length === 1 ? '' : 's'}</strong>
        <p>These ratings will be saved as <code>null</code>. They will not be counted in statistics and will not be treated as rating 1.</p>
        <ul class="review-list">
          ${unanswered
            .map(
              (question) =>
                `<li><b>${escapeHtml(question.code)}</b> ${escapeHtml(question.text)}</li>`
            )
            .join('')}
        </ul>
        <label class="check-row">
          <input type="checkbox" data-confirm-unanswered />
          <span>I confirm that these blank answers should remain unanswered.</span>
        </label>
      </div>
    `
    : `
      <div class="review-ok">All ${allQuestions.length} rating statements have a selected answer.</div>
    `

  return `
    <div class="review-summary">
      <div><span>Stakeholder Type</span><strong>${escapeHtml(data.stakeholderType)}</strong></div>
      <div><span>Gender</span><strong>${escapeHtml(data.gender)}</strong></div>
      <div><span>Age Group</span><strong>${escapeHtml(data.ageGroup || 'Not specified')}</strong></div>
      <div><span>Rating statements</span><strong>${allQuestions.length - unanswered.length}/${allQuestions.length} answered</strong></div>
    </div>
    ${unansweredList}
    <p class="modal-text">This saves one new Firestore document in <code>evaluationResponses</code>.</p>
  `
}

export function renderEncoder(container) {
  isSaving = false

  container.innerHTML = `
    <div class="page-header">
      <div>
        <p class="page-eyebrow">Manual encoding</p>
        <h2>Evaluation Encoder</h2>
        <p class="page-description">Enter one printed questionnaire at a time. Blank ratings stay blank.</p>
      </div>
      <div class="page-actions">
        <button type="button" id="clear-form" class="btn btn-ghost">Clear form</button>
        <button type="button" id="save-response" class="btn btn-primary">Save response</button>
      </div>
    </div>

    <div id="form-message" class="hidden"></div>

    <div class="encoder-layout">
      <div class="card form-card">
        <div id="new-response-form-root"></div>
      </div>
      <aside class="encoder-aside">
        <div class="card aside-card">
          <p class="section-eyebrow">Before saving</p>
          <h3>Encoding checklist</h3>
          <ul class="check-list">
            <li>Stakeholder Type and Gender are required.</li>
            <li>Age Group may be left blank.</li>
            <li>Only select ratings actually written on the paper form.</li>
            <li>Unanswered ratings are stored as null and excluded from means.</li>
            <li>A confirmation dialog appears before every save.</li>
          </ul>
        </div>
        <div class="card aside-card aside-accent">
          <p class="section-eyebrow">Data handling</p>
          <h3>One questionnaire = one document</h3>
          <p>The response ID and timestamp are generated automatically. The success message appears only after Firestore confirms the save.</p>
        </div>
      </aside>
    </div>
  `

  const formRoot = container.querySelector('#new-response-form-root')
  const message = container.querySelector('#form-message')
  const saveButton = container.querySelector('#save-response')
  const clearButton = container.querySelector('#clear-form')

  controller = renderRatingForm(formRoot, {}, { prefix: 'new-response' })

  saveButton.addEventListener('click', async () => {
    if (isSaving) return

    const errors = controller.validate()
    if (errors.length) {
      showInlineMessage(message, errors.join(' '), 'error')
      controller.focusFirstError()
      toast('Complete the required respondent information.', 'error')
      return
    }

    const unanswered = controller.getUnanswered()
    const data = controller.getData()
    controller.markUnanswered(unanswered)

    const confirmed = await openModal({
      title: 'Confirm response submission',
      confirmText: 'Confirm and save',
      cancelText: 'Return to form',
      size: 'large',
      bodyHtml: saveReviewHtml(data, unanswered),
      onMount(modal) {
        modal.querySelector('[data-confirm-unanswered]')?.focus()
      },
      onConfirm(modal) {
        const confirmCheckbox = modal.querySelector('[data-confirm-unanswered]')
        if (unanswered.length && !confirmCheckbox?.checked) {
          toast('Confirm the blank ratings before saving.', 'error')
          return false
        }
        return true
      }
    })

    controller.clearUnansweredMarks()
    if (!confirmed) return

    isSaving = true
    saveButton.disabled = true
    saveButton.textContent = 'Saving…'
    clearButton.disabled = true
    controller.setBusy(true)
    showInlineMessage(message, '', 'info')

    try {
      const responseId = await createResponse(data)
      showInlineMessage(
        message,
        `Response ${responseId} was saved to Firestore. The form has been reset for the next questionnaire.`,
        'success'
      )
      toast(`Response ${responseId} saved successfully.`, 'success')
      controller = renderRatingForm(formRoot, {}, { prefix: 'new-response' })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      showInlineMessage(
        message,
        error?.message || 'The response was not saved. Your entries are still here; please try again.',
        'error'
      )
      toast('Save failed. The form was not cleared.', 'error')
    } finally {
      isSaving = false
      saveButton.disabled = false
      saveButton.textContent = 'Save response'
      clearButton.disabled = false
      controller.setBusy(false)
    }
  })

  clearButton.addEventListener('click', async () => {
    if (isSaving) return
    const confirmed = await confirmDialog('Clear all current entries? This cannot be undone.', {
      title: 'Clear current form',
      confirmText: 'Clear form',
      danger: true
    })
    if (!confirmed) return
    controller = renderRatingForm(formRoot, {}, { prefix: 'new-response' })
    showInlineMessage(message, '', 'info')
    toast('The form has been cleared.', 'info')
  })
}
