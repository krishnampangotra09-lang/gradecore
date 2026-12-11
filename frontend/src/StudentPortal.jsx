import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api.js';
import './student-portal.css';

const quizQuestions = [
  { question:'What is 25% of 240?', answers:['40','60','80'], correct:1 },
  { question:'Which planet is known as the Red Planet?', answers:['Mars','Venus','Jupiter'], correct:0 },
  { question:'What is the chemical formula for water?', answers:['CO₂','H₂O','O₂'], correct:1 },
  { question:'Which number is a prime number?', answers:['21','27','29'], correct:2 },
  { question:'What does a plant absorb from the atmosphere?', answers:['Oxygen','Carbon dioxide','Nitrogen'], correct:1 },
];
const serviceCards = [
  { id:'profile', title:'My profile', caption:'The basics, all in one place.', icon:'Me', tone:'violet', tag:'YOU' },
  { id:'fee', title:'Fee status', caption:'See your balance and due date.', icon:'₹', tone:'lime', tag:'ACCOUNT' },
  { id:'class', title:'My class', caption:'Your subjects and latest marks.', icon:'▤', tone:'blue', tag:'LEARN' },
  { id:'attendance', title:'IA attendance', caption:'Check the latest attendance record.', icon:'◷', tone:'peach', tag:'CHECK IN' },
  { id:'feedback', title:'Feedback', caption:'Drop a note for the academic team.', icon:'✎', tone:'pink', tag:'YOUR VOICE' },
  { id:'leaves', title:'Leave status', caption:'Track requests and ask for time away.', icon:'◷', tone:'cyan', tag:'MY REQUESTS' },
  { id:'mentor', title:'Mentor–mentee', caption:'Find your mentor connection.', icon:'☻', tone:'yellow', tag:'PEOPLE' },
  { id:'receipt', title:'Fee statement', caption:'Print your current account summary.', icon:'▧', tone:'violet', tag:'ACCOUNT' },
  { id:'registration', title:'Course registration', caption:'Send a course request for review.', icon:'+', tone:'lime', tag:'NEXT TERM' },
  { id:'exam', title:'Exam application', caption:'Submit an exam request to faculty.', icon:'✦', tone:'blue', tag:'EXAMS' },
  { id:'quiz', title:'Quick quiz', caption:'Five questions. Give your brain a spin.', icon:'Quiz', tone:'pink', tag:'5 Qs' },
  { id:'revaluation', title:'Re-valuation', caption:'Ask for a mark to be reviewed.', icon:'↻', tone:'peach', tag:'RESULTS' },
];
const serviceRequests = [
  ['Course registration', 'courseRegistrations'],
  ['Exam application', 'examApplications'],
  ['Re-valuation', 'revaluationRequests'],
  ['Feedback', 'feedback'],
];
const money = amount => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(amount||0);
const initials = name => name.split(' ').map(part=>part[0]).slice(0,2).join('').toUpperCase();
const dateLabel = value => value ? new Date(value).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}) : 'Not recorded';
const serviceText = request => request.course ? `${request.course}${request.term ? ` · ${request.term}` : ''}` : request.category ? `${request.category} · ${request.rating}/5` : request.examType || request.leaveType || request.message || '';

function RequestHistory({items,emptyText}) {
  if(!items.length)return <p className="portal-empty-note">{emptyText}</p>;
  return <div className="portal-history">{items.map(item=><div className="portal-history-row" key={item.id}>
    <span><b>{serviceText(item)}</b><small>{dateLabel(item.createdAt||item.submittedAt)}</small></span>
    <em className={`portal-status status-${String(item.status||'Received').toLowerCase().replaceAll(' ','-')}`}>{item.status||'Received'}</em>
  </div>)}</div>;
}

function Field({label,children}) {
  return <label className="portal-field"><span>{label}</span>{children}</label>;
}

export default function StudentPortal({user,onSignOut}) {
  const [profile,setProfile]=useState(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [activeService,setActiveService]=useState('');
  const [saving,setSaving]=useState(false);
  const [formError,setFormError]=useState('');
  const [toast,setToast]=useState('');
  const [leaveFormOpen,setLeaveFormOpen]=useState(false);
  const [leaveFilter,setLeaveFilter]=useState('All');
  const [quizIndex,setQuizIndex]=useState(-1);
  const [quizAnswer,setQuizAnswer]=useState('');
  const [quizScore,setQuizScore]=useState(0);
  const firstName=user.name.split(' ')[0];
  const courses=useMemo(()=>Object.keys(profile?.grades||{}),[profile]);

  const load=useCallback(async()=>{
    setLoading(true);
    try {
      const data=await api.studentPortal();
      setProfile(data.student);
      setError('');
    } catch(e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  },[]);
  useEffect(()=>{load();},[load]);

  const announce=message=>{
    setToast(message);
    window.setTimeout(()=>setToast(''),3600);
  };
  const closeService=()=>{
    setActiveService('');
    setFormError('');
    setLeaveFormOpen(false);
  };
  const submitRequest=async(event,type)=>{
    event.preventDefault();
    setSaving(true);
    setFormError('');
    const form=Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      await api.submitStudentService(type,form);
      await load();
      setFormError('');
      announce('Sent! Your request is saved for faculty review.');
      if(type==='leave')setLeaveFormOpen(false);
      else closeService();
    } catch(e) {
      setFormError(e.message);
    } finally {
      setSaving(false);
    }
  };
  const submitLeave=async event=>{
    event.preventDefault();
    setSaving(true);
    setFormError('');
    const form=Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      await api.submitLeave(form);
      await load();
      setLeaveFormOpen(false);
      announce('Leave request sent to your faculty adviser.');
    } catch(e) {
      setFormError(e.message);
    } finally {
      setSaving(false);
    }
  };
  const startQuiz=()=>{setQuizIndex(0);setQuizAnswer('');setQuizScore(0);};
  const answerQuiz=()=>{
    if(!quizAnswer)return;
    if(Number(quizAnswer)===quizQuestions[quizIndex].correct)setQuizScore(score=>score+1);
    setQuizAnswer('');
    setQuizIndex(index=>index+1);
  };
  const activities=useMemo(()=>{
    if(!profile)return [];
    const records=[
      ...(profile.leaves||[]).map(item=>({...item,kind:'Leave request'})),
      ...serviceRequests.flatMap(([kind,key])=>(profile.services?.[key]||[]).map(item=>({...item,kind}))),
    ];
    return records.sort((a,b)=>new Date(b.createdAt||b.submittedAt||0)-new Date(a.createdAt||a.submittedAt||0));
  },[profile]);
  const pendingCount=activities.filter(item=>item.status==='Pending').length;
  const active=serviceCards.find(item=>item.id===activeService);

  if(loading&&!profile)return <main className="portal-loading"><span className="portal-loading-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="4"/><i/></svg></span><p>Loading your student portal...</p></main>;
  if(error&&!profile)return <main className="portal-loading"><span className="portal-loading-mark">!</span><p>{error}</p><button className="portal-primary" onClick={load}>Try again</button><button className="portal-text-button" onClick={onSignOut}>Sign out</button></main>;

  return <main className="student-portal">
    <header className="portal-topbar">
      <a className="portal-brand" href="#portal-home" aria-label="GradeCore student home"><span className="portal-brand-mark">M</span><span>melbourne<span className="portal-brand-dot">.</span></span></a>
      <div className="portal-topbar-right"><span className="portal-campus-label">STUDENT HUB <i/></span><span className="portal-user-avatar" aria-hidden="true">{initials(user.name)}</span><span className="portal-user-name">{user.name}</span><button className="portal-signout" onClick={onSignOut} aria-label="Sign out"><span>Sign out</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/><path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/></svg></button></div>
    </header>

    <div className="portal-main" id="portal-home">
      <section className="portal-hero">
        <div className="portal-hero-copy"><span className="portal-kicker"><i/> YOUR CAMPUS, YOUR PACE</span><h1>Yo, {firstName}</h1><p>Your next move starts right here. Pick a tile and get into it.</p><span className="portal-class-pill">CLASS {profile.className} <b>·</b> MELBOURNE ’26–’27</span></div>
        <div className="portal-hero-score"><span>SEMESTER SCORE</span><strong>{profile.average}<small>%</small></strong><div className="portal-score-track"><i style={{width:`${profile.average}%`}}/></div><b>Grade {profile.letter} <span>·</span> {profile.totalMarks}/{profile.outOfMarks} marks</b><div className="portal-hero-spark">↗</div></div>
        <span className="portal-orbit orbit-a"/><span className="portal-orbit orbit-b"/>
      </section>

      <div className="portal-stats">
        <div className="portal-stat"><span className="portal-stat-emoji">📚</span><span><small>SUBJECTS</small><b>{courses.length} on your plate</b></span></div>
        <div className="portal-stat"><span className="portal-stat-emoji">💸</span><span><small>FEE BALANCE</small><b>{money(profile.fees.due)} due</b></span></div>
        <div className="portal-stat"><span className="portal-stat-emoji">🗂️</span><span><small>IN THE QUEUE</small><b>{pendingCount} requests</b></span></div>
      </div>

      {error&&<div className="portal-error" role="alert">{error}<button onClick={load}>Retry</button></div>}
      <section className="portal-services" aria-labelledby="services-title">
        <div className="portal-section-heading"><div><span className="portal-kicker">THE SHORTCUTS</span><h2 id="services-title">What are we doing today?</h2></div><span className="portal-section-note">12 ways to get things done <b>↘</b></span></div>
        <div className="portal-card-grid">{serviceCards.map((service,index)=><button key={service.id} className={`portal-service-card tone-${service.tone}`} onClick={()=>{setActiveService(service.id);setFormError('');setLeaveFormOpen(false);if(service.id==='quiz')setQuizIndex(-1);}}>
          <span className="portal-card-top"><span className={`portal-card-icon ${service.id==='profile'||service.id==='quiz'?'portal-card-icon-text':''}`}>{service.icon}</span><span className="portal-card-index">{String(index+1).padStart(2,'0')}</span></span><span className="portal-card-tag">{service.tag}</span><strong>{service.title}</strong><span className="portal-card-caption">{service.caption}</span><span className="portal-card-arrow" aria-hidden="true">↗</span>
        </button>)}</div>
      </section>
      <footer className="portal-footer"><span>MELBOURNE UNIVERSITY · GRADECORE</span><span>Small steps count. Keep going.</span><button className="portal-footer-signout" onClick={onSignOut}>Sign out ↗</button></footer>
    </div>

    {active&&<div className="portal-overlay" onMouseDown={event=>event.target===event.currentTarget&&closeService()}><section className="portal-dialog" role="dialog" aria-modal="true" aria-labelledby="service-dialog-title">
      <div className="portal-dialog-head"><div><span className="portal-kicker">{active.tag} · STUDENT HUB</span><h2 id="service-dialog-title">{active.title}</h2></div><button className="portal-close" onClick={closeService} aria-label="Close">×</button></div>
      <div className="portal-dialog-body">
        {activeService==='profile'&&<div className="portal-profile-view"><div className="portal-profile-badge">{initials(user.name)}</div><div className="portal-profile-facts"><span><small>NAME</small><b>{user.name}</b></span><span><small>STUDENT EMAIL</small><b>{user.email}</b></span><span><small>CLASS</small><b>{profile.className}</b></span><span><small>ENROLLMENT</small><b>{profile.status}</b></span><span><small>SEMESTER RESULT</small><b>{profile.average}% · Grade {profile.letter}</b></span></div></div>}

        {activeService==='fee'&&<><div className="portal-money-total"><span>OUTSTANDING BALANCE</span><strong>{money(profile.fees.due)}</strong><small>of {money(profile.fees.total)} total fees</small></div><div className="portal-progress"><i style={{width:`${profile.fees.paymentPercent}%`}}/></div><div className="portal-info-list"><span>Paid so far<b>{money(profile.fees.paid)}</b></span><span>Due date<b>{dateLabel(profile.fees.dueDate)}</b></span><span>Last recorded payment<b>{dateLabel(profile.fees.lastPaymentDate)}</b></span></div><p className="portal-footnote">Payments are recorded by the academic office. Online payment is not available in this portal.</p></>}

        {activeService==='class'&&<><p className="portal-intro">Your current subject snapshot. You’re at <b>{profile.average}% overall</b>—keep that momentum.</p><div className="portal-subject-list">{Object.entries(profile.grades).map(([course,mark])=><div className="portal-subject" key={course}><span><b>{course}</b><small>{mark>=90?'Excellent pace':mark>=75?'Looking solid':'Room to grow'}</small></span><div className="portal-subject-track"><i style={{width:`${mark}%`}}/></div><strong>{mark}</strong></div>)}</div></>}

        {activeService==='attendance'&&<>{profile.services?.attendance?.length?<div className="portal-attendance-list">{profile.services.attendance.map((item,index)=><div className="portal-history-row" key={item.id||index}><span><b>{item.period?`Period ${item.period} attendance`:item.course||item.subject||'Attendance record'}</b><small>{dateLabel(item.date)}{item.startTime?` · ${item.startTime}–${item.endTime}`:''}</small></span><em className={`portal-status ${item.status?`status-${item.status.toLowerCase()}`:''}`}>{item.status||`${item.attended??0}/${item.held??0}`}</em></div>)}</div>:<div className="portal-empty-state"><span>🫥</span><h3>No attendance data yet</h3><p>Your IA attendance will show up here once your faculty shares the records.</p></div>}</>}

        {activeService==='mentor'&&<>{profile.services?.mentor?<div className="portal-mentor-card"><span className="portal-profile-badge">{initials(profile.services.mentor.name||'M')}</span><div><span className="portal-kicker">YOUR MENTOR</span><h3>{profile.services.mentor.name||'Assigned mentor'}</h3>{profile.services.mentor.email&&<a href={`mailto:${profile.services.mentor.email}`}>{profile.services.mentor.email}</a>}</div></div>:<div className="portal-empty-state"><span className="portal-empty-label">MENTOR</span><h3>Mentor not assigned yet</h3><p>No mentor has been assigned to your profile yet. Check back here when the academic team updates it.</p></div>}</>}

        {activeService==='receipt'&&<div className="portal-print-summary" id="portal-print-area"><div className="portal-print-brand">melbourne<span>.</span><small>STUDENT FEE STATEMENT</small></div><p className="portal-footnote">Account summary · Not an official payment receipt</p><div className="portal-info-list"><span>Student<b>{user.name}</b></span><span>Email<b>{user.email}</b></span><span>Total fees<b>{money(profile.fees.total)}</b></span><span>Recorded paid amount<b>{money(profile.fees.paid)}</b></span><span>Balance remaining<b>{money(profile.fees.due)}</b></span><span>Last recorded payment<b>{dateLabel(profile.fees.lastPaymentDate)}</b></span></div><button className="portal-primary no-print" onClick={()=>window.print()}>Print statement <span>↗</span></button></div>}

        {activeService==='feedback'&&<><p className="portal-intro">Got a thought? Send it straight to the academic team. Your feedback is saved with your student account.</p><form className="portal-form" onSubmit={event=>submitRequest(event,'feedback')}><Field label="What’s it about?"><select name="category" required defaultValue=""><option value="" disabled>Choose a category</option><option>Course</option><option>Campus</option><option>Student services</option></select></Field><Field label="Rating"><select name="rating" required defaultValue=""><option value="" disabled>Give it a score</option>{[5,4,3,2,1].map(value=><option key={value} value={value}>{value} / 5</option>)}</select></Field><Field label="Your note"><textarea name="message" rows="4" minLength="5" maxLength="800" required placeholder="Keep it kind, keep it real..."/></Field>{formError&&<p className="portal-form-error" role="alert">{formError}</p>}<button className="portal-primary" disabled={saving}>{saving?'Sending...':'Send feedback'} <span>↗</span></button></form><RequestHistory items={profile.services?.feedback||[]} emptyText="Your sent feedback will show here."/></>}

        {activeService==='leaves'&&<>{leaveFormOpen?<><p className="portal-intro">Let your faculty adviser know when you’ll be away. You can follow the decision here.</p><form className="portal-form" onSubmit={submitLeave}><Field label="Leave type"><select name="leaveType" required defaultValue=""><option value="" disabled>Choose one</option><option>Sick leave</option><option>Personal leave</option><option>Family responsibility</option><option>Other</option></select></Field><div className="portal-form-row"><Field label="First day"><input name="startDate" type="date" required/></Field><Field label="Last day"><input name="endDate" type="date" required/></Field></div><Field label="Quick note"><textarea name="reason" rows="3" minLength="5" maxLength="400" required placeholder="Share a short reason..."/></Field>{formError&&<p className="portal-form-error" role="alert">{formError}</p>}<div className="portal-form-actions"><button type="button" className="portal-secondary" onClick={()=>{setLeaveFormOpen(false);setFormError('');}}>Back to leave status</button><button className="portal-primary" disabled={saving}>{saving?'Sending...':'Send request'} ↗</button></div></form></>:<><p className="portal-intro">Check the latest decision on each leave request or send a new one.</p><button className="portal-secondary portal-leave-action" onClick={()=>{setLeaveFormOpen(true);setFormError('');}}>+ Request leave</button>{profile.leaves?.length>0&&<div className="portal-leave-filters" role="group" aria-label="Filter leave requests">{['All','Pending','Approved','Rejected'].map(status=><button type="button" key={status} className={leaveFilter===status?'selected':''} aria-pressed={leaveFilter===status} onClick={()=>setLeaveFilter(status)}>{status}</button>)}</div>}<div className="portal-history">{(profile.leaves||[]).filter(item=>leaveFilter==='All'||item.status===leaveFilter).map(item=><div className="portal-history-row" key={item.id}><span><small className="portal-history-kind">{item.leaveType}</small><b>{item.reason}</b><small>{dateLabel(item.startDate)} – {dateLabel(item.endDate)} · Submitted {dateLabel(item.submittedAt)}</small></span><em className={`portal-status status-${String(item.status).toLowerCase().replaceAll(' ','-')}`}>{item.status}</em></div>)}</div>{profile.leaves?.length===0&&<div className="portal-empty-state"><span className="portal-empty-label">LEAVE</span><h3>No leave requests yet</h3><p>Your requests and their approval status will show up here.</p></div>}{profile.leaves?.length>0&&profile.leaves.filter(item=>leaveFilter==='All'||item.status===leaveFilter).length===0&&<p className="portal-empty-note">No {leaveFilter.toLowerCase()} leave requests.</p>}</>}</>}

        {activeService==='registration'&&<><p className="portal-intro">Pick a course and send a request. Faculty will confirm the registration—this won’t change your enrolment automatically.</p><RequestHistory items={profile.services?.courseRegistrations||[]} emptyText="No course requests yet."/><form className="portal-form" onSubmit={event=>submitRequest(event,'registration')}><Field label="Course"><select name="course" required defaultValue=""><option value="" disabled>Choose a course</option>{courses.map(course=><option key={course}>{course}</option>)}</select></Field><input type="hidden" name="term" value="Upcoming term"/>{formError&&<p className="portal-form-error" role="alert">{formError}</p>}<button className="portal-primary" disabled={saving}>{saving?'Sending...':'Request registration'} ↗</button></form></>}

        {activeService==='exam'&&<><p className="portal-intro">Send an application to faculty for review. Submission does not confirm exam eligibility.</p><RequestHistory items={profile.services?.examApplications||[]} emptyText="No exam applications yet."/><form className="portal-form" onSubmit={event=>submitRequest(event,'exam')}><Field label="Application type"><select name="examType" required defaultValue=""><option value="" disabled>Choose a type</option><option>Regular examination</option><option>Supplementary examination</option><option>Improvement examination</option></select></Field><Field label="Course"><select name="course" required defaultValue=""><option value="" disabled>Choose a course</option>{courses.map(course=><option key={course}>{course}</option>)}</select></Field><Field label="Reason"><textarea name="reason" rows="3" minLength="5" maxLength="400" required placeholder="Add a short reason..."/></Field>{formError&&<p className="portal-form-error" role="alert">{formError}</p>}<button className="portal-primary" disabled={saving}>{saving?'Sending...':'Submit application'} ↗</button></form></>}

        {activeService==='revaluation'&&<><p className="portal-intro">Choose the subject and share why you’d like it reviewed. Your request will be sent to faculty.</p><RequestHistory items={profile.services?.revaluationRequests||[]} emptyText="No re-valuation requests yet."/><form className="portal-form" onSubmit={event=>submitRequest(event,'revaluation')}><Field label="Subject"><select name="course" required defaultValue=""><option value="" disabled>Choose a subject</option>{courses.map(course=><option key={course}>{course}</option>)}</select></Field><Field label="Why should it be reviewed?"><textarea name="reason" rows="3" minLength="5" maxLength="400" required placeholder="Add a short note..."/></Field>{formError&&<p className="portal-form-error" role="alert">{formError}</p>}<button className="portal-primary" disabled={saving}>{saving?'Sending...':'Request review'} ↗</button></form></>}

        {activeService==='quiz'&&<div className="portal-quiz">{quizIndex<0?<div className="portal-empty-state"><span className="portal-empty-label">QUIZ</span><h3>Quick brain break?</h3><p>Five bite-sized questions. No marks, just for fun.</p><button className="portal-primary" onClick={startQuiz}>Start the quiz ↗</button></div>:quizIndex>=quizQuestions.length?<div className="portal-empty-state"><span className="portal-empty-label">QUIZ SCORE</span><h3>You got {quizScore} out of {quizQuestions.length}</h3><p>{quizScore>=4?'Big brain energy.':'Nice warm-up. Every round is a glow-up.'}</p><button className="portal-primary" onClick={startQuiz}>Play again</button></div>:<><div className="portal-quiz-progress"><span>QUESTION {quizIndex+1} / {quizQuestions.length}</span><i><b style={{width:`${((quizIndex+1)/quizQuestions.length)*100}%`}}/></i></div><h3>{quizQuestions[quizIndex].question}</h3><div className="portal-quiz-options">{quizQuestions[quizIndex].answers.map((answer,index)=><label key={answer} className={quizAnswer===String(index)?'selected':''}><input type="radio" name="quiz-answer" value={index} checked={quizAnswer===String(index)} onChange={event=>setQuizAnswer(event.target.value)}/><span>{answer}</span></label>)}</div><button className="portal-primary" disabled={!quizAnswer} onClick={answerQuiz}>{quizIndex===quizQuestions.length-1?'See my score':'Next question'} ↗</button></>}</div>}
      </div>
      <div className="portal-dialog-foot"><span>YOUR INFO STAYS IN YOUR STUDENT ACCOUNT</span><button onClick={closeService}>Done</button></div>
    </section></div>}
    {toast&&<div className="portal-toast" role="status">{toast}</div>}
  </main>;
}
