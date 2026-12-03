import { useEffect, useState } from 'react';
import { cookieAuthApi } from '../lib/cookieAuth';
import './LinuxCourse.css';

export default function LinuxQuizReview() {
  const [data, setData] = useState(null), [selectedId, setSelectedId] = useState('');
  const [marks, setMarks] = useState(Array(10).fill(0)), [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    cookieAuthApi.get('/api/linux-course/admin/submissions').then(({ data: result }) => { if (active) { setData(result); setError(''); } }).catch(err => { if (active) setError(err.response?.data?.message || 'Unable to load Linux quizzes.'); });
    return () => { active = false; };
  }, [reload]);
  const submission = data?.submissions.find(item => item._id === selectedId);
  const week = data?.weeks.find(item => item.number === submission?.week);
  function select(item) { setSelectedId(item._id); setMarks(item.marks?.length === 10 ? item.marks : Array(10).fill(0)); setFeedback(item.feedback || ''); setNotice(''); }
  async function save() {
    setBusy(true); setError(''); setNotice('');
    try {
      const { data: graded } = await cookieAuthApi.put(`/api/linux-course/admin/submissions/${selectedId}`, { marks, feedback });
      setData(old => ({ ...old, submissions: old.submissions.map(item => item._id === graded._id ? graded : item) })); setNotice('Marks saved. The student can view their result and feedback.');
    } catch (err) { setError(err.response?.data?.message || 'Unable to save marks.'); } finally { setBusy(false); }
  }
  return <main className="linux-course-page"><div className="lc-container"><header className="lc-header"><div><p className="lc-eyebrow">INSTRUCTOR WORKSPACE</p><h1>Linux quiz marking</h1><p>Each answer earns 0, 1, or 2 points. Accept correct equivalent commands and explanations.</p></div><button disabled={busy} onClick={() => setReload(value => value + 1)}>Refresh</button></header>
    {error && <p className="lc-error" role="alert">{error}</p>}{notice && <p className="lc-notice" role="status">{notice}</p>}
    {!data && !error && <p role="status">Loading submissions...</p>}
    {data && <div className="lc-layout"><aside className="lc-card"><h2>Submissions</h2><p>Latest 200 submissions</p><nav className="lc-tabs" aria-label="Select Linux quiz submission">{data.submissions.map(item => <button key={item._id} disabled={busy} onClick={() => select(item)} aria-current={selectedId === item._id ? 'page' : undefined}><span style={{ overflowWrap: 'anywhere' }}>{item.email}<br />Week {item.week} / {item.status}</span></button>)}</nav>{!data.submissions.length && <p>No quizzes submitted yet.</p>}</aside><section className="lc-card">{!submission ? <p>Select a submission to mark it.</p> : <><h2>{submission.email}</h2><p>Week {submission.week}: {week.title}</p><p>Submitted {new Date(submission.submittedAt).toLocaleString()}</p>{week.questions.map((question,index) => <article key={question.id} className="lc-question"><h3>{question.id}. {question.prompt}</h3><p style={{ whiteSpace: 'pre-wrap' }}>{submission.answers[index]}</p><details><summary>Instructor answer reference</summary><p>{week.keys[index]}</p></details><label>Points <select disabled={busy} value={marks[index]} onChange={event => setMarks(old => old.map((mark,i) => i === index ? Number(event.target.value) : mark))}>{[0,1,2].map(mark => <option key={mark} value={mark}>{mark} / 2</option>)}</select></label></article>)}<h3>Total: {marks.reduce((sum,mark) => sum+mark,0)} / 20</h3><label htmlFor="linux-quiz-feedback">Instructor feedback</label><textarea id="linux-quiz-feedback" value={feedback} maxLength={5000} disabled={busy} onChange={event => setFeedback(event.target.value)} /><button className="lc-primary" disabled={busy} onClick={save}>{busy ? 'Saving...' : 'Save marks and feedback'}</button></>}</section></div>}
  </div></main>;
}
