import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import { buildProjectVoteWorkbook } from './lib/projectVoteWorkbook'
import './App.css'

const PROJECT_SUBJECTS = [
  'Biology',
  'Chemistry',
  'Computer',
  'Computer Science',
  'Gaza & Palestine',
  'Geography',
  'History',
  'Islamiyat',
  'Maths',
  'Mathematics',
  'Other',
  'Pakistan Studies',
  'Physics',
  'Science',
]
const PROJECT_CAMPUSES = ['Boys campus', 'Olevels Campus']

function downloadVoteSpreadsheet(projects) {
  const workbook = buildProjectVoteWorkbook(projects)
  const blob = new Blob([workbook], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `project-votes-${new Date().toISOString().slice(0, 10)}.xlsx`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M4.2 10h11.6m-4.8-4.8 4.8 4.8-4.8 4.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function VotingApp() {
  const [studentGr, setStudentGr] = useState('')
  const [studentName, setStudentName] = useState('')
  const [studentNameError, setStudentNameError] = useState('')
  const [activeGr, setActiveGr] = useState('')
  const [page, setPage] = useState('login')
  const [projects, setProjects] = useState([])
  const [selectedProjects, setSelectedProjects] = useState([])
  const [loginError, setLoginError] = useState('')
  const [voteError, setVoteError] = useState('')
  const [isLoadingProjects, setIsLoadingProjects] = useState(false)
  const [pendingProject, setPendingProject] = useState('')
  const [selectedSubject, setSelectedSubject] = useState('All')
  const [selectedCampus, setSelectedCampus] = useState('All')

  async function handleLogin(event) {
    event.preventDefault()
    const grNumber = studentGr.trim().toUpperCase()

    if (!grNumber) {
      setLoginError('Please enter your GR number to continue.')
      return
    }

    if (!/^[A-Z0-9-]{1,32}$/.test(grNumber)) {
      setLoginError('Enter a GR number using letters, numbers, or hyphens.')
      return
    }

    const name = studentName.trim()
    if (!name) {
      setStudentNameError('Please enter the student name to continue.')
      return
    }

    setLoginError('')
    setStudentNameError('')
    setIsLoadingProjects(true)

    if (!supabase) {
      setLoginError('Supabase is not configured. Check the project environment variables.')
      setIsLoadingProjects(false)
      return
    }

    try {
      const [projectsResult, votesResult] = await Promise.all([
        supabase
          .from('projects')
          .select('slug, title, subject, campus')
          .eq('is_active', true)
          .order('display_order'),
        supabase.rpc('get_project_votes', { p_gr_number: grNumber }),
      ])

      if (projectsResult.error) throw projectsResult.error
      if (votesResult.error) throw votesResult.error
      if (!projectsResult.data?.length) {
        setLoginError('No projects are available yet. Please ask a teacher for help.')
        return
      }

      const { data: savedName, error: nameError } = await supabase.rpc('save_student_name', {
        p_gr_number: grNumber,
        p_student_name: name,
      })
      if (nameError) throw nameError

      setProjects(projectsResult.data)
      setSelectedProjects(votesResult.data ?? [])
      setActiveGr(grNumber)
      setStudentName(savedName)
      setPage('projects')
    } catch (error) {
      console.error('Failed to complete student login:', error)
      setLoginError('We could not load projects or save the student details. Please try again or ask a teacher for help.')
    } finally {
      setIsLoadingProjects(false)
    }
  }

  async function toggleVote(projectSlug) {
    if (!supabase || pendingProject) return
    const isVoted = selectedProjects.includes(projectSlug)
    if (!isVoted && selectedProjects.length >= 3) {
      setVoteError('You can vote for up to three projects. Unvote one to choose another.')
      return
    }

    setVoteError('')
    setPendingProject(projectSlug)

    try {
      const { data, error } = await supabase.rpc('set_project_vote', {
        p_gr_number: activeGr,
        p_project_slug: projectSlug,
        p_voted: !isVoted,
      })

      if (error) throw error
      setSelectedProjects(data ?? [])
    } catch (error) {
      console.error('Failed to update project vote:', error)
      const message = error?.message ?? ''

      if (message.includes('up to three projects')) {
        setVoteError('You can vote for up to three projects. Unvote one to choose another.')
      } else {
        setVoteError('We could not update your vote. Please try again.')
      }
    } finally {
      setPendingProject('')
    }
  }

  function signOut() {
    setPage('login')
    setStudentGr('')
    setStudentName('')
    setStudentNameError('')
    setActiveGr('')
    setSelectedProjects([])
    setVoteError('')
    setLoginError('')
    setProjects([])
    setPendingProject('')
    setSelectedSubject('All')
    setSelectedCampus('All')
  }

  const visibleProjects = projects.filter((project) =>
    (selectedSubject === 'All' || project.subject === selectedSubject)
    && (selectedCampus === 'All' || project.campus === selectedCampus),
  )

  return (
    <div className="app-shell">
      <header className="topbar">
        <a
          className="brand"
          href="#home"
          onClick={(event) => {
            event.preventDefault()
            if (page !== 'login') setPage('projects')
          }}
          aria-label="The Benchmark home"
        >
          <img src="/benchmark-logo.webp" alt="The Benchmark" />
        </a>
        {page !== 'login' && (
          <div className="student-menu">
            <span className="student-avatar">{activeGr.slice(0, 2).toUpperCase()}</span>
            <span className="student-name" title={studentName}>{studentName}</span>
            <span className="student-gr">GR No. {activeGr}</span>
            <button type="button" className="sign-out" onClick={signOut}>
              Sign out
            </button>
          </div>
        )}
      </header>

      {page === 'login' && (
        <main className="login-layout">
          <section className="login-panel">
            <div className="login-card">
              <h1>Student login</h1>
              <p className="login-intro">Enter your student GR number to continue.</p>
              <form onSubmit={handleLogin} noValidate>
                <label htmlFor="gr-number">Student GR number</label>
                <div className={`input-wrap ${loginError ? 'input-error' : ''}`}>
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <circle cx="10" cy="6.1" r="3.1" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M3.7 16.2c.4-3 2.8-4.7 6.3-4.7s5.9 1.7 6.3 4.7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                  <input
                    id="gr-number"
                    type="text"
                    value={studentGr}
                    onChange={(event) => {
                      setStudentGr(event.target.value)
                      if (loginError) setLoginError('')
                    }}
                    placeholder="e.g. 240183"
                    autoComplete="off"
                    aria-describedby={loginError ? 'gr-error' : 'gr-help'}
                    aria-invalid={Boolean(loginError)}
                  />
                </div>
                {loginError ? (
                  <span className="field-message error-message" id="gr-error">{loginError}</span>
                ) : (
                  <span className="field-message" id="gr-help">Your GR number is on your student ID card.</span>
                )}
                <label htmlFor="student-name">Student name</label>
                <input
                  className={`login-text-input ${studentNameError ? 'input-error' : ''}`}
                  id="student-name"
                  type="text"
                  value={studentName}
                  onChange={(event) => {
                    setStudentName(event.target.value)
                    if (studentNameError) setStudentNameError('')
                  }}
                  placeholder="e.g. Alex Smith"
                  autoComplete="name"
                  required
                  maxLength={100}
                  aria-describedby={studentNameError ? 'student-name-error' : 'student-name-help'}
                  aria-invalid={Boolean(studentNameError)}
                />
                {studentNameError ? (
                  <span className="field-message error-message" id="student-name-error">{studentNameError}</span>
                ) : (
                  <span className="field-message" id="student-name-help">Saved in Supabase with this GR number.</span>
                )}
                <button className="primary-button login-button" type="submit" disabled={isLoadingProjects}>
                  {isLoadingProjects ? 'Loading…' : 'Continue'} {!isLoadingProjects && <ArrowIcon />}
                </button>
              </form>
            </div>
          </section>
        </main>
      )}

      {page === 'projects' && (
        <main className="voting-page">
          <div className="voting-heading">
            <div>
              <span className="eyebrow"><span className="eyebrow-dot" /> STUDENT PROJECT SHOWCASE</span>
              <h1>Choose your favourites<span className="heading-period">.</span></h1>
              <p>Vote for up to three projects. You can change your votes anytime.</p>
            </div>
            <div className="vote-counter" aria-live="polite">
              <div className="counter-dots" aria-hidden="true">
                {[0, 1, 2].map((slot) => (
                  <span className={slot < selectedProjects.length ? 'filled' : ''} key={slot}>
                    {slot < selectedProjects.length ? '✓' : ''}
                  </span>
                ))}
              </div>
              <div><strong>{selectedProjects.length} <span>of 3</span></strong><small>votes selected</small></div>
            </div>
          </div>

          <div className="demo-notice">
            <span className="notice-icon" aria-hidden="true">i</span>
            Tap Vote to add a project or Voted to remove it. You can have up to 3 active votes.
          </div>

          <div className="project-filters">
            <div className="project-tabs">
              <button
                type="button"
                className={`project-tab ${selectedSubject === 'All' ? 'active' : ''}`}
                aria-pressed={selectedSubject === 'All'}
                onClick={() => setSelectedSubject('All')}
              >
                All Projects
              </button>
            </div>
            <label className="subject-filter" htmlFor="subject-filter">
              <span>Subject</span>
              <select
                className="subject-select"
                id="subject-filter"
                value={selectedSubject}
                onChange={(event) => setSelectedSubject(event.target.value)}
              >
                <option value="All">All subjects</option>
                {PROJECT_SUBJECTS.map((subject) => <option key={subject}>{subject}</option>)}
              </select>
            </label>
            <label className="campus-filter" htmlFor="campus-filter">
              <span>Campus</span>
              <select
                className="campus-select"
                id="campus-filter"
                value={selectedCampus}
                onChange={(event) => setSelectedCampus(event.target.value)}
              >
                <option value="All">All campuses</option>
                {PROJECT_CAMPUSES.map((campus) => <option key={campus}>{campus}</option>)}
              </select>
            </label>
          </div>

          <div>
            <div className="projects-grid">
              {visibleProjects.map((project) => {
                const isSelected = selectedProjects.includes(project.slug)
                const isPending = pendingProject === project.slug
                const isLimitReached = selectedProjects.length >= 3 && !isSelected

                return (
                  <article
                    className={`project-card ${isSelected ? 'selected' : ''}`}
                    key={project.slug}
                  >
                    <div className="project-content">
                      <div className="project-title-group">
                        <h2>{project.title}</h2>
                        <span className="campus-tag">{project.campus}</span>
                      </div>
                      <button
                        type="button"
                        className={`vote-button ${isSelected ? 'voted' : ''} ${isLimitReached ? 'limit-reached' : ''}`}
                        onClick={() => toggleVote(project.slug)}
                        disabled={Boolean(pendingProject) || isLimitReached}
                        aria-pressed={isSelected}
                        aria-label={isLimitReached
                          ? `Vote limit reached for ${project.title}`
                          : `${isSelected ? 'Unvote' : 'Vote for'} ${project.title}`}
                        title={isLimitReached ? 'Remove a vote to choose this project' : undefined}
                      >
                        {isPending ? 'Saving…' : isSelected ? 'Voted' : 'Vote'}
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
            {visibleProjects.length === 0 && (
              <p className="empty-projects" role="status">
                No projects match these filters.
              </p>
            )}
          </div>

          {voteError && <p className="vote-error" role="alert">{voteError}</p>}
        </main>
      )}

      {page !== 'login' && (
        <footer className="site-footer">
          <span>© 2026 THE BENCHMARK</span>
          <span>MADE FOR OUR COMMUNITY <span className="footer-heart">♥</span></span>
        </footer>
      )}
    </div>
  )
}

function AdminPage() {
  const [session, setSession] = useState(null)
  const [isCheckingSession, setIsCheckingSession] = useState(Boolean(supabase))
  const [hasAdminAccess, setHasAdminAccess] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [projectTitle, setProjectTitle] = useState('')
  const [projectSubject, setProjectSubject] = useState('Computer')
  const [projectCampus, setProjectCampus] = useState(PROJECT_CAMPUSES[0])
  const [selectedAdminCampus, setSelectedAdminCampus] = useState('All')
  const [adminProjects, setAdminProjects] = useState([])
  const [authError, setAuthError] = useState(
    supabase ? '' : 'Supabase is not configured. Check the project environment variables.',
  )
  const [adminError, setAdminError] = useState('')
  const [formError, setFormError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isSigningIn, setIsSigningIn] = useState(false)
  const [isAddingProject, setIsAddingProject] = useState(false)

  const visibleAdminProjects = adminProjects.filter((project) =>
    selectedAdminCampus === 'All' || project.project_campus === selectedAdminCampus,
  )

  useEffect(() => {
    if (!supabase) return undefined

    let isMounted = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (isMounted) {
        setSession(nextSession)
        setHasAdminAccess(null)
        setAdminProjects([])
        setAuthError('')
      }
    })

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!isMounted) return
        if (error) {
          setAuthError('We could not check your admin session. Please reload and try again.')
        } else {
          setSession(data.session)
        }
        setIsCheckingSession(false)
      })
      .catch((error) => {
        console.error('Failed to check admin session:', error)
        if (isMounted) {
          setAuthError('We could not check your admin session. Please reload and try again.')
          setIsCheckingSession(false)
        }
      })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!supabase || !session) return undefined

    let isMounted = true
    let refreshInterval

    async function refreshVotes() {
      try {
        const { data, error } = await supabase.rpc('get_admin_vote_counts')
        if (error) throw error
        if (!isMounted) return
        setAdminProjects(data ?? [])
        setHasAdminAccess(true)
        setAdminError('')
        if (!refreshInterval) {
          refreshInterval = window.setInterval(refreshVotes, 5000)
        }
      } catch (error) {
        console.error('Failed to refresh admin vote totals:', error)
        if (!isMounted) return
        if (error?.message?.includes('Admin access required')) {
          setHasAdminAccess(false)
          setAdminError('This account does not have admin access.')
          return
        }
        setAdminError('Live vote totals could not be loaded. Retrying shortly.')
        if (!refreshInterval) {
          refreshInterval = window.setInterval(refreshVotes, 5000)
        }
      }
    }

    void refreshVotes()

    return () => {
      isMounted = false
      if (refreshInterval) window.clearInterval(refreshInterval)
    }
  }, [session])

  async function handleAdminSignIn(event) {
    event.preventDefault()
    setAuthError('')
    setIsSigningIn(true)

    if (!supabase) {
      setAuthError('Supabase is not configured. Check the project environment variables.')
      setIsSigningIn(false)
      return
    }

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (error) throw error
      setPassword('')
    } catch (error) {
      console.error('Admin sign-in failed:', error)
      setAuthError('Sign-in failed. Check your email and password, then try again.')
    } finally {
      setIsSigningIn(false)
    }
  }

  async function handleAddProject(event) {
    event.preventDefault()
    setFormError('')
    setAdminError('')
    setSuccessMessage('')
    setIsAddingProject(true)

    try {
      const { error } = await supabase.rpc('admin_add_project', {
        p_title: projectTitle,
        p_subject: projectSubject,
        p_campus: projectCampus,
      })
      if (error) throw error

      setSuccessMessage(`Added "${projectTitle.trim()}".`)
      setProjectTitle('')

      const { data, error: refreshError } = await supabase.rpc('get_admin_vote_counts')
      if (refreshError) {
        console.error('Project was added, but the vote list did not refresh:', refreshError)
        setAdminError('Project added, but the live list could not be refreshed yet.')
      } else {
        setAdminProjects(data ?? [])
      }
    } catch (error) {
      console.error('Failed to add project:', error)
      setFormError(error?.message?.includes('Admin access required')
        ? 'This account does not have admin access.'
        : 'We could not add this project. Check the title and try again.')
    } finally {
      setIsAddingProject(false)
    }
  }

  async function handleAdminSignOut() {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) {
      console.error('Admin sign-out failed:', error)
      setAuthError('We could not sign out. Please try again.')
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="The Benchmark home">
          <img src="/benchmark-logo.webp" alt="The Benchmark" />
        </a>
        {session && (
          <div className="student-menu">
            <span className="student-gr">Admin</span>
            <button type="button" className="sign-out" onClick={handleAdminSignOut}>Sign out</button>
          </div>
        )}
      </header>

      <main className="admin-page">
        {isCheckingSession ? (
          <p className="admin-status">Checking admin session…</p>
        ) : !session ? (
          <section className="login-card admin-login-card">
            <span className="eyebrow"><span className="eyebrow-dot" /> ADMINISTRATION</span>
            <h1>Admin sign in</h1>
            <p className="login-intro">Sign in with an authorized admin account to manage projects and view live votes.</p>
            <form onSubmit={handleAdminSignIn} noValidate>
              <label htmlFor="admin-email">Email</label>
              <input
                className="admin-input"
                id="admin-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
              <label htmlFor="admin-password">Password</label>
              <input
                className="admin-input"
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              {authError && <p className="admin-error" role="alert">{authError}</p>}
              <button className="primary-button admin-submit" type="submit" disabled={isSigningIn}>
                {isSigningIn ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
          </section>
        ) : hasAdminAccess === false ? (
          <section className="admin-panel admin-access-message">
            <h1>Admin access required</h1>
            <p>{adminError}</p>
            <p>Ask a project owner to grant this Supabase account admin access.</p>
          </section>
        ) : hasAdminAccess === null ? (
          <p className="admin-status">{adminError || 'Loading admin tools…'}</p>
        ) : (
          <>
            <div className="admin-heading">
              <div>
                <span className="eyebrow"><span className="eyebrow-dot" /> ADMINISTRATION</span>
                <h1>Project dashboard<span className="heading-period">.</span></h1>
                <p>Vote totals refresh automatically every five seconds.</p>
              </div>
            </div>

            {adminError && <p className="admin-error" role="alert">{adminError}</p>}

            <div className="admin-layout">
              <section className="admin-panel">
                <h2>Add a project</h2>
                <form onSubmit={handleAddProject}>
                  <label htmlFor="project-title">Project title</label>
                  <input
                    className="admin-input"
                    id="project-title"
                    type="text"
                    maxLength={120}
                    value={projectTitle}
                    onChange={(event) => setProjectTitle(event.target.value)}
                    required
                  />
                  <label htmlFor="project-subject">Subject</label>
                  <select
                    className="admin-input"
                    id="project-subject"
                    value={projectSubject}
                    onChange={(event) => setProjectSubject(event.target.value)}
                  >
                    {PROJECT_SUBJECTS.map((subject) => <option key={subject}>{subject}</option>)}
                  </select>
                  <label htmlFor="project-campus">Campus</label>
                  <select
                    className="admin-input"
                    id="project-campus"
                    value={projectCampus}
                    onChange={(event) => setProjectCampus(event.target.value)}
                  >
                    {PROJECT_CAMPUSES.map((campus) => <option key={campus}>{campus}</option>)}
                  </select>
                  {formError && <p className="admin-error" role="alert">{formError}</p>}
                  {successMessage && <p className="admin-success" role="status">{successMessage}</p>}
                  <button className="primary-button admin-submit" type="submit" disabled={isAddingProject}>
                    {isAddingProject ? 'Adding…' : 'Add project'}
                  </button>
                </form>
              </section>

              <section className="admin-panel">
                <div className="admin-votes-heading">
                  <h2>Live votes</h2>
                  <button
                    className="download-button"
                    type="button"
                    onClick={() => downloadVoteSpreadsheet(adminProjects)}
                    disabled={adminProjects.length === 0}
                  >
                    Download Excel sheet
                  </button>
                </div>
                <p className="download-help">Workbook includes all projects and separate sheets for each campus.</p>
                <label className="admin-campus-filter" htmlFor="admin-campus-filter">
                  <span>Filter campus</span>
                  <select
                    id="admin-campus-filter"
                    value={selectedAdminCampus}
                    onChange={(event) => setSelectedAdminCampus(event.target.value)}
                  >
                    <option value="All">All campuses</option>
                    {PROJECT_CAMPUSES.map((campus) => <option key={campus}>{campus}</option>)}
                  </select>
                </label>
                {visibleAdminProjects.length ? (
                  <div className="admin-vote-list">
                    {visibleAdminProjects.map((project) => (
                      <div className="admin-vote-row" key={project.project_slug}>
                        <div>
                          <strong>{project.project_title}</strong>
                          <span>{project.project_subject} · {project.project_campus}</span>
                        </div>
                        <strong className="admin-vote-count">{project.vote_count}</strong>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="admin-status">
                    {adminProjects.length === 0
                      ? 'No projects yet. Add one to get started.'
                      : `No projects for ${selectedAdminCampus}.`}
                  </p>
                )}
              </section>
            </div>
          </>
        )}
      </main>
      <footer className="site-footer">
        <span>© 2026 THE BENCHMARK</span>
        <span>MADE FOR OUR COMMUNITY <span className="footer-heart">♥</span></span>
      </footer>
    </div>
  )
}

function App() {
  return window.location.pathname.replace(/\/+$/, '') === '/admin'
    ? <AdminPage />
    : <VotingApp />
}

export default App
