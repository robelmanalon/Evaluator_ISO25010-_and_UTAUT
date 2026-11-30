import { appState } from './appState.js'
import { exportResponsesWorkbook } from './export.js'
import {
  ageGroupOptions,
  genderOptions,
  stakeholderOptions
} from './questions.js'
import { escapeHtml, toast } from './ui.js'

const filters = { search: '', stakeholder: '', gender: '', ageGroup: '' }

function allOptions(options) {
  return `<option value="">All</option>${options.map((option) => `<option value="${escapeHtml(option)}">${escapeHtml(option)}</option>`).join('')}`
}

function filtered() {
  const search = filters.search.trim().toLowerCase()
  return appState.responses.filter((response) => {
    return (
      (!search || response.responseId.toLowerCase().includes(search)) &&
      (!filters.stakeholder || response.stakeholderType === filters.stakeholder) &&
      (!filters.gender || response.gender === filters.gender) &&
      (!filters.ageGroup || response.ageGroup === filters.ageGroup)
    )
  })
}

function runExport(rows, label) {
  try {
    const filename = `roadrescue-${label}-${new Date().toISOString().slice(0, 10)}.xlsx`
    exportResponsesWorkbook(rows, filename)
    toast(`Exported ${rows.length} response${rows.length === 1 ? '' : 's'} to ${filename}.`, 'success')
  } catch (error) {
    toast(error?.message || 'Excel export failed.', 'error')
  }
}

export function renderExportPage(container) {
  container.innerHTML = `
    <div class="page-header">
      <div>
        <p class="page-eyebrow">Excel</p>
        <h2>Export Data</h2>
        <p class="page-description">Download respondent records and the Chapter 4 summary in one workbook.</p>
      </div>
    </div>

    <div class="export-grid">
      <section class="card export-card export-primary">
        <p class="section-eyebrow">Workbook contents</p>
        <h3>What gets exported</h3>
        <ul class="check-list">
          <li><b>Responses</b> — respondent information, timestamps, response IDs, comments, and all 31 rating columns.</li>
          <li><b>ISO 25010 Summary</b> — frequencies, percentages, valid N, and weighted mean per statement.</li>
          <li><b>UTAUT Summary</b> — the same statistics for the 12 UTAUT statements.</li>
          <li><b>Category Summary</b> — category-level results and overall rows.</li>
          <li><b>Overall Summary</b> — ISO, UTAUT, and overall evaluation means with the formula used.</li>
        </ul>
        <p class="muted">Blank ratings are exported as blank cells and excluded from statistics.</p>
      </section>

      <section class="card export-card">
        <div class="state-number">${appState.responses.length}</div>
        <p class="metric-label">Saved responses available</p>
        <p class="muted">Exports read the same Firestore snapshot used by the dashboard and analytics.</p>
        <button type="button" id="export-all-page" class="btn btn-primary btn-block">Export all responses</button>
        <button type="button" id="export-summary-page" class="btn btn-outline-blue btn-block">Export Chapter 4 workbook</button>
      </section>
    </div>

    <section class="card filter-card">
      <div class="card-heading">
        <div>
          <h3>Export filtered responses</h3>
          <p>Apply filters, then export only the visible matching records.</p>
        </div>
      </div>
      <div class="filter-grid">
        <label class="field">
          <span class="field-label">Search response ID</span>
          <input type="search" id="export-search" value="${escapeHtml(filters.search)}" placeholder="e.g. RR-2026" />
        </label>
        <label class="field">
          <span class="field-label">Stakeholder</span>
          <select id="export-stakeholder">${allOptions(stakeholderOptions)}</select>
        </label>
        <label class="field">
          <span class="field-label">Gender</span>
          <select id="export-gender">${allOptions(genderOptions)}</select>
        </label>
        <label class="field">
          <span class="field-label">Age group</span>
          <select id="export-age">${allOptions(ageGroupOptions)}</select>
        </label>
      </div>
      <div class="filter-footer">
        <span class="muted" id="export-count"></span>
        <button type="button" id="export-filtered-page" class="btn btn-primary">Export filtered rows</button>
      </div>
    </section>
  `

  const search = container.querySelector('#export-search')
  const stakeholder = container.querySelector('#export-stakeholder')
  const gender = container.querySelector('#export-gender')
  const age = container.querySelector('#export-age')
  const count = container.querySelector('#export-count')

  stakeholder.value = filters.stakeholder
  gender.value = filters.gender
  age.value = filters.ageGroup

  function updateCount() {
    count.textContent = `${filtered().length} response${filtered().length === 1 ? '' : 's'} match these filters`
  }

  search.addEventListener('input', () => {
    filters.search = search.value
    updateCount()
  })
  stakeholder.addEventListener('change', () => {
    filters.stakeholder = stakeholder.value
    updateCount()
  })
  gender.addEventListener('change', () => {
    filters.gender = gender.value
    updateCount()
  })
  age.addEventListener('change', () => {
    filters.ageGroup = age.value
    updateCount()
  })

  container.querySelector('#export-all-page').addEventListener('click', () => runExport(appState.responses, 'all'))
  container.querySelector('#export-summary-page').addEventListener('click', () => runExport(appState.responses, 'chapter4'))
  container.querySelector('#export-filtered-page').addEventListener('click', () => runExport(filtered(), 'filtered'))

  updateCount()
}
