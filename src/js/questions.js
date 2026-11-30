// Single source of truth for every questionnaire statement and rating field ID.
// Do not alter the statement text here; the analytics and exports reuse these values.

export const ratingOptions = [
  { value: 4, label: 'Strongly Agree' },
  { value: 3, label: 'Agree' },
  { value: 2, label: 'Disagree' },
  { value: 1, label: 'Strongly Disagree' }
]

export const stakeholderOptions = [
  'Citizen',
  'Tricycle Driver',
  'Emergency Responder',
  'System Administrator',
  'IT Expert'
]

export const ageGroupOptions = [
  '18-25 yrs old',
  '26-35 yrs old',
  '36-45 yrs old',
  '46-55 yrs old',
  '56 and above'
]

export const genderOptions = ['Female', 'Male', 'Prefer not to say']

export const isoCategories = [
  {
    id: 'functional-sustainability',
    name: 'Functional Sustainability',
    questions: [
      {
        id: 'iso_1_1',
        code: '1.1',
        text: `ROADRESCUE allows users to report traffic incidents.`
      },
      {
        id: 'iso_1_2',
        code: '1.2',
        text: `The report form allows users to enter important details about an incident.`
      },
      {
        id: 'iso_1_3',
        code: '1.3',
        text: `Users can attach photos or videos to support their reports.`
      },
      {
        id: 'iso_1_4',
        code: '1.4',
        text: `The map helps users show where an incident happened.`
      },
      {
        id: 'iso_1_5',
        code: '1.5',
        text: `The system helps officers view and manage incident reports.`
      }
    ]
  },
  {
    id: 'performance-efficiency',
    name: 'Performance Efficiency',
    questions: [
      {
        id: 'iso_2_1',
        code: '2.1',
        text: `ROADRESCUE loads its pages and features in a reasonable amount of time.`
      },
      {
        id: 'iso_2_2',
        code: '2.2',
        text: `The system responds quickly when I use its features.`
      },
      {
        id: 'iso_2_3',
        code: '2.3',
        text: `The system works smoothly during normal use.`
      }
    ]
  },
  {
    id: 'usability',
    name: 'Usability',
    questions: [
      {
        id: 'iso_3_1',
        code: '3.1',
        text: `The buttons, icons, and menu options are clear and easy to identify.`
      },
      {
        id: 'iso_3_2',
        code: '3.2',
        text: `It is easy to learn how to use ROADRESCUE.`
      },
      {
        id: 'iso_3_3',
        code: '3.3',
        text: `It is easy to find the features I need.`
      },
      {
        id: 'iso_3_4',
        code: '3.4',
        text: `The One-Tap Emergency feature is easy to use during urgent situations.`
      }
    ]
  },
  {
    id: 'reliability',
    name: 'Reliability',
    questions: [
      {
        id: 'iso_4_1',
        code: '4.1',
        text: `ROADRESCUE works properly when I use its features.`
      },
      {
        id: 'iso_4_2',
        code: '4.2',
        text: `The system performs its functions without frequent errors or failures.`
      },
      {
        id: 'iso_4_3',
        code: '4.3',
        text: `The system displays incident reports and status updates accurately.`
      }
    ]
  },
  {
    id: 'overall-performance',
    name: 'Overall Performance',
    questions: [
      {
        id: 'iso_5_1',
        code: '5.1',
        text: `The overall functionality of ROADRESCUE successfully satisfies its primary purpose as an emergency response and incident reporting system.`
      },
      {
        id: 'iso_5_2',
        code: '5.2',
        text: `The system demonstrates consistent speed, stability, and efficiency during real-time incident reporting and status updating.`
      },
      {
        id: 'iso_5_3',
        code: '5.3',
        text: `Overall, ROADRESCUE performs reliably and meets expectations as an integrated platform for emergency response, incident reporting, and legal compliance.`
      },
      {
        id: 'iso_5_4',
        code: '5.4',
        text: `Overall, ROADRESCUE helps improve coordination between citizens, responders, and the Traffic Management Office.`
      }
    ]
  }
]

export const utautCategories = [
  {
    id: 'performance-expectancy',
    name: 'Performance Expectancy',
    questions: [
      {
        id: 'utaut_1_1',
        code: 'U1.1',
        text: `ROADRESCUE can make reporting traffic incidents easier.`
      },
      {
        id: 'utaut_1_2',
        code: 'U1.2',
        text: `ROADRESCUE can help officers review incident reports more easily.`
      },
      {
        id: 'utaut_1_3',
        code: 'U1.3',
        text: `ROADRESCUE can help people share incident details more clearly.`
      }
    ]
  },
  {
    id: 'effort-expectancy',
    name: 'Effort Expectancy',
    questions: [
      {
        id: 'utaut_2_1',
        code: 'U2.1',
        text: `It is easy for me to learn how to use ROADRESCUE.`
      },
      {
        id: 'utaut_2_2',
        code: 'U2.2',
        text: `The steps in reporting an incident are clear and easy to follow.`
      },
      {
        id: 'utaut_2_3',
        code: 'U2.3',
        text: `I can easily use the One-Tap Emergency feature.`
      }
    ]
  },
  {
    id: 'facilitating-conditions',
    name: 'Facilitating Conditions',
    questions: [
      {
        id: 'utaut_3_1',
        code: 'U3.1',
        text: `I have access to a device that can be used to open ROADRESCUE.`
      },
      {
        id: 'utaut_3_2',
        code: 'U3.2',
        text: `I have access to an internet connection when using ROADRESCUE.`
      },
      {
        id: 'utaut_3_3',
        code: 'U3.3',
        text: `I can get help if I encounter a problem while using ROADRESCUE.`
      }
    ]
  },
  {
    id: 'behavioral-intention',
    name: 'Behavioral Intention',
    questions: [
      {
        id: 'utaut_4_1',
        code: 'U4.1',
        text: `I intend to use ROADRESCUE in the future.`
      },
      {
        id: 'utaut_4_2',
        code: 'U4.2',
        text: `I am willing to recommend ROADRESCUE to other citizens or drivers.`
      },
      {
        id: 'utaut_4_3',
        code: 'U4.3',
        text: `I plan to continue using ROADRESCUE for reporting traffic-related incidents.`
      }
    ]
  }
]

export const allQuestions = [
  ...isoCategories.flatMap((category) =>
    category.questions.map((question) => ({ ...question, group: 'iso', category: category.name }))
  ),
  ...utautCategories.flatMap((category) =>
    category.questions.map((question) => ({ ...question, group: 'utaut', category: category.name }))
  )
]

export const ratingFieldIds = {
  iso: allQuestions.filter((question) => question.group === 'iso').map((question) => question.id),
  utaut: allQuestions.filter((question) => question.group === 'utaut').map((question) => question.id)
}

export function getRatingLabel(value) {
  return ratingOptions.find((option) => option.value === value)?.label || 'Unanswered'
}
