import { appState } from './appState.js'
import { deleteResponse, updateResponse } from './data.js'
import { exportResponsesWorkbook } from './export.js'
import { renderRatingForm } from './ratingForm.js'
import {
  ageGroupOptions,
  allQuestions,
  genderOptions,
  getRatingLabel,
  isoCategories,
  stakeholderOptions,
  utautCategories
} from './questions.js'
import { summarizeResponse, formatMean } from './stats.js'
import { confirmDialog, escapeHtml, formatDate, openModal, toast } from './ui.js'

const filters = {
  search: '',
  stakeholder: '',
  gender: '',
  ageGroup: ''
}

let tableRoot = null
let countLabel = null

function optionsWithAll(options, selected) {
  return `
    <option value="" ${selected === '' ? 'selected' : ''}>All</option>
    ${options
      .map(
        (option) =>
          `<option value="${escapeHtml(option)}" ${selected === option ? 'selected' : ''}>${escapeHtml(option)}</option>`
      )
      .join('')}
  `
}

function filteredResponses() {
  const search = filters.search.trim().toLowerCase()
  return appState.responses.filter((response) => {
    const matchesSearch = !search || String(response.responseId).toLowerCase().includes(search)
    const matchesStakeholder = !filters.stakeholder || response.stakeholderType === filters.stakeholder
    const matchesGender = !filters.gender || response.gender === filters.gender
    const matchesAge = !filters.ageGroup || response.ageGroup === filters.ageGroup
    return matchesSearch && matchesStakeholder && matchesGender && matchesAge
  })
}

function summaryCell(summary, totalItems) {
  const value = formatMean(summary.mean)
  return `
    <div class="summary-cell">
      <strong>${value}</strong>
      <span>${summary.totalValid}/${totalItems} valid</span>
    </div>
  `
}

function renderTable() {
  if (!tableRoot) return
  const rows = filteredResponses()
  if (countLabel) countLabel.textContent = `Showing ${rows.length} of ${appState.responses.length} saved response${appState.responses.length === 1 ? '' : 's'}`

  if (appState.loading) {
    tableRoot.innerHTML = `
      <div class="state-block">
        <div class="spinner" aria-hidden="true"></div>
        <h3>Loading responses…</h3>
        <p>Reading the evaluationResponses collection from Firestore.</p>
      </div>
    `
    return
  }

  if (appState.error) {
    tableRoot.innerHTML = `
      <div class="state-block state-error">
        <h3>Unable to load responses</h3>
        <p>${escapeHtml(appState.error)}</p>
        <button type="button" class="btn btn-outline-blue" data-action="reload">Reload page</button>
      </div>
    `
    return
  }

  if (rows.length === 0) {
    tableRoot.innerHTML = `
      <div class="state-block">
        <div class="empty-icon" aria-hidden="true">RR</div>
        <h3>${appState.responses.length === 0 ? 'No responses encoded yet' : 'No responses match these filters'}</h3>
        <p>${appState.responses.length === 0 ? 'Use the Encode Form module to add the first paper questionnaire.' : 'Change the search or filters to see more records.'}</p>
      </div>
    `
    return
  }

  tableRoot.innerHTML = `
    <div class="table-scroll">
      <table class="data-table">
        <thead>
          <tr>
            <th>Response ID</th>
            <th>Date Encoded</th>
            <th>Stakeholder Type</th>
            <th>Age Group</th>
            <th>Gender</th>
            <th>ISO 25010 Summary</th>
            <th>UTAUT Summary</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map((response) => {
              const summary = summarizeResponse(response)
              return `
                <tr>
                  <td><span class="response-id">${escapeHtml(response.responseId)}</span></td>
                  <td>${escapeHtml(formatDate(response.createdAt))}</td>
                  <td>${escapeHtml(response.stakeholderType || '—')}</td>
                  <td>${escapeHtml(response.ageGroup || '—')}</td>
                  <td>${escapeHtml(response.gender || '—')}</td>
                  <td>${summaryCell(summary.iso, 19)}</td>
                  <td>${summaryCell(summary.utaut, 12)}</td>
                  <td>
                    <div class="row-actions">
                      <button type="button" class="table-link" data-action="view" data-id="${escapeHtml(response.responseId)}">View</button>
                      <button type="button" class="table-link" data-action="edit" data-id="${escapeHtml(response.responseId)}">Edit</button>
                      <button type="button" class="table-link table-link-danger" data-action="delete" data-id="${escapeHtml(response.responseId)}">Delete</button>
                    </div>
                  </td>
                </tr>
              `
            })
            .join('')}
        </tbody>
      </table>
    </div>
  `
}

function findResponse(responseId) {
  return appState.responses.find((response) => response.responseId === responseId)
}

function ratingRows(categories, ratings, groupLabel) {
  return categories
    .map(
      (category) => `
        <div class="detail-group">
          <h4>${groupLabel} · ${escapeHtml(category.name)}</h4>
          <div class="detail-ratings">
            ${category.questions
              .map((question) => {
                const value = ratings?.[question.id] ?? null
                return `
                  <div class="detail-rating-row">
                    <span class="detail-code">${escapeHtml(question.code)}</span>
                    <span class="detail-statement">${escapeHtml(question.text)}</span>
                    <span class="rating-badge ${value === null ? 'rating-blank' : ''}">
                      ${value === null ? 'Unanswered' : `${value} · ${escapeHtml(getRatingLabel(value))}`}
                    </span>
                  </div>
                `
              })
              .join('')}
          </div>
        </div>
      `
    )
    .join('')
}

function viewResponse(response) {
  openModal({
    title: `Response ${response.responseId}`,
    confirmText: 'Done',
    cancelText: 'Close',
    size: 'large',
    bodyHtml: `
      <div class="detail-summary">
        <div><span>Stakeholder Type</span><strong>${escapeHtml(response.stakeholderType || '—')}</strong></div>
        <div><span>Age Group</span><strong>${escapeHtml(response.ageGroup || '—')}</strong></div>
        <div><span>Gender</span><strong>${escapeHtml(response.gender || '—')}</strong></div>
        <div><span>Date Encoded</span><strong>${escapeHtml(formatDate(response.createdAt))}</strong></div>
        <div><span>Last Updated</span><strong>${escapeHtml(formatDate(response.updatedAt))}</strong></div>
      </div>
      <div class="detail-comments">
        <span>Comments and Recommendations</span>
        <p>${escapeHtml(response.commentsRecommendations || 'None recorded.')}</p>
      </div>
      ${ratingRows(isoCategories, response.isoRatings, 'ISO 25010')}
      ${ratingRows(utautCategories, response.utautRatings, 'UTAUT')}
    `
  })
}

function editResponse(response) {
  let editController = null

  openModal({
    title: `Edit ${response.responseId}`,
    confirmText: 'Save changes',
    cancelText: 'Cancel',
    size: 'large',
    bodyHtml: `
      <div class="edit-notice">
        Changes are written directly to this Firestore document. Required respondent information is still validated.
      </div>
      <div id="edit-form-root"></div>
      <label class="check-row check-row-strong">
        <input type="checkbox" data-confirm-edit />
        <span>I confirm that I want to save the changes to this response.</span>
      </label>
    `,
    onMount(modal) {
      editController = renderRatingForm(
        modal.querySelector('#edit-form-root'),
        response,
        { prefix: 'edit-response', showIntro: false }
      )
    },
    async onConfirm(modal) {
      const confirmation = modal.querySelector('[data-confirm-edit]')
      if (!confirmation?.checked) {
        toast('Check the confirmation box before saving changes.', 'error')
        return false
      }

      const errors = editController.validate()
      if (errors.length) {
        toast(errors.join(' '), 'error')
        return false
      }

      const data = editController.getData()
      editController.setBusy(true)
      try {
        await updateResponse(response.responseId, data)
        toast(`Response ${response.responseId} was updated in Firestore.`, 'success')
        return true
      } catch (error) {
        editController.setBusy(false)
        throw error
      }
    }
  })
}

async function deleteFlow(response) {
  const confirmed = await confirmDialog(
    `Permanently delete response ${response.responseId}? This cannot be undone.`,
    {
      title: 'Delete response',
      confirmText: 'Delete permanently',
      danger: true,
      bodyHtml: `
        <label class="field field-compact">
          <span class="field-label">Type the response ID to confirm</span>
          <input type="text" data-delete-id autocomplete="off" placeholder="${escapeHtml(response.responseId)}" />
        </label>
        <p class="modal-text">The Firestore document will be deleted immediately after confirmation.</p>
      `,
      onMount(modal) {
        modal.querySelector('[data-delete-id]')?.focus()
      },
      onConfirm(modal) {
        const typed = modal.querySelector('[data-delete-id]')?.value.trim()
        if (typed !== response.responseId) {
          toast('The response ID does not match. Nothing was deleted.', 'error')
          return false
        }
        return true
      }
    }
  )

  if (!confirmed) return
  try {
    await deleteResponse(response.responseId)
    toast(`Response ${response.responseId} was deleted.`, 'success')
  } catch (error) {
    toast(error?.message || 'Delete failed. The response was not removed.', 'error')
  }
}

function exportRows(rows, label) {
  try {
    const date = new Date().toISOString().slice(0, 10)
    const filename = `roadrescue-${label}-${date}.xlsx`
    exportResponsesWorkbook(rows, filename)
    toast(`Exported ${rows.length} response${rows.length === 1 ? '' : 's'} to ${filename}.`, 'success')
  } catch (error) {
    toast(error?.message || 'Excel export failed.', 'error')
  }
}

export function renderResponses(container) {
  container.innerHTML = `
    <div class="page-header">
      <div>
        <p class="page-eyebrow">Records</p>
        <h2>Responses Management</h2>
        <p class="page-description">Search, review, edit, delete, and export encoded paper questionnaires.</p>
      </div>
      <div class="page-actions">
        <button type="button" id="export-filtered" class="btn btn-ghost">Export visible rows</button>
        <button type="button" id="export-all" class="btn btn-primary">Export all</button>
      </div>
    </div>

    <div class="card filter-card">
      <div class="filter-grid">
        <label class="field">
          <span class="field-label">Search response ID</span>
          <input type="search" id="filter-search" value="${escapeHtml(filters.search)}" placeholder="e.g. RR-2026" />
        </label>
        <label class="field">
          <span class="field-label">Stakeholder</span>
          <select id="filter-stakeholder">${optionsWithAll(stakeholderOptions, filters.stakeholder)}</select>
        </label>
        <label class="field">
          <span class="field-label">Gender</span>
          <select id="filter-gender">${optionsWithAll(genderOptions, filters.gender)}</select>
        </label>
        <label class="field">
          <span class="field-label">Age group</span>
          <select id="filter-age">${optionsWithAll(ageGroupOptions, filters.ageGroup)}</select>
        </label>
      </div>
      <div class="filter-footer">
        <span class="muted" id="response-count"></span>
        <button type="button" id="clear-filters" class="btn btn-text">Clear filters</button>
      </div>
    </div>

    <div class="card table-card" id="responses-table-root"></div>
  `

  tableRoot = container.querySelector('#responses-table-root')
  countLabel = container.querySelector('#response-count')

  container.querySelector('#filter-search').addEventListener('input', (event) => {
    filters.search = event.target.value
    renderTable()
  })
  container.querySelector('#filter-stakeholder').addEventListener('change', (event) => {
    filters.stakeholder = event.target.value
    renderTable()
  })
  container.querySelector('#filter-gender').addEventListener('change', (event) => {
    filters.gender = event.target.value
    renderTable()
  })
  container.querySelector('#filter-age').addEventListener('change', (event) => {
    filters.ageGroup = event.target.value
    renderTable()
  })
  container.querySelector('#clear-filters').addEventListener('click', () => {
    filters.search = ''
    filters.stakeholder = ''
    filters.gender = ''
    filters.ageGroup = ''
    container.querySelector('#filter-search').value = ''
    container.querySelector('#filter-stakeholder').value = ''
    container.querySelector('#filter-gender').value = ''
    container.querySelector('#filter-age').value = ''
    renderTable()
  })
  container.querySelector('#export-filtered').addEventListener('click', () => exportRows(filteredResponses(), 'filtered'))
  container.querySelector('#export-all').addEventListener('click', () => exportRows(appState.responses, 'all'))

  tableRoot.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-action]')
    if (!button) return

    if (button.dataset.action === 'reload') {
      window.location.reload()
      return
    }

    const response = findResponse(button.dataset.id)
    if (!response) {
      toast('This response is no longer available. Refresh the page.', 'error')
      return
    }

    if (button.dataset.action === 'view') viewResponse(response)
    if (button.dataset.action === 'edit') editResponse(response)
    if (button.dataset.action === 'delete') await deleteFlow(response)
  })

  renderTable()
}

export function refreshResponsesTable() {
  renderTable()
}
