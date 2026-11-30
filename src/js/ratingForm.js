import {
  ageGroupOptions,
  allQuestions,
  genderOptions,
  isoCategories,
  ratingOptions,
  stakeholderOptions,
  utautCategories
} from './questions.js'
import { escapeHtml } from './ui.js'

function optionList(options, selected) {
  return options
    .map(
      (option) =>
        `<option value="${escapeHtml(option)}" ${selected === option ? 'selected' : ''}>${escapeHtml(option)}</option>`
    )
    .join('')
}

function renderRatingOption(question, option, prefix, selected) {
  return `
    <label class="rating-option ${selected === option.value ? 'is-selected' : ''}">
      <input
        type="radio"
        name="${prefix}-${question.id}"
        value="${option.value}"
        data-group="${question.group}"
        data-question-id="${question.id}"
        ${selected === option.value ? 'checked' : ''}
      />
      <span class="rating-content">
        <span class="rating-number">${option.value}</span>
        <span class="rating-caption">${escapeHtml(option.label)}</span>
      </span>
    </label>
  `
}

function renderQuestion(question, prefix, state) {
  const selected = state.ratings[question.group]?.[question.id] ?? null
  return `
    <fieldset class="question-card" data-question-id="${question.id}">
      <legend>
        <span class="question-code">${escapeHtml(question.code)}</span>
        <span class="question-text">${escapeHtml(question.text)}</span>
      </legend>
      <div class="rating-options">
        ${ratingOptions
          .map((option) => renderRatingOption(question, option, prefix, selected))
          .join('')}
      </div>
    </fieldset>
  `
}

function renderCategory(category, group, prefix, state, index) {
  return `
    <section class="form-section">
      <div class="section-heading">
        <div>
          <p class="section-eyebrow">${group === 'iso' ? 'Section 1 · ISO 25010' : 'Section 2 · UTAUT Model'}</p>
          <h3>${index}. ${escapeHtml(category.name)}</h3>
        </div>
        <span class="section-count">${category.questions.length} items</span>
      </div>
      <div class="question-list">
        ${category.questions.map((question) => renderQuestion({ ...question, group }, prefix, state)).join('')}
      </div>
    </section>
  `
}

// Shared encoder used by both the new-response page and the edit dialog.
// Unrated statements intentionally stay null; the form never fills a default rating.
export function renderRatingForm(container, initialData = {}, options = {}) {
  const prefix = options.prefix || 'encoder'
  const state = {
    stakeholderType: initialData.stakeholderType || '',
    ageGroup: initialData.ageGroup || '',
    gender: initialData.gender || '',
    commentsRecommendations: initialData.commentsRecommendations || '',
    ratings: {
      iso: { ...(initialData.isoRatings || {}) },
      utaut: { ...(initialData.utautRatings || {}) }
    }
  }

  container.innerHTML = `
    <form class="encoder-form" novalidate>
      ${options.showIntro === false ? '' : `
        <div class="scale-guide">
          <div>
            <p class="section-eyebrow">Rating scale</p>
            <strong>Choose the response written on the paper questionnaire.</strong>
          </div>
          <div class="scale-guide-items">
            ${ratingOptions.map((option) => `<span><b>${option.value}</b> ${escapeHtml(option.label)}</span>`).join('')}
          </div>
        </div>
      `}

      <div class="progress-card" data-progress-card>
        <div class="progress-row">
          <div>
            <h3>Encoding progress</h3>
            <p data-progress-description></p>
          </div>
          <span class="progress-count" data-progress-count></span>
        </div>
        <div class="progress-track"><div class="progress-fill" data-progress-fill></div></div>
        <div class="unanswered-note hidden" data-unanswered-note></div>
      </div>

      <section class="form-section respondent-section">
        <div class="section-heading">
          <div>
            <p class="section-eyebrow">Respondent information</p>
            <h3>Profile from paper questionnaire</h3>
          </div>
        </div>
        <div class="respondent-grid">
          <label class="field">
            <span class="field-label">Stakeholder Type <span class="required">*</span></span>
            <select data-field="stakeholderType">
              <option value="">Select stakeholder type</option>
              ${optionList(stakeholderOptions, state.stakeholderType)}
            </select>
          </label>
          <label class="field">
            <span class="field-label">Age Group <span class="optional">Optional</span></span>
            <select data-field="ageGroup">
              <option value="">Not specified / blank</option>
              ${optionList(ageGroupOptions, state.ageGroup)}
            </select>
          </label>
          <label class="field">
            <span class="field-label">Gender <span class="required">*</span></span>
            <select data-field="gender">
              <option value="">Select gender</option>
              ${optionList(genderOptions, state.gender)}
            </select>
          </label>
        </div>
      </section>

      ${isoCategories
        .map((category, index) => renderCategory(category, 'iso', prefix, state, index + 1))
        .join('')}

      <section class="form-section">
        <div class="section-heading">
          <div>
            <p class="section-eyebrow">Section 2 · UTAUT Model</p>
            <h3>Unified Theory of Acceptance and Use of Technology</h3>
          </div>
          <span class="section-count">12 items</span>
        </div>
      </section>

      ${utautCategories
        .map((category, index) => renderCategory(category, 'utaut', prefix, state, index + 1))
        .join('')}

      <section class="form-section">
        <div class="section-heading">
          <div>
            <p class="section-eyebrow">Additional input</p>
            <h3>Comments and Recommendations</h3>
          </div>
          <span class="optional">Optional</span>
        </div>
        <label class="field">
          <textarea
            data-field="commentsRecommendations"
            rows="4"
            maxlength="5000"
            placeholder="Type any comments or recommendations written on the paper questionnaire."
          >${escapeHtml(state.commentsRecommendations)}</textarea>
        </label>
      </section>
    </form>
  `

  const form = container.querySelector('form')
  const progressCount = form.querySelector('[data-progress-count]')
  const progressDescription = form.querySelector('[data-progress-description]')
  const progressFill = form.querySelector('[data-progress-fill]')
  const unansweredNote = form.querySelector('[data-unanswered-note]')

  function unansweredQuestions() {
    return allQuestions.filter((question) => {
      const value = state.ratings[question.group]?.[question.id]
      return ![1, 2, 3, 4].includes(value)
    })
  }

  function updateProgress() {
    const unanswered = unansweredQuestions()
    const answered = allQuestions.length - unanswered.length
    const percent = Math.round((answered / allQuestions.length) * 100)

    progressCount.textContent = `${answered}/${allQuestions.length}`
    progressDescription.textContent =
      unanswered.length === 0
        ? 'All statements have a rating.'
        : `${unanswered.length} statement${unanswered.length === 1 ? '' : 's'} left unanswered will remain blank.`
    progressFill.style.width = `${percent}%`

    if (unanswered.length === 0) {
      unansweredNote.classList.add('hidden')
      unansweredNote.textContent = ''
    } else {
      unansweredNote.classList.remove('hidden')
      unansweredNote.textContent = `Unanswered: ${unanswered.map((question) => question.code).join(', ')}`
    }
  }

  form.querySelectorAll('[data-field]').forEach((control) => {
    control.addEventListener('input', () => {
      state[control.dataset.field] = control.value
    })
    control.addEventListener('change', () => {
      state[control.dataset.field] = control.value
    })
  })

  form.querySelectorAll('input[type="radio"]').forEach((input) => {
    input.addEventListener('change', () => {
      if (!input.checked) return
      const value = Number(input.value)
      state.ratings[input.dataset.group][input.dataset.questionId] = value
      const card = input.closest('.question-card')
      card.querySelectorAll('.rating-option').forEach((option) => option.classList.remove('is-selected'))
      input.closest('.rating-option')?.classList.add('is-selected')
      card.classList.remove('is-unanswered')
      updateProgress()
    })
  })

  updateProgress()

  return {
    getData() {
      return {
        stakeholderType: state.stakeholderType,
        ageGroup: state.ageGroup || null,
        gender: state.gender,
        isoRatings: { ...state.ratings.iso },
        utautRatings: { ...state.ratings.utaut },
        commentsRecommendations: state.commentsRecommendations
      }
    },
    validate() {
      const errors = []
      if (!state.stakeholderType) errors.push('Select the stakeholder type.')
      if (!state.gender) errors.push('Select the gender.')
      return errors
    },
    getUnanswered() {
      return unansweredQuestions()
    },
    markUnanswered(questions) {
      form.querySelectorAll('.question-card').forEach((card) => card.classList.remove('is-unanswered'))
      questions.forEach((question) => {
        form
          .querySelector(`.question-card[data-question-id="${question.id}"]`)
          ?.classList.add('is-unanswered')
      })
    },
    clearUnansweredMarks() {
      form.querySelectorAll('.question-card').forEach((card) => card.classList.remove('is-unanswered'))
    },
    focusFirstError() {
      const firstControl = form.querySelector('[data-field="stakeholderType"]')
      const genderControl = form.querySelector('[data-field="gender"]')
      if (!state.stakeholderType) firstControl.focus()
      else if (!state.gender) genderControl.focus()
      else form.querySelector('.question-card.is-unanswered')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    },
    setBusy(busy) {
      form.querySelectorAll('input, select, textarea').forEach((control) => {
        control.disabled = busy
      })
    }
  }
}
