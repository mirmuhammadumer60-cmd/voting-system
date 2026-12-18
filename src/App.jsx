import { useState } from 'react'
import { supabase } from './lib/supabase'
import './App.css'

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 36 36" fill="none">
        <path d="M18 3.5 31 10v16L18 32.5 5 26V10L18 3.5Z" fill="currentColor" />
        <path d="M12 13.2h12M12 18h12M12 22.8h7" stroke="white" strokeWidth="2.3" strokeLinecap="round" />
      </svg>
    </span>
  )
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M4.2 10h11.6m-4.8-4.8 4.8 4.8-4.8 4.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function App() {
  const [studentGr, setStudentGr] = useState('')
  const [activeGr, setActiveGr] = useState('')
  const [page, setPage] = useState('login')
  const [projects, setProjects] = useState([])
  const [selectedProjects, setSelectedProjects] = useState([])
  const [loginError, setLoginError] = useState('')
  const [voteError, setVoteError] = useState('')
  const [isLoadingProjects, setIsLoadingProjects] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleLogin(event) {
    event.preventDefault()
    const grNumber = studentGr.trim().toUpperCase()

    if (!grNumber) {
      setLoginError('Please enter your GR number to continue.')
      return
    }

    setLoginError('')
    setIsLoadingProjects(true)

    if (!supabase) {
      setLoginError('Supabase is not configured. Check the project environment variables.')
      setIsLoadingProjects(false)
      return
    }

    try {
      const { data, error } = await supabase
        .from('projects')
        .select('slug, title, description, category, team, emoji, color, initials')
        .eq('is_active', true)
        .order('display_order')

      if (error) throw error
      if (!data?.length) {
        setLoginError('No projects are available yet. Please ask a teacher for help.')
        return
      }

      setProjects(data)
      setActiveGr(grNumber)
      setPage('projects')
    } catch (error) {
      console.error('Failed to load projects from Supabase:', error)
      setLoginError('We could not load the projects. Please try again or ask a teacher for help.')
    } finally {
      setIsLoadingProjects(false)
    }
  }

  function toggleProject(projectId) {
    setVoteError('')
    setSelectedProjects((current) => {
      if (current.includes(projectId)) {
        return current.filter((id) => id !== projectId)
      }
      if (current.length >= 3) return current
      return [...current, projectId]
    })
  }

  async function submitVote() {
    if (!supabase || selectedProjects.length === 0) return

    setVoteError('')
    setIsSubmitting(true)

    try {
      const { error } = await supabase.rpc('submit_vote', {
        p_gr_number: activeGr,
        p_project_slugs: selectedProjects,
      })

      if (error) throw error
      setPage('complete')
    } catch (error) {
      console.error('Failed to submit student vote:', error)
      const message = error?.message ?? ''

      if (message.includes('already voted')) {
        setVoteError('A vote has already been submitted for this GR number.')
      } else if (message.includes('not on the voter list')) {
        setVoteError('This GR number is not on the voter list. Please ask a teacher for help.')
      } else {
        setVoteError('We could not record your vote. Please try again or ask a teacher for help.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  function signOut() {
    setPage('login')
    setStudentGr('')
    setActiveGr('')
    setSelectedProjects([])
    setVoteError('')
    setLoginError('')
    setProjects([])
  }

  const selectedProjectDetails = projects.filter((project) =>
    selectedProjects.includes(project.slug),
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
          aria-label="Benchmark School home"
        >
          <BrandMark />
          <span className="brand-copy">
            <strong>BENCHMARK</strong>
            <span>INTERNATIONAL SCHOOL</span>
          </span>
        </a>
        {page === 'login' ? (
          <span className="topbar-note">Student project showcase</span>
        ) : (
          <div className="student-menu">
            <span className="student-avatar">{activeGr.slice(0, 2).toUpperCase()}</span>
            <span className="student-gr">GR No. {activeGr}</span>
            <button type="button" className="sign-out" onClick={signOut}>
              Sign out
            </button>
          </div>
        )}
      </header>

      {page === 'login' && (
        <main className="login-layout">
          <section className="welcome-panel">
            <div className="welcome-copy">
              <span className="eyebrow"><span className="eyebrow-dot" /> BENCHMARK IDEAS</span>
              <h1>Big ideas.<br />Bright futures.</h1>
              <p>
                Our students have been creating, building, and imagining.
                Now it&apos;s your turn to help choose what comes next.
              </p>
              <div className="welcome-foot">
                <span className="vote-stamp" aria-hidden="true">
                  <svg viewBox="0 0 48 48" fill="none">
                    <path d="M24 5v38M5 24h38M10.6 10.6l26.8 26.8m0-26.8L10.6 37.4" stroke="currentColor" strokeWidth="1.5" />
                    <circle cx="24" cy="24" r="13" fill="currentColor" />
                    <path d="m18.5 24 3.6 3.6 7.8-8" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span>Every student voice<br />makes a difference.</span>
              </div>
            </div>
            <div className="showcase-art" aria-hidden="true">
              <div className="art-sun" />
              <div className="art-orbit orbit-one" />
              <div className="art-orbit orbit-two" />
              <div className="art-card art-card-one"><span>💡</span><i /></div>
              <div className="art-card art-card-two"><span>🌿</span><i /></div>
              <div className="art-card art-card-three"><span>🪄</span><i /></div>
              <div className="art-star star-one">✳</div>
              <div className="art-star star-two">✦</div>
              <div className="art-star star-three">✳</div>
              <div className="art-caption">Ideas grow here.</div>
            </div>
            <span className="panel-bottom-note">CURIOUS MINDS. KIND HEARTS. BOLD IDEAS.</span>
          </section>

          <section className="login-panel">
            <div className="login-card">
              <div className="mobile-mark"><BrandMark /></div>
              <span className="form-step">STUDENT ACCESS <span>01 / 02</span></span>
              <h2>Welcome, voter!</h2>
              <p className="login-intro">Enter your student GR number to explore this year&apos;s projects.</p>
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
                <button className="primary-button login-button" type="submit" disabled={isLoadingProjects}>
                  {isLoadingProjects ? 'Loading projects…' : 'Continue to voting'} {!isLoadingProjects && <ArrowIcon />}
                </button>
              </form>
              <div className="privacy-note">
                <svg viewBox="0 0 18 18" fill="none" aria-hidden="true">
                  <rect x="3.2" y="7.5" width="11.6" height="8" rx="1.7" stroke="currentColor" strokeWidth="1.4" />
                  <path d="M5.5 7.5V5.3a3.5 3.5 0 0 1 7 0v2.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
                Your GR number is checked against the school voter list.
              </div>
            </div>
            <span className="login-footer">NEED HELP? <a href="mailto:school@benchmark.edu">ASK YOUR TEACHER</a></span>
          </section>
        </main>
      )}

      {page === 'projects' && (
        <main className="voting-page">
          <div className="voting-heading">
            <div>
              <span className="eyebrow"><span className="eyebrow-dot" /> STUDENT PROJECT SHOWCASE</span>
              <h1>Choose your favourites<span className="heading-period">.</span></h1>
              <p>Explore the projects and vote for up to three ideas you&apos;d love to see grow.</p>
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
            Choose up to 3 projects. Your ballot is checked and recorded when you submit.
          </div>

          <div className="projects-grid">
            {projects.map((project, index) => {
              const isSelected = selectedProjects.includes(project.slug)
              const isDisabled = selectedProjects.length === 3 && !isSelected

              return (
                <button
                  type="button"
                  className={`project-card ${isSelected ? 'selected' : ''} ${isDisabled ? 'at-limit' : ''}`}
                  key={project.slug}
                  onClick={() => toggleProject(project.slug)}
                  aria-pressed={isSelected}
                  disabled={isDisabled}
                  aria-label={`${isSelected ? 'Remove vote for' : 'Vote for'} ${project.title}`}
                >
                  <div className={`project-art ${project.color}`}>
                    <span className="project-number">0{index + 1}</span>
                    <span className="project-emoji" aria-hidden="true">{project.emoji}</span>
                    <span className="art-sparkle sparkle-a" aria-hidden="true">✦</span>
                    <span className="art-sparkle sparkle-b" aria-hidden="true">✳</span>
                    <span className={`selection-check ${isSelected ? 'checked' : ''}`} aria-hidden="true">
                      {isSelected && <svg viewBox="0 0 16 16" fill="none"><path d="m3.3 8.2 3 3 6.5-6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                    </span>
                  </div>
                  <div className="project-content">
                    <div className="project-meta"><span>{project.category}</span><span>{project.team}</span></div>
                    <h2>{project.title}</h2>
                    <p>{project.description}</p>
                    <div className="project-action">
                      <span className="team-avatar">{project.initials}</span>
                      <span>{isSelected ? 'Added to your votes' : isDisabled ? 'Vote limit reached' : 'Select this project'}</span>
                      <span className={`action-indicator ${isSelected ? 'active' : ''}`} aria-hidden="true">{isSelected ? '✓' : '+'}</span>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>

          {voteError && <p className="vote-error" role="alert">{voteError}</p>}

          <div className="submit-bar">
            <div className="submit-copy">
              <span className="submit-icon" aria-hidden="true">✳</span>
              <span><strong>Your voice matters.</strong><small>Select at least one project to submit your vote.</small></span>
            </div>
            <button
              type="button"
              className="primary-button submit-button"
              disabled={selectedProjects.length === 0 || isSubmitting}
              onClick={submitVote}
            >
              {isSubmitting ? 'Submitting…' : 'Submit my vote'} <ArrowIcon />
            </button>
          </div>
        </main>
      )}

      {page === 'complete' && (
        <main className="complete-page">
          <div className="complete-card">
            <div className="complete-icon" aria-hidden="true">
              <svg viewBox="0 0 64 64" fill="none">
                <circle cx="32" cy="32" r="30" fill="#E9F5EC" />
                <path d="m19 32.5 8.5 8.5L46 22.5" stroke="#34744B" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span className="eyebrow"><span className="eyebrow-dot" /> VOTE COMPLETE</span>
            <h1>Thanks for making<br />your voice heard<span className="heading-period">.</span></h1>
            <p>Your vote has been recorded for the Benchmark student project showcase.</p>
            <div className="submitted-projects">
              <span className="submitted-label">YOUR {selectedProjectDetails.length === 1 ? 'PICK' : 'PICKS'}</span>
              {selectedProjectDetails.map((project) => (
                <div className="submitted-project" key={project.slug}>
                  <span className={`submitted-emoji ${project.color}`} aria-hidden="true">{project.emoji}</span>
                  <strong>{project.title}</strong>
                  <span className="submitted-check" aria-hidden="true">✓</span>
                </div>
              ))}
            </div>
            <div className="completion-note">
              <span aria-hidden="true">✳</span>
              You&apos;re helping shape what our school builds next.
            </div>
            <button type="button" className="text-button" onClick={signOut}>Finish and sign out <ArrowIcon /></button>
          </div>
        </main>
      )}

      <footer className="site-footer">
        <span>© 2026 BENCHMARK INTERNATIONAL SCHOOL</span>
        <span>MADE FOR OUR COMMUNITY <span className="footer-heart">♥</span></span>
      </footer>
    </div>
  )
}

export default App
