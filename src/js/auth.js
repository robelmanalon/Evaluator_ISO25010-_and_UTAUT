import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { auth } from './firebase.js'

const firebaseAuthErrorMessages = {
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/user-disabled': 'This administrator account has been disabled. Contact the project owner.',
  'auth/user-not-found': 'No administrator account was found for that email.',
  'auth/wrong-password': 'Incorrect password. Please try again.',
  'auth/invalid-credential': 'Incorrect email or password.',
  'auth/too-many-requests': 'Too many failed attempts. Wait a few minutes before trying again.',
  'auth/network-request-failed': 'Could not connect to Firebase. Check your internet connection and try again.',
  'auth/operation-not-allowed': 'Email/password sign-in is not enabled in Firebase Authentication.'
}

export function explainAuthError(error) {
  return firebaseAuthErrorMessages[error?.code] || error?.message || 'Unable to sign in. Please try again.'
}

export async function login(email, password) {
  if (!auth) throw new Error('Firebase Authentication is not configured. Check the .env file.')
  return signInWithEmailAndPassword(auth, email.trim(), password)
}

export async function logout() {
  if (auth) await signOut(auth)
}

export function observeAuth(callback) {
  if (!auth) return () => {}
  return onAuthStateChanged(auth, callback)
}

// The client-side UID check prevents accidental access by the wrong signed-in user.
// Firestore Security Rules remain the authoritative protection.
export function getConfiguredAdminUid() {
  const value = import.meta.env.VITE_ADMIN_UID
  if (!value || /^(PASTE|YOUR|CHANGE|REPLACE)/i.test(String(value).trim())) return null
  return String(value).trim()
}

export function isAllowedAdmin(user) {
  if (!user) return false
  const adminUid = getConfiguredAdminUid()
  return !adminUid || user.uid === adminUid
}
