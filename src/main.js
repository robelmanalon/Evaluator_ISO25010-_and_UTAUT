import './css/style.css'
import { appState } from './js/appState.js'
import { explainAuthError, isAllowedAdmin, login, logout, observeAuth } from './js/auth.js'
import { renderAnalytics } from './js/analytics.js'
import { subscribeResponses } from './js/data.js'
import { renderDashboard } from './js/dashboard.js'
import { renderExportPage } from './js/exportPage.js'
import { auth, firebaseError, firebaseReady, missingFirebaseEnv } from './js/firebase.js'
import { renderEncoder } from './js/form.js'
import { refreshResponsesTable, renderResponses } from './js/responses.js'
import { escapeHtml, toast } from './js/ui.js'

const bootScreen = document.getElementById('boot-screen')
const publicView = document.getElementById('public-view')
const shell = document.getElementById('app-shell')
const app = document.getElementById('app')
const pageTitle = document.getElementById('page-title')
const sidebarEmail = document.getElementById('sidebar-email')
const sidebarAvatar = document.getElementById('sidebar-avatar')
const menuButton = document.getElementById('menu-button')
const sidebarBackdrop = document.getElementById('sidebar-backdrop')
const logoutButton = document.getElementById('logout-button')
const statusPill = document.querySelector('.status-pill')

const routeTitles = {
  dashboard: 'Dashboard',
  encode: 'Evaluation Encoder',
  responses: 'Responses Management',
  analytics: 'Chapter 4 Analytics',
  export: 'Export Data'
}
const validRoutes = { ...routeTitles, login: 'Login' }

let currentUser = null
let currentRoute = 'dashboard'
let authResolved = false

function showShell(visible) {
  shell.classList.toggle('hidden', !visible)
  publicView.classList.toggle('hidden', visible)
  if (!visible) shell.classList.remove('sidebar-open')
}

function setActiveNavigation(route) {
  document.querySelectorAll('[data-route]').forEach((link) => {
    link.classList.toggle('active', link.dataset.route === route)
    if (link.dataset.route === route) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  })
}

function normalizeRoute() {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0]
  return validRoutes[raw] ? raw : 'dashboard'
}

function goTo(route) {
  window.history.replaceState(null, '', `#/${route}`)
}

function explainFirestoreError(error) {
  const messages = {
    'permission-denied':
      'Firestore Security Rules denied access. Confirm the admin UID placeholder was replaced and the rules were deployed.',
    unavailable: 'Firestore is unavailable. Check your internet connection and try again.',
    unauthenticated: 'Your session is no longer authenticated. Sign out and sign in again.',
    'failed-precondition': 'Firestore rejected the query. Check the browser console for details.'
  }
  return messages[error?.code] || error?.message || 'Unable to read Firestore data.'
}

function updateStatus(error) {
  if (!statusPill) return
  if (error) {
    statusPill.innerHTML = '<span class="status-dot status-error-dot"></span> Firestore error'
  } else {
    statusPill.innerHTML = '<span class="status-dot"></span> Firestore connected'
  }
}

function renderSetupError() {
  showShell(false)
  publicView.innerHTML = `
    <div class="center-page">
      <div class="card setup-card">
        <div class="brand-mark" aria-hidden="true">RR</div>
        <p class="page-eyebrow">Configuration needed</p>
        <h2>Firebase is not configured</h2>
        <p class="page-description">Copy <code>.env.example</code> to <code>.env</code> and fill in your Firebase web app values, then restart the Vite server.</p>
        ${
          missingFirebaseEnv.length
            ? `<div class="inline-message inline-error">Missing: ${escapeHtml(missingFirebaseEnv.join(', '))}</div>`
            : ''
        }
        ${firebaseError ? `<p class="muted">${escapeHtml(firebaseError.message)}</p>` : ''}
      </div>
    </div>
  `
}

function renderLogin() {
  showShell(false)
  publicView.innerHTML = `
    <div class="login-page">
      <section class="login-visual">
        <div class="login-brand">
          <div class="brand-mark" aria-hidden="true">RR</div>
          <div>
            <p class="brand-title">ROADRESCUE</p>
            <p class="brand-subtitle">Evaluation Data Encoder</p>
          </div>
        </div>
        <div class="login-hero">
          <p class="login-eyebrow">Academic data management</p>
          <h2>Encode paper questionnaires into Firestore with confidence.</h2>
          <p>Designed for one researcher entering capstone evaluation responses manually.</p>
        </div>
        <div class="login-features">
          <div><span class="feature-number">01</span><span>Exact questionnaire statements and rating scale</span></div>
          <div><span class="feature-number">02</span><span>Blank paper answers stay unanswered</span></div>
          <div><span class="feature-number">03</span><span>Live Chapter 4 statistics and Excel export</span></div>
        </div>
        <p class="login-footnote">Administrator access only. Public registration is disabled.</p>
      </section>

      <section class="login-panel">
        <form id="login-form" class="login-card" novalidate>
          <p class="page-eyebrow">Secure sign in</p>
          <h2>Administrator Login</h2>
          <p class="page-description">Use the email and password created manually in Firebase Authentication.</p>

          <div id="login-message" class="hidden"></div>

          <label class="field">
            <span class="field-label">Email address</span>
            <input type="email" id="login-email" autocomplete="username" required placeholder="admin@example.com" />
          </label>
          <label class="field">
            <span class="field-label">Password</span>
            <input type="password" id="login-password" autocomplete="current-password" required placeholder="Enter your password" />
          </label>
          <button type="submit" id="login-submit" class="btn btn-primary btn-block">Sign in</button>
          <p class="login-help">Need access? Ask the project owner to create your account in Firebase Authentication. There is no sign-up page.</p>
        </form>
      </section>
    </div>
  `

  const form = document.getElementById('login-form')
  const message = document.getElementById('login-message')
  const button = document.getElementById('login-submit')

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (button.disabled) return

    const email = document.getElementById('login-email').value
    const password = document.getElementById('login-password').value

    if (!email || !password) {
      message.className = 'inline-message inline-error'
      message.textContent = 'Enter both your email address and password.'
      return
    }

    button.disabled = true
    button.textContent = 'Signing in…'
    message.className = 'hidden'

    try {
      await login(email, password)
      toast('Signed in successfully.', 'success')
    } catch (error) {
      message.className = 'inline-message inline-error'
      message.textContent = explainAuthError(error)
    } finally {
      button.disabled = false
      button.textContent = 'Sign in'
    }
  })
}

function renderAccessDenied() {
  showShell(false)
  publicView.innerHTML = `
    <div class="center-page">
      <div class="card setup-card">
        <div class="access-icon" aria-hidden="true">!</div>
        <p class="page-eyebrow">Access denied</p>
        <h2>This account is not the designated administrator</h2>
        <p class="page-description">Signed in as <strong>${escapeHtml(currentUser?.email || currentUser?.uid || 'Unknown account')}</strong>. Ask the project owner to add the correct admin UID to the environment and Firestore rules.</p>
        <button type="button" id="denied-logout" class="btn btn-primary">Sign out</button>
      </div>
    </div>
  `
  document.getElementById('denied-logout').addEventListener('click', async () => {
    await logout()
    goTo('login')
  })
}

function renderCurrentRoute() {
  if (!authResolved || !firebaseReady()) return

  if (!currentUser) {
    if (normalizeRoute() !== 'login') goTo('login')
    renderLogin()
    return
  }

  let route = normalizeRoute()
  if (route === 'login') {
    goTo('dashboard')
    route = 'dashboard'
  }

  if (!isAllowedAdmin(currentUser)) {
    renderAccessDenied()
    return
  }

  currentRoute = route
  showShell(true)
  setActiveNavigation(route)
  pageTitle.textContent = routeTitles[route]
  document.title = `${routeTitles[route]} · ROADRESCUE Evaluation Data Encoder`

  if (route === 'dashboard') renderDashboard(app, appState.responses, appState)
  if (route === 'encode') renderEncoder(app)
  if (route === 'responses') renderResponses(app)
  if (route === 'analytics') renderAnalytics(app, appState.responses, appState)
  if (route === 'export') renderExportPage(app)
}

function refreshActiveView() {
  if (!currentUser || !isAllowedAdmin(currentUser) || !firebaseReady()) return
  if (currentRoute === 'dashboard') renderDashboard(app, appState.responses, appState)
  if (currentRoute === 'responses') refreshResponsesTable()
  if (currentRoute === 'analytics') renderAnalytics(app, appState.responses, appState)
  if (currentRoute === 'export') renderExportPage(app)
}

function startFirestoreListener() {
  if (appState.unsubscribe) {
    appState.unsubscribe()
    appState.unsubscribe = null
  }
  if (!currentUser || !firebaseReady()) return

  appState.loading = true
  appState.error = null
  updateStatus(null)

  appState.unsubscribe = subscribeResponses(
    (responses) => {
      appState.responses = responses
      appState.loading = false
      appState.error = null
      updateStatus(null)
      refreshActiveView()
    },
    (error) => {
      appState.responses = []
      appState.loading = false
      appState.error = explainFirestoreError(error)
      updateStatus(appState.error)
      refreshActiveView()
    }
  )
}

menuButton.addEventListener('click', () => shell.classList.toggle('sidebar-open'))
sidebarBackdrop.addEventListener('click', () => shell.classList.remove('sidebar-open'))
document.querySelectorAll('.nav-link').forEach((link) => {
  link.addEventListener('click', () => shell.classList.remove('sidebar-open'))
})

logoutButton.addEventListener('click', async () => {
  await logout()
  toast('You have been signed out.', 'info')
  goTo('login')
})

window.addEventListener('hashchange', renderCurrentRoute)

function renderFatalError(error) {
  if (app.innerHTML.trim() || publicView.innerHTML.trim()) return
  showShell(false)
  bootScreen.classList.add('hidden')
  publicView.innerHTML = `
    <div class="center-page">
      <div class="card setup-card">
        <div class="access-icon" aria-hidden="true">!</div>
        <p class="page-eyebrow">Application error</p>
        <h2>The interface could not start</h2>
        <p class="page-description">${escapeHtml(error?.message || error || 'An unexpected error occurred.')}</p>
        <button type="button" class="btn btn-primary" onclick="window.location.reload()">Reload page</button>
      </div>
    </div>
  `
}

window.addEventListener('error', (event) => renderFatalError(event.error || event.message))
window.addEventListener('unhandledrejection', (event) => renderFatalError(event.reason))

function applyAuthState(user) {
  const sameUser = Boolean(currentUser && user && currentUser.uid === user.uid)
  currentUser = user
  authResolved = true
  bootScreen.classList.add('hidden')

  if (user) {
    sidebarEmail.textContent = user.email || user.uid
    sidebarAvatar.textContent = (user.email || user.uid).slice(0, 1).toUpperCase()
    if (!sameUser || !appState.unsubscribe) startFirestoreListener()
  } else {
    if (appState.unsubscribe) appState.unsubscribe()
    appState.unsubscribe = null
    appState.responses = []
    appState.loading = false
    appState.error = null
    updateStatus(null)
  }

  renderCurrentRoute()
}

if (!firebaseReady()) {
  authResolved = true
  bootScreen.classList.add('hidden')
  renderSetupError()
} else {
  applyAuthState(auth?.currentUser || null)
  observeAuth((user) => applyAuthState(user))
}
