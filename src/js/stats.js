import { allQuestions, isoCategories, utautCategories } from './questions.js'

const validRatingValues = [1, 2, 3, 4]

function emptyFrequency() {
  return { 4: 0, 3: 0, 2: 0, 1: 0 }
}

function addRating(frequency, value) {
  if (validRatingValues.includes(value)) frequency[value] += 1
}

function frequencyTotal(frequency) {
  return frequency[4] + frequency[3] + frequency[2] + frequency[1]
}

// The Chapter 4 formula: weighted score divided by valid ratings only.
// Null/unanswered ratings never enter the denominator and are never treated as zero.
export function weightedMeanFromFrequency(frequency) {
  const total = frequencyTotal(frequency)
  if (total === 0) return null
  return ((4 * frequency[4]) + (3 * frequency[3]) + (2 * frequency[2]) + (1 * frequency[1])) / total
}

function percentageDistribution(frequency) {
  const total = frequencyTotal(frequency)
  if (total === 0) return { 4: null, 3: null, 2: null, 1: null }
  return {
    4: Number(((frequency[4] / total) * 100).toFixed(1)),
    3: Number(((frequency[3] / total) * 100).toFixed(1)),
    2: Number(((frequency[2] / total) * 100).toFixed(1)),
    1: Number(((frequency[1] / total) * 100).toFixed(1))
  }
}

export function formatMean(value) {
  return value === null || value === undefined || !Number.isFinite(value) ? 'N/A' : value.toFixed(2)
}

export function formatPercent(value) {
  return value === null || value === undefined || !Number.isFinite(value) ? 'N/A' : `${value.toFixed(1)}%`
}

function buildSummary(frequency) {
  const totalValid = frequencyTotal(frequency)
  return {
    frequencies: frequency,
    percentages: percentageDistribution(frequency),
    totalValid,
    mean: weightedMeanFromFrequency(frequency)
  }
}

function collectQuestionStats(responses, questions) {
  return questions.map((question) => {
    const frequency = emptyFrequency()
    responses.forEach((response) => {
      const ratings = question.group === 'iso' ? response.isoRatings : response.utautRatings
      addRating(frequency, ratings?.[question.id])
    })
    return {
      ...question,
      ...buildSummary(frequency)
    }
  })
}

function aggregateQuestions(responses, questions) {
  const frequency = emptyFrequency()
  questions.forEach((question) => {
    responses.forEach((response) => {
      const ratings = question.group === 'iso' ? response.isoRatings : response.utautRatings
      addRating(frequency, ratings?.[question.id])
    })
  })
  return {
    ...buildSummary(frequency),
    questionCount: questions.length
  }
}

function collectCategoryStats(responses, categories, group) {
  return categories.map((category) => {
    const questions = category.questions.map((question) => ({ ...question, group }))
    return {
      id: category.id,
      name: category.name,
      ...aggregateQuestions(responses, questions)
    }
  })
}

export function computeAnalytics(responses) {
  const safeResponses = Array.isArray(responses) ? responses : []
  const isoQuestions = allQuestions.filter((question) => question.group === 'iso')
  const utautQuestions = allQuestions.filter((question) => question.group === 'utaut')

  return {
    respondentCount: safeResponses.length,
    questionStats: {
      iso: collectQuestionStats(safeResponses, isoQuestions),
      utaut: collectQuestionStats(safeResponses, utautQuestions),
      all: collectQuestionStats(safeResponses, allQuestions)
    },
    categories: {
      iso: collectCategoryStats(safeResponses, isoCategories, 'iso'),
      utaut: collectCategoryStats(safeResponses, utautCategories, 'utaut')
    },
    overall: {
      iso: aggregateQuestions(safeResponses, isoQuestions),
      utaut: aggregateQuestions(safeResponses, utautQuestions),
      evaluation: aggregateQuestions(safeResponses, allQuestions)
    }
  }
}

export function summarizeResponse(response) {
  const analytics = computeAnalytics([response])
  return {
    iso: analytics.overall.iso,
    utaut: analytics.overall.utaut
  }
}
