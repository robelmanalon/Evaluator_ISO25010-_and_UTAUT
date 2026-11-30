import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc
} from 'firebase/firestore'
import { db } from './firebase.js'
import { ratingFieldIds } from './questions.js'

const COLLECTION = 'evaluationResponses'
const validRatingValues = [1, 2, 3, 4]

function ensureFirestore() {
  if (!db) throw new Error('Firestore is not configured. Check the .env file.')
  return db
}

function normalizeRatingMap(source, fieldIds) {
  const normalized = {}
  fieldIds.forEach((fieldId) => {
    const value = source?.[fieldId]
    normalized[fieldId] = validRatingValues.includes(value) ? value : null
  })
  return normalized
}

function normalizeResponse(documentId, data = {}) {
  return {
    id: documentId,
    responseId: data.responseId || documentId,
    createdAt: data.createdAt || null,
    updatedAt: data.updatedAt || null,
    stakeholderType: data.stakeholderType || '',
    ageGroup: data.ageGroup ?? null,
    gender: data.gender || '',
    isoRatings: normalizeRatingMap(data.isoRatings, ratingFieldIds.iso),
    utautRatings: normalizeRatingMap(data.utautRatings, ratingFieldIds.utaut),
    commentsRecommendations: data.commentsRecommendations || ''
  }
}

function generateResponseId() {
  const now = new Date()
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
    '-',
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
    String(now.getSeconds()).padStart(2, '0')
  ].join('')

  const cryptoApi = globalThis.crypto
  const random = cryptoApi?.randomUUID
    ? cryptoApi.randomUUID().replaceAll('-', '').slice(0, 8).toUpperCase()
    : Math.random().toString(36).slice(2, 10).toUpperCase()

  return `RR-${stamp}-${random}`
}

function buildWritablePayload(payload) {
  return {
    stakeholderType: payload.stakeholderType,
    ageGroup: payload.ageGroup || null,
    gender: payload.gender,
    isoRatings: normalizeRatingMap(payload.isoRatings, ratingFieldIds.iso),
    utautRatings: normalizeRatingMap(payload.utautRatings, ratingFieldIds.utaut),
    commentsRecommendations: String(payload.commentsRecommendations || '').trim()
  }
}

// One paper questionnaire becomes exactly one document in evaluationResponses.
// setDoc is awaited so the UI reports success only after Firestore confirms it.
export async function createResponse(payload) {
  const database = ensureFirestore()
  const responseId = generateResponseId()
  const record = {
    responseId,
    createdAt: serverTimestamp(),
    ...buildWritablePayload(payload)
  }
  await setDoc(doc(database, COLLECTION, responseId), record)
  return responseId
}

export async function updateResponse(responseId, payload) {
  const database = ensureFirestore()
  await updateDoc(doc(database, COLLECTION, responseId), {
    ...buildWritablePayload(payload),
    updatedAt: serverTimestamp()
  })
}

export async function deleteResponse(responseId) {
  const database = ensureFirestore()
  await deleteDoc(doc(database, COLLECTION, responseId))
}

export function subscribeResponses(onData, onError) {
  const database = ensureFirestore()
  const ordered = query(collection(database, COLLECTION), orderBy('createdAt', 'desc'))
  return onSnapshot(
    ordered,
    (snapshot) => {
      onData(snapshot.docs.map((document) => normalizeResponse(document.id, document.data())))
    },
    (error) => onError(error)
  )
}

export async function getAllResponses() {
  const database = ensureFirestore()
  const snapshot = await getDocs(query(collection(database, COLLECTION), orderBy('createdAt', 'desc')))
  return snapshot.docs.map((document) => normalizeResponse(document.id, document.data()))
}
