import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

// Firebase web configuration is read from Vite environment variables only.
// No API key, project ID, password, or admin UID is hardcoded in source code.
const requiredEnvKeys = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID'
]

function isMissing(value) {
  return !value || /^(PASTE|YOUR|CHANGE|REPLACE)/i.test(String(value).trim())
}

export const missingFirebaseEnv = requiredEnvKeys.filter((key) => isMissing(import.meta.env[key]))

const measurementId = import.meta.env.VITE_FIREBASE_MEASUREMENT_ID

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  ...(isMissing(measurementId) ? {} : { measurementId })
}

export let app = null
export let auth = null
export let db = null
export let firebaseError = null

if (missingFirebaseEnv.length > 0) {
  firebaseError = new Error(
    `Missing Firebase configuration: ${missingFirebaseEnv.join(', ')}. Copy .env.example to .env and fill in your Firebase web app values.`
  )
} else {
  try {
    app = initializeApp(firebaseConfig)
    auth = getAuth(app)
    db = getFirestore(app)
  } catch (error) {
    firebaseError = error
  }
}

export function firebaseReady() {
  return Boolean(auth && db)
}
