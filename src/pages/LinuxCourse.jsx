import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, Download, Moon, Sun, Terminal, ArrowRight } from 'lucide-react';
import { cookieAuthApi } from '../lib/cookieAuth';
import { useStateContext } from '../context/ContextProvider';
import './LinuxCourse.css';

export default function LinuxCourse() {
  const { user } = useStateContext();
  const [params, setParams] = useSearchParams();
  const view = ['overview', 'lessons', 'quizzes', 'resources', 'capstone'].includes(params.get('view')) ? params.get('view') : 'overview';
  const weekNumber = Math.min(5, Math.max(1, Math.floor(Number(params.get('week'))) || 1));
  const [data, setData] = useState(null), [progress, setProgress] = useState({ completedLabs: [], notes: {} });
  const [drafts, setDrafts] = useState({}), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [dark, setDark] = useState(() => { try { return localStorage.getItem('to_2026_portal_theme') === 'dark'; } catch { return false; } });
  const [reload, setReload] = useState(0);
  useEffect(() => { try { localStorage.setItem('to_2026_portal_theme', dark ? 'dark' : 'light'); } catch { /* Storage unavailable. */ } }, [dark]);
  useEffect(() => {
    let active = true; setData(null); setError(''); setNotice(''); setDrafts({});
    cookieAuthApi.get('/api/linux-course').then(({ data: result }) => {
      if (!active) return; setData(result); setProgress(result.progress);
      setDrafts(Object.fromEntries(result.quizzes.map(quiz => [quiz.week, quiz.answers])));
    }).catch(err => { if (active) setError(err.response?.data?.message || 'Unable to load your Linux course.'); });
    return () => { active = false; };
  }, [user?.email, reload]);
  function navigate(next, week = weekNumber) { setParams({ view: next, week: String(week) }); setNotice(''); }
  async function saveProgress(next = progress) {
    setBusy(true); setError(''); setNotice('');
    try { const { data: saved } = await cookieAuthApi.put('/api/linux-course/progress', { completedLabs: next.completedLabs, notes: next.notes }); setProgress(saved); setNotice('Progress and notes saved to your account.'); }
    catch (err) { setError(err.response?.data?.message || 'Unable to save. Your changes remain on this page; retry before leaving.'); }
    finally { setBusy(false); }
  }
  async function saveQuiz(submit = false) {
    setBusy(true); setError(''); setNotice('');
    try {
      const answers = drafts[weekNumber] || Array(10).fill('');
      const endpoint = `/api/linux-course/weeks/${weekNumber}/quiz${submit ? '/submit' : ''}`;
      const { data: quiz } = await cookieAuthApi[submit ? 'post' : 'put'](endpoint, { answers });
      setData(old => ({ ...old, quizzes: [...old.quizzes.filter(item => item.week !== weekNumber), quiz] }));
      setNotice(submit ? 'Quiz submitted for instructor marking. Your answers are now read-only.' : 'Quiz draft saved to your account.');
    } catch (err) { setError(err.response?.data?.message || 'Unable to save the quiz. Please retry.'); }
    finally { setBusy(false); }
  }
  async function download(resource) {
    setBusy(true); setError('');
    try {
      const { data: blob } = await cookieAuthApi.get(`/api/linux-course/resources/${encodeURIComponent(resource.name)}`, { responseType: 'blob' });
      const url = URL.createObjectURL(blob), link = document.createElement('a'); link.href = url; link.download = resource.name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { setError('Unable to download this resource. Please retry.'); } finally { setBusy(false); }
  }
  const course = data?.course, week = course?.weeks.find(item => item.number === weekNumber);
  const quiz = data?.quizzes.find(item => item.week === weekNumber), locked = quiz && quiz.status !== 'draft';
  const answers = drafts[weekNumber] || Array(10).fill('');
  return <main className="linux-course-page" data-theme={dark ? 'dark' : 'light'}>
    <div className="lc-container">
      <header className="lc-header"><div className="lc-brand"><span className="lc-icon"><Terminal size={22} /></span><div><strong>T.O Analytics</strong><p>Student learning campus</p></div></div><div className="lc-actions"><Link to="/dashboard">My courses</Link><button onClick={() => setDark(value => !value)} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button></div></header>
      {error && <div className="lc-error" role="alert">{error}{!data && <button onClick={() => setReload(value => value + 1)}>Retry</button>}</div>}
      {notice && <p className="lc-notice" role="status">{notice}</p>}
      {!data ? !error && <p role="status">Loading your Linux classroom...</p> : <div className="lc-layout">
        <aside className="lc-sidebar lc-card"><div className="lc-sidebar-intro"><BookOpen size={22} /><p className="lc-eyebrow">LEARNING SPACE</p><h2>Your Linux journey</h2><p>Five weeks of practical learning</p></div><nav className="lc-tabs" aria-label="Linux classroom sections">{[['overview','Overview'],['lessons','Weekly lessons'],['quizzes','Weekly quizzes'],['resources','Materials'],['capstone','Final project']].map(([id,label]) => <button key={id} onClick={() => navigate(id)} aria-current={view === id ? 'page' : undefined}>{label}</button>)}</nav><div className="lc-sidebar-progress"><strong>Your progress</strong><p>{progress.completedLabs.length * 5}%</p><progress value={progress.completedLabs.length} max={20} aria-label="Completed Linux labs" /><p>{progress.completedLabs.length} of 20 labs completed</p></div></aside>
        <div className="lc-main">
        <section className="lc-hero"><div><p className="lc-eyebrow">LINUX FOUNDATIONS / FIVE-WEEK COURSE</p><h1>Your first Linux server.</h1><p>Build confidence with Ubuntu, practise real server skills, and prove what you know.</p><div className="lc-actions"><button onClick={() => navigate('lessons', 1)}>Start learning <ArrowRight size={16} /></button><Link to="/linux-lab">Open Linux Lab <Terminal size={16} /></Link></div></div><div className="lc-stats"><strong>{progress.completedLabs.length}<span>/ 20 labs completed</span></strong><strong>{data.quizzes.filter(item => item.status !== 'draft').length}<span>/ 5 quizzes submitted</span></strong></div></section>
        
        {view === 'overview' && <>
          <div className="lc-section-title"><p className="lc-eyebrow">YOUR LEARNING PATH</p><h2>Five weeks. Practical skills at every step.</h2><p>Three hours of class each week, plus independent practice. Each week includes four labs and a ten-question written quiz.</p></div>
          <div className="lc-week-grid">{course.weeks.map(item => <article className="lc-card" key={item.number}><span className="lc-badge">Week {item.number}</span><h3>{item.title}</h3><p>{item.outcome}</p><p>{progress.completedLabs.filter(id => id.startsWith(`${item.number}.`)).length} / 4 labs completed</p><button className="lc-primary" onClick={() => navigate('lessons', item.number)}>Open week <ArrowRight size={15} /></button></article>)}</div>
          <section className="lc-card lc-requirements"><h2>Prepare your lab environment</h2><p>The complete course uses an assigned Ubuntu Server 24.04 LTS VM with SSH, approved sudo access, systemd, networking, nginx, and cron. Keep the same VM across all five weeks.</p><p>The browser Linux Lab is useful for terminal practice. Its simulator and isolated shell have limits; administration, service, network, and scheduled-job exercises require your course VM.</p><p>Suggested grading: weekly labs and assignments 40%, weekly quizzes 20%, final project 40%. Course completion is confirmed by your instructor.</p></section>
        </>}
        {(view === 'lessons' || view === 'quizzes') && <nav className="lc-week-tabs" aria-label="Choose course week">{course.weeks.map(item => <button key={item.number} disabled={busy} onClick={() => navigate(view, item.number)} aria-current={weekNumber === item.number ? 'page' : undefined}>Week {item.number}</button>)}</nav>}
        {view === 'lessons' && week && <>
          <div className="lc-section-title"><p className="lc-eyebrow">WEEK {weekNumber}</p><h2>{week.title}</h2><p>{week.outcome}</p></div>
          <section className="lc-card"><h3>Weekly plan and independent assignment</h3>{week.overview.map((line,index) => <p key={index}>{line}</p>)}</section>
          <section className="lc-card"><div className="lc-card-heading"><h3>Teaching slides</h3><button disabled={busy} onClick={() => download(course.resources.find(item => item.name === week.deck))}><Download size={15} /> PowerPoint</button></div><p>Read the slide content below or download the original illustrated deck.</p><div className="lc-slides">{week.slides.map(slide => <details key={slide.number}><summary>{slide.number}. {slide.title}</summary>{slide.paragraphs.map((line,index) => <p key={index}>{line}</p>)}</details>)}</div></section>
          {week.labs.map(lab => <article className="lc-card" key={lab.id}><div className="lc-card-heading"><h3>{lab.title}</h3><label className="lc-complete"><input type="checkbox" checked={progress.completedLabs.includes(lab.id)} disabled={busy} onChange={event => { const next = { ...progress, completedLabs: event.target.checked ? [...progress.completedLabs, lab.id] : progress.completedLabs.filter(id => id !== lab.id) }; saveProgress(next); }} /> Completed</label></div><div className="lc-lab-content">{lab.content.map((line,index) => ['Commands','Expected result and evidence','Troubleshooting','Example crontab entry','Script contents'].includes(line) ? <h4 key={index}>{line}</h4> : <p key={index}>{line || '\u00a0'}</p>)}</div></article>)}
          <section className="lc-card"><label htmlFor="linux-week-notes"><h3>Your Week {weekNumber} notes</h3></label><textarea id="linux-week-notes" maxLength={5000} value={progress.notes[weekNumber] || ''} disabled={busy} onChange={event => setProgress(old => ({ ...old, notes: { ...old.notes, [weekNumber]: event.target.value } }))} placeholder="Record observations, errors, and what you learned." /><div className="lc-actions"><button className="lc-primary" disabled={busy} onClick={() => saveProgress()}>Save notes</button><button onClick={() => navigate('quizzes')}>Take this week's quiz</button></div></section>
        </>}
        {view === 'quizzes' && week && <section className="lc-card"><div className="lc-section-title"><p className="lc-eyebrow">WEEK {weekNumber} WRITTEN QUIZ</p><h2>{week.title}</h2><p>10 questions / 20 points. Suggested time: 20 minutes. Use your own words. Each answer earns 0, 1, or 2 points when marked by your instructor.</p><p>Save your draft before leaving this page. Submitting locks your answers for instructor review.</p></div>
          <p className="lc-badge">{quiz?.status === 'graded' ? `Marked: ${quiz.marks.reduce((sum,mark) => sum+mark,0)} / 20` : locked ? 'Submitted / awaiting instructor marking' : 'Draft / not submitted'}</p>
          {week.questions.map((question,index) => <div className="lc-question" key={question.id}><label htmlFor={`linux-answer-${question.id}`}><strong>{question.id}. {question.prompt}</strong></label><textarea id={`linux-answer-${question.id}`} value={answers[index] || ''} disabled={busy || locked} maxLength={4000} onChange={event => setDrafts(old => { const next = [...(old[weekNumber] || Array(10).fill(''))]; next[index] = event.target.value; return { ...old, [weekNumber]: next }; })} />{quiz?.status === 'graded' && <p>{quiz.marks[index]} / 2 points</p>}</div>)}
          {quiz?.feedback && <aside className="lc-notice"><strong>Instructor feedback</strong><p>{quiz.feedback}</p></aside>}
          {!locked && <div className="lc-actions"><button disabled={busy} onClick={() => saveQuiz()}>Save draft</button><button className="lc-primary" disabled={busy || answers.some(answer => !answer.trim())} onClick={() => saveQuiz(true)}>{busy ? 'Saving...' : 'Submit for marking'}</button></div>}
        </section>}
        {view === 'resources' && <><div className="lc-section-title"><p className="lc-eyebrow">COURSE MATERIALS</p><h2>Your Linux resource library</h2><p>Original teaching decks, student workbook, weekly quizzes, and the sample script.</p></div><div className="lc-week-grid">{course.resources.map(resource => <article className="lc-card" key={resource.name}><BookOpen size={22} /><h3>{resource.label}</h3><p>{resource.kind.toUpperCase()} download</p><button disabled={busy} onClick={() => download(resource)}><Download size={15} /> Download</button></article>)}</div><section className="lc-card"><h3>Server lab demonstrations</h3>{course.serverLabs.map(slide => <details key={slide.number}><summary>{slide.number}. {slide.title}</summary>{slide.paragraphs.map((line,index) => <p key={index}>{line}</p>)}</details>)}</section></>}
        {view === 'capstone' && <section className="lc-card"><p className="lc-eyebrow">FINAL PROJECT</p><h2>Demonstrate a working training server</h2>{course.capstone.map((line,index) => <p className="lc-capstone-item" key={index}>{line}</p>)}<div className="lc-actions"><button onClick={() => navigate('lessons', 5)}>Review Week 5</button><Link to="/linux-lab">Open Linux Lab</Link></div></section>}
      </div></div>}
    </div>
  </main>;
}
