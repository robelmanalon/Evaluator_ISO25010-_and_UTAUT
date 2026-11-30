import { Chart } from 'chart.js/auto'
import { exportResponsesWorkbook } from './export.js'
import { computeAnalytics, formatMean, formatPercent } from './stats.js'
import { escapeHtml, toast } from './ui.js'

const SETTINGS_KEY = 'roadrescue.interpretation.settings.v1'

const suggestedRanges = [
  { label: 'Strongly Agree', min: '3.26', max: '4.00' },
  { label: 'Agree', min: '2.51', max: '3.25' },
  { label: 'Disagree', min: '1.76', max: '2.50' },
  { label: 'Strongly Disagree', min: '1.00', max: '1.75' }
]

let charts = {}
let activeCategory = 'all'

function destroyCharts() {
  Object.values(charts).forEach((chart) => chart.destroy())
  charts = {}
}

function defaultSettings() {
  return { ranges: suggestedRanges.map((range) => ({ ...range })) }
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return defaultSettings()
    const parsed = JSON.parse(raw)
    const ranges = suggestedRanges.map((suggestion, index) => {
      const saved = parsed.ranges?.[index]
      return {
        label: suggestion.label,
        min: saved?.min || suggestion.min,
        max: saved?.max || suggestion.max
      }
    })
    return { ranges }
  } catch {
    return defaultSettings()
  }
}

function interpretationFor(mean, settings) {
  if (mean === null || !Number.isFinite(mean)) return null
  const roundedMean = Number(mean.toFixed(2))
  const match = settings.ranges.find(
    (range) => roundedMean >= Number(range.min) && roundedMean <= Number(range.max)
  )
  return match ? match.label : 'Outside configured ranges'
}

function frequencyCells(item) {
  return [4, 3, 2, 1]
    .map((rating) => `<td class="number-cell">${item.frequencies[rating]}</td>`)
    .join('')
}

function percentCells(item) {
  return [4, 3, 2, 1]
    .map((rating) => `<td class="number-cell">${formatPercent(item.percentages[rating])}</td>`)
    .join('')
}

function questionTable(rows, settings, title) {
  return `
    <section class="card table-card">
      <div class="card-heading">
        <div>
          <h3>${title}</h3>
          <p>Frequency, percentage distribution, valid responses, and weighted mean per statement.</p>
        </div>
      </div>
      <div class="table-scroll">
        <table class="data-table data-table-dense">
          <thead>
            <tr>
              <th>Code</th>
              <th>Statement</th>
              <th>f(4)</th>
              <th>f(3)</th>
              <th>f(2)</th>
              <th>f(1)</th>
              <th>Valid N</th>
              <th>Weighted Mean</th>
              <th>4%</th>
              <th>3%</th>
              <th>2%</th>
              <th>1%</th>
              <th>Interpretation</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map((item) => {
                const interpretation = interpretationFor(item.mean, settings)
                return `
                  <tr>
                    <td><span class="analysis-code">${escapeHtml(item.code)}</span></td>
                    <td class="statement-cell">${escapeHtml(item.text)}</td>
                    ${frequencyCells(item)}
                    <td class="number-cell"><strong>${item.totalValid}</strong></td>
                    <td class="number-cell"><strong>${formatMean(item.mean)}</strong></td>
                    ${percentCells(item)}
                    <td>${interpretation ? escapeHtml(interpretation) : '<span class="muted">N/A</span>'}</td>
                  </tr>
                `
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </section>
  `
}

function meanRankTable(category, rows, settings) {
  return `
    <section class="card table-card mean-rank-card">
      <div class="table-scroll">
        <table class="data-table data-table-dense mean-rank-table">
          <thead>
            <tr>
              <th>${escapeHtml(category.name)}</th>
              <th>Mean</th>
              <th>Rank</th>
              <th>Verbal Interpretation</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map((item) => {
                const mean = item.mean === null ? null : Number(item.mean.toFixed(2))
                const rank = mean === null
                  ? null
                  : 1 + rows.filter(
                    (other) => other.mean !== null && Number(other.mean.toFixed(2)) > mean
                  ).length
                const interpretation = interpretationFor(item.mean, settings)
                return `
                  <tr>
                    <td class="statement-cell">${escapeHtml(item.text)}</td>
                    <td class="number-cell">${formatMean(item.mean)}</td>
                    <td class="number-cell">${rank ?? 'N/A'}</td>
                    <td>${interpretation ? escapeHtml(interpretation) : '<span class="muted">N/A</span>'}</td>
                  </tr>
                `
              })
              .join('')}
            <tr class="overall-row">
              <td><strong>Overall Mean</strong></td>
              <td class="number-cell"><strong>${formatMean(category.mean)}</strong></td>
              <td class="number-cell">—</td>
              <td>${category.mean === null
                ? '<span class="muted">N/A</span>'
                : escapeHtml(interpretationFor(category.mean, settings))}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  `
}

function meanRankSection(categories, questionStats, settings, title) {
  return `
    <section class="mean-rank-section">
      <div class="card-heading">
        <div>
          <h3>${title}</h3>
          <p>Statements are ranked within each category by mean, highest first. Equal means share the same rank.</p>
        </div>
      </div>
      ${categories
        .map((category) =>
          meanRankTable(
            category,
            questionStats.filter((question) => question.category === category.name),
            settings
          )
        )
        .join('')}
    </section>
  `
}

function categoryRows(categories, settings, instrument) {
  return categories
    .map((category) => {
      const interpretation = interpretationFor(category.mean, settings)
      return `
        <tr>
          <td>${instrument}</td>
          <td>${escapeHtml(category.name)}</td>
          <td class="number-cell">${category.questionCount}</td>
          <td class="number-cell">${category.frequencies[4]}</td>
          <td class="number-cell">${category.frequencies[3]}</td>
          <td class="number-cell">${category.frequencies[2]}</td>
          <td class="number-cell">${category.frequencies[1]}</td>
          <td class="number-cell"><strong>${category.totalValid}</strong></td>
          <td class="number-cell"><strong>${formatMean(category.mean)}</strong></td>
          <td>${interpretation ? escapeHtml(interpretation) : '<span class="muted">N/A</span>'}</td>
        </tr>
      `
    })
    .join('')
}

function overallRow(label, summary, settings) {
  const interpretation = interpretationFor(summary.mean, settings)
  return `
    <tr class="overall-row">
      <td>Overall</td>
      <td><strong>${escapeHtml(label)}</strong></td>
      <td class="number-cell">${summary.questionCount}</td>
      <td class="number-cell">${summary.frequencies[4]}</td>
      <td class="number-cell">${summary.frequencies[3]}</td>
      <td class="number-cell">${summary.frequencies[2]}</td>
      <td class="number-cell">${summary.frequencies[1]}</td>
      <td class="number-cell"><strong>${summary.totalValid}</strong></td>
      <td class="number-cell"><strong>${formatMean(summary.mean)}</strong></td>
      <td>${interpretation ? escapeHtml(interpretation) : '<span class="muted">N/A</span>'}</td>
    </tr>
  `
}

function settingsPanel(settings) {
  return `
    <details class="card settings-panel">
      <summary>
        <div>
          <p class="section-eyebrow">Default ranges · editable</p>
          <h3>Interpretation settings</h3>
        </div>
        <span class="settings-state approved">Applied · updates with data</span>
      </summary>
      <div class="settings-body">
        <p>These suggested ranges are applied automatically to the displayed weighted means. They recalculate whenever Firestore response data changes. Edit and save them if your study uses different approved ranges.</p>
        <div class="range-grid">
          ${settings.ranges
            .map(
              (range, index) => `
                <div class="range-row">
                  <span>${escapeHtml(range.label)}</span>
                  <input type="number" step="0.01" min="1" max="4" data-range-min="${index}" value="${escapeHtml(range.min)}" placeholder="${suggestedRanges[index].min}" aria-label="${range.label} minimum" />
                  <span class="range-dash">to</span>
                  <input type="number" step="0.01" min="1" max="4" data-range-max="${index}" value="${escapeHtml(range.max)}" placeholder="${suggestedRanges[index].max}" aria-label="${range.label} maximum" />
                </div>
              `
            )
            .join('')}
        </div>
        <div class="settings-footer">
          <button type="button" id="save-interpretation" class="btn btn-primary">Save interpretation settings</button>
          <button type="button" id="reset-interpretation" class="btn btn-text">Restore suggested ranges</button>
        </div>
      </div>
    </details>
  `
}

function selectedQuestions(analytics) {
  if (activeCategory === 'all') return analytics.questionStats.all
  const [group, categoryId] = activeCategory.split(':')
  const categories = group === 'iso' ? analytics.categories.iso : analytics.categories.utaut
  const category = categories.find((item) => item.id === categoryId)
  if (!category) return analytics.questionStats.all
  return analytics.questionStats.all.filter(
    (question) => question.group === group && question.category === category.name
  )
}

function categoryOptions(analytics) {
  const iso = analytics.categories.iso.map(
    (category) => `<option value="iso:${category.id}" ${activeCategory === `iso:${category.id}` ? 'selected' : ''}>ISO · ${escapeHtml(category.name)}</option>`
  )
  const utaut = analytics.categories.utaut.map(
    (category) => `<option value="utaut:${category.id}" ${activeCategory === `utaut:${category.id}` ? 'selected' : ''}>UTAUT · ${escapeHtml(category.name)}</option>`
  )
  return `<option value="all" ${activeCategory === 'all' ? 'selected' : ''}>All 31 statements</option>${iso.join('')}${utaut.join('')}`
}

function drawCharts(analytics) {
  destroyCharts()

  const questions = selectedQuestions(analytics)
  const distributionCanvas = document.getElementById('distribution-chart')
  if (distributionCanvas) {
    charts.distribution = new Chart(distributionCanvas, {
      type: 'bar',
      data: {
        labels: questions.map((question) => question.code),
        datasets: [4, 3, 2, 1].map((rating) => ({
          label: `Rating ${rating}`,
          data: questions.map((question) => question.frequencies[rating]),
          backgroundColor: { 4: '#1d4ed8', 3: '#60a5fa', 2: '#fbbf24', 1: '#f87171' }[rating],
          borderRadius: 4
        }))
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { stacked: true, beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#e8eef6' } },
          y: { stacked: true, grid: { display: false } }
        },
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, padding: 12 } } }
      }
    })
  }

  const meanCanvas = document.getElementById('category-means-chart')
  if (meanCanvas) {
    const labels = [
      ...analytics.categories.iso.map((category) => `ISO · ${category.name}`),
      ...analytics.categories.utaut.map((category) => `UTAUT · ${category.name}`)
    ]
    const means = [
      ...analytics.categories.iso.map((category) => category.mean),
      ...analytics.categories.utaut.map((category) => category.mean)
    ]

    charts.means = new Chart(meanCanvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Weighted mean',
            data: means.map((value) => (value === null ? null : Number(value.toFixed(2)))),
            backgroundColor: labels.map((_, index) => (index < 5 ? '#2563eb' : '#14b8a6')),
            borderRadius: 8,
            maxBarThickness: 40
          }
        ]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { min: 0, max: 4, grid: { color: '#e8eef6' } },
          y: { grid: { display: false }, ticks: { font: { size: 10 } } }
        },
        plugins: { legend: { display: false } }
      }
    })
  }
}

export function renderAnalytics(container, responses, state = {}) {
  destroyCharts()

  if (state.loading) {
    container.innerHTML = `
      <div class="state-block">
        <div class="spinner" aria-hidden="true"></div>
        <h3>Calculating Chapter 4 statistics…</h3>
        <p>Waiting for Firestore response data.</p>
      </div>
    `
    return
  }

  if (state.error) {
    container.innerHTML = `
      <div class="state-block state-error">
        <h3>Analytics data unavailable</h3>
        <p>${escapeHtml(state.error)}</p>
        <button type="button" class="btn btn-outline-blue" onclick="window.location.reload()">Reload page</button>
      </div>
    `
    return
  }

  const analytics = computeAnalytics(responses)
  const settings = loadSettings()

  container.innerHTML = `
    <div class="page-header">
      <div>
        <p class="page-eyebrow">Chapter 4</p>
        <h2>Analytics</h2>
        <p class="page-description">All frequencies and means are computed from actual Firestore responses.</p>
      </div>
      <button type="button" id="export-analytics" class="btn btn-primary">Export Chapter 4 Excel</button>
    </div>

    <div class="card formula-card">
      <div>
        <p class="section-eyebrow">Formula used</p>
        <h3>Weighted Mean</h3>
        <p class="formula">(4 × f4 + 3 × f3 + 2 × f2 + 1 × f1) ÷ total valid ratings</p>
      </div>
      <div class="formula-meta">
        <div><span>Respondents included</span><strong>${analytics.respondentCount}</strong></div>
        <div><span>ISO valid ratings</span><strong>${analytics.overall.iso.totalValid}</strong></div>
        <div><span>UTAUT valid ratings</span><strong>${analytics.overall.utaut.totalValid}</strong></div>
      </div>
      <p class="formula-note">Blank or null ratings are excluded from the denominator. They are never counted as zero or rating 1. Statements with no valid ratings display N/A.</p>
    </div>

    <section class="metric-grid analytics-metrics">
      <article class="card metric-card metric-blue">
        <p class="metric-label">ISO 25010 Overall Mean</p>
        <p class="metric-value">${formatMean(analytics.overall.iso.mean)}</p>
        <p class="metric-note">${analytics.overall.iso.totalValid} valid ratings</p>
      </article>
      <article class="card metric-card metric-teal">
        <p class="metric-label">UTAUT Overall Mean</p>
        <p class="metric-value">${formatMean(analytics.overall.utaut.mean)}</p>
        <p class="metric-note">${analytics.overall.utaut.totalValid} valid ratings</p>
      </article>
      <article class="card metric-card metric-violet">
        <p class="metric-label">Overall Evaluation Mean</p>
        <p class="metric-value">${formatMean(analytics.overall.evaluation.mean)}</p>
        <p class="metric-note">${analytics.overall.evaluation.totalValid} valid ratings across 31 items</p>
      </article>
    </section>

    ${settingsPanel(settings)}

    ${meanRankSection(analytics.categories.iso, analytics.questionStats.iso, settings, 'ISO 25010 Mean, Rank and Verbal Interpretation')}
    ${meanRankSection(analytics.categories.utaut, analytics.questionStats.utaut, settings, 'UTAUT Mean, Rank and Verbal Interpretation')}

    <section class="card chart-card">
      <div class="card-heading">
        <div>
          <h3>Rating Distribution</h3>
          <p>Frequency of ratings 4, 3, 2, and 1 for each statement.</p>
        </div>
        <label class="field field-compact">
          <span class="field-label">Show</span>
          <select id="distribution-category">${categoryOptions(analytics)}</select>
        </label>
      </div>
      <div class="chart-box chart-tall"><canvas id="distribution-chart"></canvas></div>
    </section>

    <section class="card chart-card">
      <div class="card-heading">
        <div>
          <h3>Category Weighted Means</h3>
          <p>ISO 25010 and UTAUT category-level results.</p>
        </div>
      </div>
      <div class="chart-box chart-tall"><canvas id="category-means-chart"></canvas></div>
    </section>

    <section class="card table-card">
      <div class="card-heading">
        <div>
          <h3>Category Summary</h3>
          <p>Category-level frequencies, valid responses, and weighted means.</p>
        </div>
      </div>
      <div class="table-scroll">
        <table class="data-table data-table-dense">
          <thead>
            <tr>
              <th>Instrument</th>
              <th>Category</th>
              <th>Items</th>
              <th>f(4)</th>
              <th>f(3)</th>
              <th>f(2)</th>
              <th>f(1)</th>
              <th>Valid N</th>
              <th>Weighted Mean</th>
              <th>Interpretation</th>
            </tr>
          </thead>
          <tbody>
            ${categoryRows(analytics.categories.iso, settings, 'ISO 25010')}
            ${categoryRows(analytics.categories.utaut, settings, 'UTAUT')}
            ${overallRow('ISO 25010 overall', analytics.overall.iso, settings)}
            ${overallRow('UTAUT overall', analytics.overall.utaut, settings)}
            ${overallRow('Overall evaluation', analytics.overall.evaluation, settings)}
          </tbody>
        </table>
      </div>
    </section>

    ${questionTable(analytics.questionStats.iso, settings, 'ISO 25010 Statement Statistics')}
    ${questionTable(analytics.questionStats.utaut, settings, 'UTAUT Statement Statistics')}
  `

  drawCharts(analytics)

  container.querySelector('#distribution-category').addEventListener('change', (event) => {
    activeCategory = event.target.value
    drawCharts(analytics)
  })

  container.querySelector('#export-analytics').addEventListener('click', () => {
    if (!responses.length) {
      toast('There are no responses to export.', 'error')
      return
    }
    try {
      const filename = `roadrescue-chapter4-${new Date().toISOString().slice(0, 10)}.xlsx`
      exportResponsesWorkbook(responses, filename)
      toast(`Chapter 4 workbook exported as ${filename}.`, 'success')
    } catch (error) {
      toast(error?.message || 'Chapter 4 export failed.', 'error')
    }
  })

  container.querySelector('#save-interpretation').addEventListener('click', () => {
    const ranges = settings.ranges.map((range, index) => ({
      label: range.label,
      min: container.querySelector(`[data-range-min="${index}"]`).value.trim(),
      max: container.querySelector(`[data-range-max="${index}"]`).value.trim()
    }))
    const invalid = ranges.some(
      (range) =>
        !range.min ||
        !range.max ||
        !Number.isFinite(Number(range.min)) ||
        !Number.isFinite(Number(range.max)) ||
        Number(range.min) < 1 ||
        Number(range.max) > 4 ||
        Number(range.min) > Number(range.max)
    )
    if (invalid) {
      toast('Enter a valid minimum and maximum for every interpretation range.', 'error')
      return
    }

    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ranges }))
      toast('Interpretation ranges saved and applied to the current analytics.', 'success')
      renderAnalytics(container, responses, state)
    } catch (error) {
      toast('Could not save interpretation settings in this browser.', 'error')
    }
  })

  container.querySelector('#reset-interpretation').addEventListener('click', () => {
    try {
      localStorage.removeItem(SETTINGS_KEY)
      activeCategory = 'all'
      toast('Suggested interpretation ranges restored and applied.', 'info')
      renderAnalytics(container, responses, state)
    } catch {
      toast('Could not restore the suggested interpretation ranges in this browser.', 'error')
    }
  })
}
