import { useState } from 'react';
import PropTypes from 'prop-types';

export function SlideReader({ slides }) {
  const [index, setIndex] = useState(0);
  const slide = slides[index];
  if (!slide) return <p>No slides are available.</p>;
  return <div className="lc-slide-reader">
    <div className="lc-reader-toolbar"><span>Slide {index + 1} of {slides.length}</span><div className="lc-actions"><button disabled={index === 0} onClick={() => setIndex(value => value - 1)}>Previous</button><button disabled={index === slides.length - 1} onClick={() => setIndex(value => value + 1)}>Next</button></div></div>
    <article className="lc-slide-page" aria-live="polite"><p className="lc-eyebrow">LINUX FOUNDATIONS</p><h3>{slide.title}</h3>{slide.paragraphs.map((line, lineIndex) => <p key={lineIndex}>{line}</p>)}</article>
    <label className="lc-slide-select">Go to slide <select aria-label="Choose a slide" value={index} onChange={event => setIndex(Number(event.target.value))}>{slides.map((item, itemIndex) => <option key={item.number} value={itemIndex}>{item.number}. {item.title}</option>)}</select></label>
  </div>;
}
SlideReader.propTypes = { slides: PropTypes.array.isRequired };

export default function LinuxMaterialReader({ course, resource, onQuiz }) {
  const week = course.weeks.find(item => item.deck === resource.name);
  if (week) return <SlideReader key={resource.name} slides={week.slides} />;
  if (resource.name.includes('Server_Labs')) return <SlideReader key={resource.name} slides={course.serverLabs} />;
  if (resource.kind === 'sh') return <article className="lc-document-reader"><h3>Health check script</h3><p>Read the sample script below, then practise it on your assigned course VM.</p><pre className="lc-code-reader"><code>{course.healthcheckScript}</code></pre></article>;
  if (resource.name.includes('Weekly_Quizzes')) return <article className="lc-document-reader"><h3>Weekly quiz workbook</h3><p>Review the questions here. Open a weekly quiz to save and submit your answers.</p>{course.weeks.map(item => <section key={item.number} className="lc-reader-section"><h3>Week {item.number}: {item.title}</h3>{item.questions.map(question => <p key={question.id}>{question.id}. {question.prompt}</p>)}<button onClick={() => onQuiz(item.number)}>Open Week {item.number} quiz</button></section>)}</article>;
  return <article className="lc-document-reader"><h3>Student workbook</h3>{course.workbook.map((line, index) => /^(Week \d overview|\d\.\d |Final project checklist|Command reference|Weekly outcomes|How to work)/.test(line) ? <h4 key={index}>{line}</h4> : line.startsWith('My explanation:') || line.startsWith('Student name:') ? null : <p key={index}>{line || '\u00a0'}</p>)}</article>;
}
LinuxMaterialReader.propTypes = { course: PropTypes.object.isRequired, resource: PropTypes.object.isRequired, onQuiz: PropTypes.func.isRequired };
