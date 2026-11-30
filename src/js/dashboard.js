import { Chart } from 'chart.js/auto'
import { ageGroupOptions, genderOptions, stakeholderOptions } from './questions.js'
import { computeAnalytics, formatMean, summarizeResponse } from './stats.js'
import { escapeHtml, formatDate } from './ui.js'

Chart.defaults.font.family = "Inter, 'Segoe UI', system-ui, -apple-system, sans-serif"
Chart.defaults.color = '#5b6b7f'

const palette = {
  navy: '#0b1f3a',
  blue: '#2563eb',
  sky: '#38bdf8',
  teal: '#14b8a6',
  amber: '#f59e0b',
  violet: '#8b5cf6',
  rose: '#f43f5e',
  slate: '#94a3b8'
}

let charts = {}

function destroyCharts() {
  Object.values(charts).forEach((chart) => chart.destroy())
  charts = {}
}

function countBy(responses, key, options) {
  const counts = new Map(options.map((option) => [option, 0]))
  responses.forEach((response) => {
    const value = response[key]
    if (counts.has(value)) counts.set(value, counts.get(value) + 1)
  })
  return options.map((option) => counts.get(option))
}

function metricCard(label, value, note, accent) {
  return `
    <article class="card metric-card metric-${accent}">
      <p class="metric-label">${escapeHtml(label)}</p>
      <p class="metric-value">${escapeHtml(value)}</p>
      <p class="metric-note">${escapeHtml(note)}</p>
    </article>
  `
}

function chartCard(title, subtitle, canvasId) {
  return `
    <article class="card chart-card">
      <div class="card-heading">
        <div>
          <h3>${escapeHtml(title)}</h3>
          <p>${escapeHtml(subtitle)}</p>
        </div>
      </div>
      <div class="chart-box"><canvas id="${canvasId}"></canvas></div>
    </article>
  `
}

function makeChart(id, config) {
  const canvas = document.getElementById(id)
  if (!canvas) return
  charts[id] = new Chart(canvas, config)
}

function drawCharts(responses, analytics) {
  destroyCharts()

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '66%',
    plugins: {
      legend: { position: 'bottom', labels: { boxWidth: 12, padding: 14 } }
    }
  }

  makeChart('stakeholder-chart', {
    type: 'doughnut',
    data: {
      labels: stakeholderOptions,
      datasets: [
        {
          data: countBy(responses, 'stakeholderType', stakeholderOptions),
          backgroundColor: [palette.navy, palette.blue, palette.teal, palette.amber],
          borderWidth: 0
        }
      ]
    },
    options: doughnutOptions
  })

  makeChart('gender-chart', {
    type: 'doughnut',
    data: {
      labels: genderOptions,
      datasets: [
        {
          data: countBy(responses, 'gender', genderOptions),
          backgroundColor: [palette.violet, palette.sky, palette.slate],
          borderWidth: 0
        }
      ]
    },
    options: doughnutOptions
  })

  makeChart('age-chart', {
    type: 'bar',
    data: {
      labels: ageGroupOptions,
      datasets: [
        {
          label: 'Respondents',
          data: countBy(responses, 'ageGroup', ageGroupOptions),
          backgroundColor: palette.blue,
          borderRadius: 8,
          maxBarThickness: 42
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#e8eef6' } },
        x: { grid: { display: false } }
      }
    }
  })

  const categoryLabels = [
    ...analytics.categories.iso.map((category) => `ISO · ${category.name}`),
    ...analytics.categories.utaut.map((category) => `UTAUT · ${category.name}`)
  ]
  const categoryMeans = [
    ...analytics.categories.iso.map((category) => category.mean),
    ...analytics.categories.utaut.map((category) => category.mean)
  ]

  makeChart('category-mean-chart', {
    type: 'bar',
    data: {
      labels: categoryLabels,
      datasets: [
        {
          label: 'Weighted mean',
          data: categoryMeans.map((value) => (value === null ? null : Number(value.toFixed(2)))),
          backgroundColor: categoryLabels.map((_, index) => (index < 5 ? palette.blue : palette.teal)),
          borderRadius: 8,
          maxBarThickness: 36
        }
      ]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { min: 0, max: 4, grid: { color: '#e8eef6' } },
        y: { grid: { display: false }, ticks: { font: { size: 10 } } }
      }
    }
  })
}

function recentRows(responses) {
  return responses.slice(0, 5)
}

export function renderDashboard(container, responses, state = {}) {
  destroyCharts()

  if (state.loading) {
    container.innerHTML = `
      <div class="state-block">
        <div class="spinner" aria-hidden="true"></div>
        <h3>Loading dashboard…</h3>
        <p>Calculating figures from Firestore responses.</p>
      </div>
    `
    return
  }

  if (state.error) {
    container.innerHTML = `
      <div class="state-block state-error">
        <h3>Dashboard data unavailable</h3>
        <p>${escapeHtml(state.error)}</p>
        <button type="button" class="btn btn-outline-blue" onclick="window.location.reload()">Reload page</button>
      </div>
    `
    return
  }

  const analytics = computeAnalytics(responses)
  const recent = recentRows(responses)

  container.innerHTML = `
    <div class="page-header">
      <div>
        <p class="page-eyebrow">Overview</p>
        <h2>Dashboard</h2>
        <p class="page-description">Live figures calculated from saved evaluation responses.</p>
      </div>
      <a href="#/encode" class="btn btn-primary">Encode new response</a>
    </div>

    ${
      responses.length === 0
        ? `<div class="empty-banner">No encoded responses yet. Charts and means will populate after the first confirmed Firestore save.</div>`
        : ''
    }

    <section class="metric-grid">
      ${metricCard('Total Encoded Respondents', String(analytics.respondentCount), 'Documents in evaluationResponses', 'navy')}
      ${metricCard('ISO 25010 Overall Mean', formatMean(analytics.overall.iso.mean), `${analytics.overall.iso.totalValid} valid ratings`, 'blue')}
      ${metricCard('UTAUT Overall Mean', formatMean(analytics.overall.utaut.mean), `${analytics.overall.utaut.totalValid} valid ratings`, 'teal')}
      ${metricCard('Overall Evaluation Mean', formatMean(analytics.overall.evaluation.mean), `${analytics.overall.evaluation.totalValid} valid ratings`, 'violet')}
    </section>

    <section class="chart-grid">
      ${chartCard('Stakeholder Distribution', 'Count by stakeholder type', 'stakeholder-chart')}
      ${chartCard('Gender Distribution', 'Count by gender', 'gender-chart')}
      ${chartCard('Age Group Distribution', 'Respondents by age group', 'age-chart')}
      ${chartCard('Category Weighted Means', 'ISO 25010 and UTAUT categories', 'category-mean-chart')}
    </section>

    <section class="card recent-card">
      <div class="card-heading">
        <div>
          <h3>Recent Submissions</h3>
          <p>Most recently encoded questionnaires</p>
        </div>
        <a href="#/responses" class="btn btn-text">View all responses</a>
      </div>
      ${
        recent.length === 0
          ? `<div class="state-block state-compact"><p>No recent submissions.</p></div>`
          : `
            <div class="table-scroll">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Response ID</th>
                    <th>Date Encoded</th>
                    <th>Stakeholder</th>
                    <th>Gender</th>
                    <th>ISO Mean</th>
                    <th>UTAUT Mean</th>
                  </tr>
                </thead>
                <tbody>
                  ${recent
                    .map((response) => {
                      const summary = summarizeResponse(response)
                      return `
                        <tr>
                          <td><span class="response-id">${escapeHtml(response.responseId)}</span></td>
                          <td>${escapeHtml(formatDate(response.createdAt))}</td>
                          <td>${escapeHtml(response.stakeholderType || '—')}</td>
                          <td>${escapeHtml(response.gender || '—')}</td>
                          <td>${formatMean(summary.iso.mean)}</td>
                          <td>${formatMean(summary.utaut.mean)}</td>
                        </tr>
                      `
                    })
                    .join('')}
                </tbody>
              </table>
            </div>
          `
      }
    </section>
  `

  drawCharts(responses, analytics)
}
