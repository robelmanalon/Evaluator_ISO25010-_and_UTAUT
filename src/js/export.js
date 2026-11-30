import * as XLSX from 'xlsx'
import { allQuestions, utautCategories, isoCategories } from './questions.js'
import { computeAnalytics } from './stats.js'
import { toDate, toIsoString } from './ui.js'

const ratingColumns = [4, 3, 2, 1]

function meanCell(value) {
  return value === null || !Number.isFinite(value) ? 'N/A' : Number(value.toFixed(4))
}

function percentCell(value) {
  return value === null || !Number.isFinite(value) ? 'N/A' : value
}

function questionSheetRows(stats) {
  return stats.map((item) => ({
    'Question ID': item.id,
    Instrument: item.group === 'iso' ? 'ISO 25010' : 'UTAUT',
    Category: item.category,
    Code: item.code,
    Statement: item.text,
    'Rating 4 Frequency': item.frequencies[4],
    'Rating 3 Frequency': item.frequencies[3],
    'Rating 2 Frequency': item.frequencies[2],
    'Rating 1 Frequency': item.frequencies[1],
    'Total Valid Ratings': item.totalValid,
    'Weighted Mean': meanCell(item.mean),
    'Rating 4 %': percentCell(item.percentages[4]),
    'Rating 3 %': percentCell(item.percentages[3]),
    'Rating 2 %': percentCell(item.percentages[2]),
    'Rating 1 %': percentCell(item.percentages[1])
  }))
}

function categorySheetRows(analytics) {
  const rows = []

  analytics.categories.iso.forEach((category) => {
    rows.push({
      Instrument: 'ISO 25010',
      Category: category.name,
      Items: category.questionCount,
      'Rating 4 Frequency': category.frequencies[4],
      'Rating 3 Frequency': category.frequencies[3],
      'Rating 2 Frequency': category.frequencies[2],
      'Rating 1 Frequency': category.frequencies[1],
      'Total Valid Ratings': category.totalValid,
      'Weighted Mean': meanCell(category.mean)
    })
  })

  analytics.categories.utaut.forEach((category) => {
    rows.push({
      Instrument: 'UTAUT',
      Category: category.name,
      Items: category.questionCount,
      'Rating 4 Frequency': category.frequencies[4],
      'Rating 3 Frequency': category.frequencies[3],
      'Rating 2 Frequency': category.frequencies[2],
      'Rating 1 Frequency': category.frequencies[1],
      'Total Valid Ratings': category.totalValid,
      'Weighted Mean': meanCell(category.mean)
    })
  })

  return rows
}

function responseSheetRows(responses) {
  const ratingHeader = allQuestions.map(
    (question) =>
      `[${question.id}] ${question.group === 'iso' ? 'ISO' : 'UTAUT'} ${question.code} - ${question.text}`
  )

  const headers = [
    'Response ID',
    'Date Encoded',
    'Date Encoded ISO',
    'Last Updated',
    'Last Updated ISO',
    'Stakeholder Type',
    'Age Group',
    'Gender',
    ...ratingHeader,
    'Comments and Recommendations'
  ]

  const matrix = responses.map((response) => [
    response.responseId,
    toDate(response.createdAt)?.toLocaleString() || '',
    toIsoString(response.createdAt),
    toDate(response.updatedAt)?.toLocaleString() || '',
    toIsoString(response.updatedAt),
    response.stakeholderType || '',
    response.ageGroup || '',
    response.gender || '',
    ...allQuestions.map((question) => {
      const ratings = question.group === 'iso' ? response.isoRatings : response.utautRatings
      const value = ratings?.[question.id]
      return ratingColumns.includes(value) ? value : ''
    }),
    response.commentsRecommendations || ''
  ])

  const sheet = XLSX.utils.aoa_to_sheet([headers, ...matrix])
  sheet['!cols'] = [
    { wch: 26 },
    { wch: 22 },
    { wch: 26 },
    { wch: 22 },
    { wch: 26 },
    { wch: 22 },
    { wch: 18 },
    { wch: 20 },
    ...allQuestions.map(() => ({ wch: 55 })),
    { wch: 45 }
  ]
  return sheet
}

function summarySheet(rows, widths) {
  const sheet = XLSX.utils.json_to_sheet(rows)
  sheet['!cols'] = widths.map((wch) => ({ wch }))
  return sheet
}

// Exports one workbook with raw records plus the Chapter 4 calculations.
// Blank ratings are written as blank cells, never as 0 or 1.
export function exportResponsesWorkbook(responses, filename = 'roadrescue-export.xlsx') {
  if (!Array.isArray(responses) || responses.length === 0) {
    throw new Error('There are no responses to export.')
  }

  const analytics = computeAnalytics(responses)
  const workbook = XLSX.utils.book_new()

  XLSX.utils.book_append_sheet(workbook, responseSheetRows(responses), 'Responses')

  XLSX.utils.book_append_sheet(
    workbook,
    summarySheet(questionSheetRows(analytics.questionStats.iso), [16, 12, 28, 8, 70, 14, 14, 14, 14, 16, 14, 12, 12, 12, 12]),
    'ISO 25010 Summary'
  )

  XLSX.utils.book_append_sheet(
    workbook,
    summarySheet(questionSheetRows(analytics.questionStats.utaut), [16, 12, 28, 8, 70, 14, 14, 14, 14, 16, 14, 12, 12, 12, 12]),
    'UTAUT Summary'
  )

  XLSX.utils.book_append_sheet(
    workbook,
    summarySheet(categorySheetRows(analytics), [14, 30, 8, 14, 14, 14, 14, 16, 14]),
    'Category Summary'
  )

  const overallRows = [
    {
      Scope: 'ISO 25010 overall',
      'Total Valid Ratings': analytics.overall.iso.totalValid,
      'Weighted Mean': meanCell(analytics.overall.iso.mean),
      'Respondents Included': analytics.respondentCount,
      'Formula': '(4*f4 + 3*f3 + 2*f2 + 1*f1) / total valid ratings'
    },
    {
      Scope: 'UTAUT overall',
      'Total Valid Ratings': analytics.overall.utaut.totalValid,
      'Weighted Mean': meanCell(analytics.overall.utaut.mean),
      'Respondents Included': analytics.respondentCount,
      'Formula': '(4*f4 + 3*f3 + 2*f2 + 1*f1) / total valid ratings'
    },
    {
      Scope: 'Overall evaluation',
      'Total Valid Ratings': analytics.overall.evaluation.totalValid,
      'Weighted Mean': meanCell(analytics.overall.evaluation.mean),
      'Respondents Included': analytics.respondentCount,
      'Formula': '(4*f4 + 3*f3 + 2*f2 + 1*f1) / total valid ratings'
    }
  ]

  XLSX.utils.book_append_sheet(workbook, summarySheet(overallRows, [24, 20, 16, 22, 52]), 'Overall Summary')

  XLSX.writeFile(workbook, filename)
  return filename
}

export { isoCategories, utautCategories }
