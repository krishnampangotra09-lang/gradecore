import { useState } from 'react';
import './landing.css';

const stats = [
  { value: '60', label: 'students in the roster' },
  { value: '02', label: 'dedicated portals' },
  { value: '04', label: 'learning areas' },
];

function Brand() {
  return <a className="landing-brand" href="#home" aria-label="Melbourne University GradeCore home">
    <span className="landing-brand-mark">M</span><span><b>MELBOURNE</b><small>UNIVERSITY</small></span><i /> <span className="landing-brand-product">GradeCore</span>
  </a>;
}

export default function LandingPage({ onLogin }) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const moveArt = event => {
    if (event.pointerType === 'touch') return;
    const rect = event.currentTarget.getBoundingClientRect();
    setTilt({ x: ((event.clientY - rect.top) / rect.height - 0.5) * -10, y: ((event.clientX - rect.left) / rect.width - 0.5) * 12 });
  };

  return <main className="landing-page" id="home" style={{ '--mouse-x': `${tilt.y}deg`, '--mouse-y': `${tilt.x}deg`, '--grade-mouse-x': `${tilt.y * -.24}deg`, '--grade-mouse-y': `${tilt.x * .28}deg`, '--total-mouse-x': `${tilt.y * .3}deg`, '--total-mouse-y': `${tilt.x * -.25}deg` }}>
    <header className="landing-nav"><Brand/><nav aria-label="Landing page navigation"><button className="landing-login faculty" onClick={()=>onLogin('teacher')}>Faculty login <span>↗</span></button><button className="landing-login student" onClick={()=>onLogin('student')}>Student login <span>↗</span></button></nav></header>

    <section className="landing-hero">
      <div className="landing-hero-copy"><div className="landing-eyebrow"><span/> A UNIVERSITY FOR EVERY NEXT STEP</div>
        <h1>Progress has a<br/><em>new perspective.</em></h1>
        <p>Melbourne University brings learning, faculty guidance, and student services together—so every learner can see where they are and what comes next.</p>
        <div className="landing-actions"><button className="landing-primary" onClick={()=>onLogin('student')}>Student portal <span>↗</span></button><button className="landing-tertiary" onClick={()=>onLogin('teacher')}>Faculty portal <span>↗</span></button></div>
        <div className="landing-hero-note"><span className="landing-note-rule"/><span>Four subjects. One picture of progress.</span></div>
      </div>

      <div className="landing-hero-visual" onPointerMove={moveArt} onPointerLeave={() => setTilt({ x: 0, y: 0 })} aria-label="Interactive 3D GradeCore academic progress illustration" role="img">
        <div className="hero-visual-halo"/><div className="hero-visual-grid"/>
        <div className="hero-orbital orbital-one"/><div className="hero-orbital orbital-two"/><div className="hero-orbital orbital-three"/>
        <div className="hero-sphere"><span className="sphere-glint"/><span className="sphere-letter">M</span><span className="sphere-label">LEARN<br/>GROW<br/>SHINE</span></div>
        <div className="float-panel float-panel-grade"><div className="float-panel-top"><span className="float-avatar">AS</span><span><b>Aarav Sharma</b><small>Semester overview</small></span><i>↗</i></div><div className="mini-grade-row"><span>Maths</span><b>94</b><i style={{ '--fill': '94%' }}/></div><div className="mini-grade-row"><span>Science</span><b>88</b><i style={{ '--fill': '88%' }}/></div><div className="mini-grade-row"><span>English</span><b>96</b><i style={{ '--fill': '96%' }}/></div><div className="mini-grade-row"><span>History</span><b>91</b><i style={{ '--fill': '91%' }}/></div></div>
        <div className="float-panel float-panel-total"><span className="total-label">OVERALL MARK</span><div><b>92</b><span>%</span><i className="total-grade">A</i></div><small>Automatically brought together</small></div>
        <span className="visual-coordinate coordinate-top">12° 582 N</span><span className="visual-coordinate coordinate-bottom">ACADEMIC YEAR · 2026—27</span>
      </div>
    </section>

    <section className="landing-stat-strip" aria-label="GradeCore at a glance">{stats.map((item,index)=><div className="landing-stat" key={item.label}><span className="landing-stat-number">{item.value}</span><span>{item.label}</span>{index<stats.length-1&&<i/>}</div>)}</section>

    <section className="college-highlights" id="academics" aria-hidden="true">
      <div className="college-highlights-heading"><div><span className="landing-eyebrow"><span/> THE MELBOURNE EXPERIENCE</span><h2>A place to learn.<br/><em>A community to grow.</em></h2></div><p>Explore the tools that connect learning, faculty guidance, and student support throughout the academic journey.</p></div>
      <div className="college-highlight-grid">
        <article className="college-highlight-card"><span className="college-highlight-index">01 / ACADEMICS</span><span className="college-highlight-icon">▤</span><h3>Make progress visible</h3><p>Review subject marks, semester performance, and grade updates in one clear academic workspace.</p><button onClick={()=>onLogin('teacher')}>Faculty workspace <span>↗</span></button></article>
        <article className="college-highlight-card" id="campus-life"><span className="college-highlight-index">02 / STUDENT LIFE</span><span className="college-highlight-icon">3</span><h3>Keep campus life in reach</h3><p>Check your fee summary, submit leave requests, and follow their review status from your student hub.</p><button onClick={()=>onLogin('student')}>Student hub <span>↗</span></button></article>
        <article className="college-highlight-card"><span className="college-highlight-index">03 / YOUR NEXT STEP</span><span className="college-highlight-icon">↗</span><h3>Stay connected</h3><p>Send academic requests and feedback, then return to your portal to see the latest saved updates.</p><button onClick={()=>onLogin('student')}>Explore student services <span>↗</span></button></article>
      </div>
    </section>

    <section className="depth-experience" id="experience" aria-hidden="true">
      <div className="depth-sticky"><div className="depth-sticky-inner"><div className="depth-scene-backdrop"/><div className="depth-layer depth-layer-back"><span>01</span><b>LEARN</b><i/></div><div className="depth-layer depth-layer-mid"><span>02</span><b>UNDERSTAND</b><i/></div><div className="depth-layer depth-layer-front"><span>03</span><b>GROW</b><div className="depth-mark"><span>M</span></div></div><div className="depth-scene-caption"><span>GRADECORE / MELBOURNE</span><b>Learning, seen in full.</b></div></div></div>
      <div className="depth-chapters"><article className="depth-chapter" data-depth-step="0"><span className="chapter-index">01 <i/> A FULLER PICTURE</span><h2>See more than<br/>a single score.</h2><p>Bring every subject together in one clear view. Understand how each mark contributes to a student’s overall progress.</p><a href="#marks">Explore the gradebook <span>↗</span></a></article><article className="depth-chapter" data-depth-step="1"><span className="chapter-index">02 <i/> THE DETAILS MATTER</span><h2>Make every mark<br/>count.</h2><p>Record marks as they happen. GradeCore saves each update and recalculates the total, percentage, and grade automatically.</p><a href="#marks">See how it works <span>↓</span></a></article><article className="depth-chapter" data-depth-step="2"><span className="chapter-index">03 <i/> READY WHEN YOU ARE</span><h2>Notice the next<br/>small step.</h2><p>Quickly spot where a student is thriving and where a little extra guidance could make all the difference.</p><button onClick={onLogin}>Open the faculty portal <span>↗</span></button></article></div>
    </section>

    <section className="marks-section" id="marks" aria-hidden="true"><div className="marks-copy"><div className="landing-eyebrow"><span/> GOOD MARKS TELL A STORY</div><h2>From four subjects<br/>to <em>one whole.</em></h2><p>Mathematics, Science, English, and History each add a chapter. GradeCore brings them together into an overall mark you can understand at a glance.</p><button className="landing-dark-button" onClick={onLogin}>Enter the faculty portal <span>↗</span></button><div className="formula-note"><span>THE OVERALL</span><b>Subject marks <i>→</i> Total <i>→</i> Percentage &amp; grade</b></div></div>
      <div className="marks-model" aria-label="Four subject marks combine into an overall grade"><div className="marks-model-orbit orbit-a"/><div className="marks-model-orbit orbit-b"/><div className="marks-core"><span>OVERALL</span><b>92<small>%</small></b><i>A GRADE</i></div><div className="subject-node node-math"><span>∑</span><b>Mathematics</b><small>94 / 100</small></div><div className="subject-node node-science"><span>◌</span><b>Science</b><small>88 / 100</small></div><div className="subject-node node-english"><span>✦</span><b>English</b><small>96 / 100</small></div><div className="subject-node node-history"><span>◷</span><b>History</b><small>91 / 100</small></div></div>
    </section>

    <section className="landing-cta" aria-hidden="true"><div className="cta-orbit cta-orbit-one"/><div className="cta-orbit cta-orbit-two"/><div className="landing-eyebrow"><span/> YOUR NEXT CHAPTER STARTS HERE</div><h2>Every learner has<br/>more to <em>become.</em></h2><p>Choose your portal and take the next step.</p><div className="landing-cta-actions"><button className="landing-primary landing-cta-button" onClick={()=>onLogin('student')}>Student portal <span>↗</span></button><button className="landing-cta-faculty" onClick={()=>onLogin('teacher')}>Faculty portal <span>↗</span></button></div><span className="cta-university">MELBOURNE UNIVERSITY · LEARN · GROW · SHINE</span></section>

    <footer className="landing-footer" aria-hidden="true"><Brand/><span>MELBOURNE UNIVERSITY · LEARNING WITH PURPOSE</span><div><button onClick={()=>onLogin('teacher')}>Faculty login ↗</button><button onClick={()=>onLogin('student')}>Student login ↗</button></div></footer>
  </main>;
}
