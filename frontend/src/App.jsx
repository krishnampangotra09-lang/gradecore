import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api.js';
import LandingPage from './LandingPage.jsx';
import StudentPortal from './StudentPortal.jsx';

const icon = (name) => ({
  grid:<><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></>,
  people:<><path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m14-14a4 4 0 0 1 0 8m4 6v-2a4 4 0 0 0-3-3.87M9.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"/></>,
  book:<><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/><path d="M8 7h8m-8 4h7"/></>,
  search:<><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
  calendar:<><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/><path d="m9 15 2 2 4-4"/></>,
  clock:<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>
})[name];
const Icon = ({name,...props}) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...props}>{icon(name)}</svg>;
const grade = n => n>=90?'A':n>=80?'B':n>=70?'C':n>=60?'D':'F';
const initials = name => name.split(' ').map(x=>x[0]).slice(0,2).join('').toUpperCase();
const colors=['lavender','peach','mint','blue','pink','yellow'];
const today = new Intl.DateTimeFormat('en', { weekday:'long', month:'long', day:'numeric', year:'numeric' }).format(new Date()).toUpperCase();

function SignOutOverlay({ confirmOpen, signingOut, onCancel, onConfirm, role }) {
  if(!confirmOpen&&!signingOut)return null;
  return <div className={`signout-overlay ${signingOut?'signing-out':''} signout-${role}`} role="presentation">
    {signingOut?<div className="signout-animation" role="status" aria-live="polite">
      <div className="signout-mark"><span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M10 5H6.5A1.5 1.5 0 0 0 5 6.5v11A1.5 1.5 0 0 0 6.5 19H10"/><path d="M14 8l4 4-4 4"/><path d="M18 12H9"/></svg></span><i/></div>
      <h2>Signing you out</h2>
      <p>Closing your {role==='student'?'student':'faculty'} workspace securely…</p>
      <div className="signout-progress"><i/></div>
    </div>:<section className="signout-dialog" role="dialog" aria-modal="true" aria-labelledby="signout-title" onClick={event=>event.stopPropagation()}>
      <div className="signout-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/><path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/></svg>
      </div>
      <span className="signout-kicker">SECURE SIGN OUT</span>
      <h2 id="signout-title">Ready to leave?</h2>
      <p>You’ll need to sign in again to open your {role==='student'?'student portal':'faculty workspace'}.</p>
      <div className="signout-actions">
        <button type="button" className="signout-cancel" onClick={onCancel}>Stay signed in</button>
        <button type="button" className="signout-confirm" onClick={onConfirm}>Sign out <span>→</span></button>
      </div>
    </section>}
  </div>;
}

function SignInOverlay({ busy, role }) {
  if(!busy)return null;
  return <div className={`signin-overlay signin-${role}`} role="status" aria-live="polite">
    <div className="signin-animation">
      <div className="signin-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M14 5h3.5A1.5 1.5 0 0 1 19 6.5v11a1.5 1.5 0 0 1-1.5 1.5H14"/>
          <path d="M10 8l-4 4 4 4"/>
          <path d="M6 12h10"/>
        </svg>
        <i/>
      </div>
      <h2>Signing you in</h2>
      <p>Opening your {role==='student'?'student portal':'faculty workspace'}…</p>
      <div className="signin-progress"><i/></div>
    </div>
  </div>;
}

function LoginPage({ onLogin, onBack, busy, error, initialRole }) {
  const [showPassword,setShowPassword]=useState(false);
  const [role,setRole]=useState(initialRole);
  const [email,setEmail]=useState(initialRole==='student'?'ananya.iyer@melbourne.edu':'teacher@melbourne.edu');
  const [password,setPassword]=useState(initialRole==='student'?'MelbourneStudent@2026':'MelbourneTeach@2026');
  const chooseRole=next=>{setRole(next);setEmail(next==='student'?'ananya.iyer@melbourne.edu':'teacher@melbourne.edu');setPassword(next==='student'?'MelbourneStudent@2026':'MelbourneTeach@2026');};
  return <main className="login-shell">
    <section className="login-story">
      <div className="login-brand"><span className="login-logo">M</span><span>MELBOURNE <small>UNIVERSITY</small></span></div>
      <div className="login-story-copy">
        <span className="login-eyebrow"><i/> {role==='student'?'STUDENT PORTAL':'FACULTY PORTAL'}</span>
        <h1>{role==='student'?<>Your journey,<br/><em>in focus.</em></>:<>Every learner’s<br/>journey, <em>in focus.</em></>}</h1>
        <p>{role==='student'?'See your semester results, fee summary, and leave requests in one place.':'A thoughtful space to celebrate progress, support students, and keep every achievement moving forward.'}</p>
        <div className="login-orbit"><div className="orbit-ring"/><span className="orbit-mark">M</span><span className="orbit-dot dot-one"/><span className="orbit-dot dot-two"/><span className="orbit-dot dot-three"/><span className="orbit-label label-one">LEARN</span><span className="orbit-label label-two">GROW</span><span className="orbit-label label-three">SHINE</span></div>
      </div>
      <div className="login-story-foot"><span>LEARNING WITH PURPOSE</span><span>© MELBOURNE UNIVERSITY · 2026</span></div>
    </section>
    <section className="login-panel">
      <div className="login-panel-header">
        <div className="login-mobile-brand"><span className="login-logo">M</span><span>MELBOURNE UNIVERSITY</span></div>
        <button className="login-home-link" onClick={onBack}><span className="login-home-arrow" aria-hidden="true">←</span>Back to Melbourne University</button>
      </div>
      <div className="login-card">
        <span className="login-kicker">WELCOME TO MELBOURNE</span>
        <h2>Good to see you.</h2>
        <p>Choose your portal and sign in securely.</p>
        <div className="role-tabs" role="tablist" aria-label="Choose sign-in type">
          <button type="button" role="tab" aria-selected={role==='teacher'} className={role==='teacher'?'selected':''} onClick={()=>chooseRole('teacher')}>Faculty</button>
          <button type="button" role="tab" aria-selected={role==='student'} className={role==='student'?'selected':''} onClick={()=>chooseRole('student')}>Student</button>
        </div>
        <form onSubmit={e=>{e.preventDefault();onLogin(email,password,role);}}>
          <label className="login-field">{role==='student'?'Student email':'University email'}<span className="login-input-wrap"><input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></span></label>
          <label className="login-field">Password<span className="login-input-wrap"><input type={showPassword?'text':'password'} autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" className="password-toggle" onClick={()=>setShowPassword(!showPassword)}>{showPassword?'Hide':'Show'}</button></span></label>
          {error&&<div className="login-error" role="alert">{error}</div>}
          <button className="login-submit" disabled={busy}>{busy?'Signing you in…':role==='student'?'Student sign in':'Faculty sign in'}<span>→</span></button>
        </form>
        <div className="login-divider"><span>SECURE {role==='student'?'STUDENT':'FACULTY'} ACCESS</span></div>
        <div className="login-tip"><p><strong>{role==='student'?'Your Melbourne student portal':'Welcome, Melbourne educators'}</strong><br/>{role==='student'?'Results, fees, and leave requests.':'Your students’ progress is in good hands.'}</p></div>
      </div>
      <footer className="login-panel-footer">Need help signing in? <a href="mailto:faculty@melbourne.edu">Contact the academic office</a></footer>
    </section>
  </main>;
}

function LeaveRequestsPage({ requests, onReview, busy }) {
  const [filter,setFilter]=useState('All');
  const visible=requests.filter(request=>filter==='All'||request.status===filter);
  const dateLabel=value=>new Date(`${value}T00:00:00`).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
  return <><div className="page-title-row"><div><div className="eyebrow"><span/> STUDENT SUPPORT</div><h1>Leave requests</h1><p className="page-subtitle">Review student requests and keep everyone in the loop.</p></div><span className="term-chip"><i/>{requests.filter(item=>item.status==='Pending').length} awaiting review</span></div><section className="panel table-panel"><div className="leave-toolbar"><span>{requests.length} requests</span><div className="leave-filter-tabs">{['All','Pending','Approved','Rejected'].map(tab=><button key={tab} className={filter===tab?'selected':''} onClick={()=>setFilter(tab)}>{tab}</button>)}</div></div><div className="table-scroll"><table className="leave-table"><thead><tr><th>STUDENT</th><th>LEAVE TYPE</th><th>DATES</th><th>DAYS</th><th>REASON</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>{visible.map(request=><tr key={request.id}><td><div className="table-student"><span className="student-avatar mint">{initials(request.studentName)}</span><span><strong>{request.studentName}</strong><small>Class {request.className}</small></span></div></td><td>{request.leaveType}</td><td>{dateLabel(request.startDate)} – {dateLabel(request.endDate)}</td><td>{request.days}</td><td className="leave-reason">{request.reason}</td><td><span className={`leave-status leave-${request.status.toLowerCase()}`}>{request.status}</span></td><td>{request.status==='Pending'?<div className="leave-actions"><button className="approve" disabled={busy===request.id} onClick={()=>onReview(request.id,'Approved')}>Approve</button><button className="decline" disabled={busy===request.id} onClick={()=>onReview(request.id,'Rejected')}>Decline</button></div>:<span className="reviewed-note">Reviewed</span>}</td></tr>)}</tbody></table>{visible.length===0&&<div className="empty-state">No {filter==='All'?'':filter.toLowerCase()} leave requests yet.</div>}</div></section></>;
}

function StudentServiceRequestsPage({ requests, onReview, busy }) {
  const [filter,setFilter]=useState('Pending');
  const visible=requests.filter(request=>filter==='All'||request.status===filter);
  const dateLabel=value=>new Date(value).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
  const requestDetails=request=>request.reason||request.message||`${request.course||''}${request.term?` · ${request.term}`:''}${request.rating?` · ${request.rating}/5`:''}`;
  const reviewTypes={'Course registration':'course-registration','Exam application':'exam-application','Re-valuation':'revaluation'};
  return <><div className="page-title-row"><div><div className="eyebrow"><span/> STUDENT SUPPORT</div><h1>Student requests</h1><p className="page-subtitle">Review course, exam, and re-valuation requests from your students.</p></div><span className="term-chip"><i/>{requests.filter(item=>item.status==='Pending').length} awaiting review</span></div><section className="panel table-panel"><div className="leave-toolbar"><span>{visible.length} requests</span><div className="leave-filter-tabs">{['Pending','All','Approved','Rejected','Received'].map(tab=><button key={tab} className={filter===tab?'selected':''} onClick={()=>setFilter(tab)}>{tab}</button>)}</div></div><div className="table-scroll"><table className="leave-table service-request-table"><thead><tr><th>STUDENT</th><th>REQUEST</th><th>DETAILS</th><th>SUBMITTED</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>{visible.map(request=><tr key={request.id}><td><div className="table-student"><span className="student-avatar lavender">{initials(request.studentName)}</span><span><strong>{request.studentName}</strong><small>Class {request.className||'—'}</small></span></div></td><td>{request.type}</td><td className="service-request-details">{requestDetails(request)}</td><td>{dateLabel(request.createdAt)}</td><td><span className={`leave-status leave-${request.status.toLowerCase()}`}>{request.status}</span></td><td>{request.status==='Pending'&&reviewTypes[request.type]?<div className="leave-actions"><button className="approve" disabled={busy===request.id} onClick={()=>onReview(request,'Approved')}>Approve</button><button className="decline" disabled={busy===request.id} onClick={()=>onReview(request,'Rejected')}>Decline</button></div>:<span className="reviewed-note">{request.status==='Received'?'Received':'Reviewed'}</span>}</td></tr>)}</tbody></table>{visible.length===0&&<div className="empty-state">No {filter==='All'?'':filter.toLowerCase()} student requests.</div>}</div></section></>;
}

function StudentDialog({ student, courses, busy, error, onClose, onSave }) {
  return <div className="modal-backdrop" onClick={event=>{if(event.target===event.currentTarget)onClose();}}>
    <section className="student-dialog" role="dialog" aria-modal="true" aria-labelledby="student-dialog-title">
      <div className="dialog-header"><div><span className="dialog-kicker">CLASS 12 ROSTER</span><h2 id="student-dialog-title">{student?'Edit student':'Add a student'}</h2></div><button type="button" className="dialog-close" onClick={onClose} aria-label="Close">×</button></div>
      <p className="dialog-subtitle">Keep student details and course marks up to date.</p>
      <form onSubmit={onSave}>
        <div className="form-grid">
          <label className="form-field">Full name<input name="name" required maxLength="80" defaultValue={student?.name||''} autoFocus/></label>
          <label className="form-field">Email address<input name="email" type="email" required defaultValue={student?.email||''}/></label>
          <label className="form-field">Class<span className="fixed-class-field">12</span></label>
          <label className="form-field">Status<select name="status" defaultValue={student?.status||'Active'}><option>Active</option><option>Inactive</option></select></label>
        </div>
        <div className="grades-inputs"><div className="grades-label">COURSE MARKS <span>Out of 100</span></div><div className="grade-input-grid">{courses.map(course=><label className="form-field" key={course}>{course}<input name={`grade-${course}`} type="number" min="0" max="100" step="1" required defaultValue={student?.grades?.[course]??0}/></label>)}</div></div>
        {error&&<div className="dialog-error" role="alert">{error}</div>}
        <div className="dialog-actions"><button type="button" className="secondary-button" onClick={onClose} disabled={busy}>Cancel</button><button type="submit" className="primary-button" disabled={busy}>{busy?'Saving...':student?'Save changes':'Add student'}</button></div>
      </form>
    </section>
  </div>;
}

function AttendancePage() {
  const [date,setDate]=useState(()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10));
  const [period,setPeriod]=useState(1);
  const [attendance,setAttendance]=useState(null);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const [search,setSearch]=useState('');
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    let active=true;
    setLoading(true);
    setError('');
    setAttendance(null);
    api.attendance(date,period).then(({attendance:result})=>{if(active)setAttendance(result);})
      .catch(e=>{if(active)setError(e.message);})
      .finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[date,period,retry]);
  const students=attendance?.students||[];
  const counts=students.reduce((total,student)=>{if(student.status==='Present')total.present++;else if(student.status==='Absent')total.absent++;else total.unmarked++;return total;},{present:0,absent:0,unmarked:0});
  const visibleStudents=students.filter(student=>`${student.name} ${student.email}`.toLowerCase().includes(search.trim().toLowerCase()));
  const markAll=status=>setAttendance(current=>current?{...current,students:current.students.map(student=>({...student,status}))}:current);
  const markStudent=(id,status)=>setAttendance(current=>current?{...current,students:current.students.map(student=>student.id===id?{...student,status}:student)}:current);
  const save=async()=>{
    if(!attendance||counts.unmarked)return;
    setSaving(true);
    setError('');
    try{
      const {attendance:saved}=await api.saveAttendance(date,period,students.map(student=>({studentId:student.id,status:student.status})));
      setAttendance(saved);
    }catch(e){setError(e.message);}
    finally{setSaving(false);}
  };
  const formattedDate=date?new Date(`${date}T00:00:00`).toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'}):'';
  return <>
    <div className="page-title-row"><div><div className="eyebrow"><span/> CLASSROOM TOOLS</div><h1>Attendance</h1><p className="page-subtitle">Mark Class 12 present or absent for each period.</p></div><span className="term-chip"><i/>{students.length||60} students · Class 12</span></div>
    <section className="attendance-controls panel">
      <label className="attendance-control">DATE<input type="date" value={date} onChange={event=>setDate(event.target.value)} disabled={saving}/></label>
      <label className="attendance-control">CLASS PERIOD<select value={period} onChange={event=>setPeriod(Number(event.target.value))} disabled={saving}>{(attendance?.periods||[]).map(item=><option key={item.period} value={item.period}>Period {item.period} · {item.startTime}–{item.endTime}</option>)}</select></label>
      <div className="attendance-period-note"><span>Selected session</span><strong>{attendance?`Period ${attendance.period} · ${attendance.startTime}–${attendance.endTime}`:'Loading schedule...'}</strong></div>
    </section>
    {error&&<div className="attendance-error" role="alert">{error}{!attendance&&<button type="button" onClick={()=>setRetry(value=>value+1)}>Try again</button>}</div>}
    <div className="attendance-stats">
      <article className="attendance-stat"><span>Present</span><strong>{counts.present}</strong></article>
      <article className="attendance-stat"><span>Absent</span><strong>{counts.absent}</strong></article>
      <article className="attendance-stat"><span>Not marked</span><strong>{counts.unmarked}</strong></article>
    </div>
    <section className="panel attendance-panel">
      <div className="attendance-toolbar"><div><h2>{formattedDate||'Choose a date'}</h2><p>{attendance?.saved?'Saved attendance · You can update these marks.':'Choose Present or Absent for every student before saving.'}</p></div><label className="search-box attendance-search"><Icon name="search"/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Find a student..." aria-label="Search attendance roster"/></label></div>
      <div className="attendance-bulk-actions"><span>{loading?'Loading roster...':`${students.length} students · ${counts.unmarked} still to mark`}</span><div><button type="button" onClick={()=>markAll('Present')} disabled={loading||saving}>Mark all present</button><button type="button" onClick={()=>markAll('Absent')} disabled={loading||saving}>Mark all absent</button></div></div>
      <div className="table-scroll"><table className="attendance-table"><thead><tr><th>STUDENT</th><th>EMAIL</th><th>PERIOD ATTENDANCE</th></tr></thead><tbody>{visibleStudents.map(student=><tr key={student.id}><td><div className="table-student"><span className="student-avatar mint">{initials(student.name)}</span><span><strong>{student.name}</strong><small>Class 12</small></span></div></td><td>{student.email}</td><td><div className="attendance-mark-actions"><button type="button" className={student.status==='Present'?'selected present':''} aria-pressed={student.status==='Present'} onClick={()=>markStudent(student.id,'Present')} disabled={loading||saving}>Present</button><button type="button" className={student.status==='Absent'?'selected absent':''} aria-pressed={student.status==='Absent'} onClick={()=>markStudent(student.id,'Absent')} disabled={loading||saving}>Absent</button></div></td></tr>)}</tbody></table>{!loading&&!visibleStudents.length&&<div className="empty-state">No students match that search.</div>}</div>
      <div className="attendance-footer"><span>{attendance?.updatedAt?`Last saved ${new Date(attendance.updatedAt).toLocaleString('en-IN')}`:'Unsaved attendance'}</span><button type="button" className="primary-button" onClick={save} disabled={loading||saving||!students.length||counts.unmarked>0}>{saving?'Saving attendance...':'Save attendance'}</button></div>
    </section>
  </>;
}

function AttendanceWorkspace({ onBack, onSignOut }) {
  return <div className="attendance-workspace">
    <header className="attendance-workspace-header"><button type="button" className="attendance-back-button" onClick={onBack}>← Faculty workspace</button><span>GRADECORE <b>/</b> ATTENDANCE</span><button type="button" className="faculty-signout-button" onClick={onSignOut}>Sign out</button></header>
    <main className="attendance-workspace-content"><AttendancePage/></main>
  </div>;
}

export default function App() {
  const [showLanding,setShowLanding]=useState(()=>!Boolean(sessionStorage.getItem('gradecore_token')));
  const [loginRole,setLoginRole]=useState('teacher');
  const [authenticated,setAuthenticated]=useState(()=>Boolean(sessionStorage.getItem('gradecore_token')));
  const [authChecking,setAuthChecking]=useState(()=>Boolean(sessionStorage.getItem('gradecore_token')));
  const [teacher,setTeacher]=useState(()=>{try{return JSON.parse(sessionStorage.getItem('gradecore_user')||'null');}catch{return null;}});
  const [loginBusy,setLoginBusy]=useState(false),[loginSigning,setLoginSigning]=useState(false),[loginError,setLoginError]=useState('');
  const [page,setPage]=useState('overview'), [dash,setDash]=useState(null), [courses,setCourses]=useState([]), [students,setStudents]=useState([]),[classOptions,setClassOptions]=useState([]),[leaveRequests,setLeaveRequests]=useState([]),[serviceRequests,setServiceRequests]=useState([]),[leaveBusy,setLeaveBusy]=useState('');
  const [signOutConfirm,setSignOutConfirm]=useState(false),[signingOut,setSigningOut]=useState(false);
  const [query,setQuery]=useState(''),[classFilter,setClassFilter]=useState(''),[statusFilter,setStatusFilter]=useState(''),[dialog,setDialog]=useState(false),[editing,setEditing]=useState(null),[error,setError]=useState(''),[toast,setToast]=useState(''),[busy,setBusy]=useState(false),[menu,setMenu]=useState(false),[gradeSaving,setGradeSaving]=useState('');
  const refresh=useCallback(async()=>{if(!authenticated||teacher?.role!=='teacher')return;try{const [d,c,s,l,r]=await Promise.all([api.dashboard(),api.courses(),api.students(),api.leaves(),api.studentServiceRequests()]);setDash(d);setCourses(c.courses);setClassOptions([...new Set(s.students.map(student=>student.className))].sort());setStudents(s.students);setLeaveRequests(l.requests);setServiceRequests(r.requests);}catch(e){setError(e.message);}},[authenticated,teacher?.role]);
  const refreshStudents=useCallback(async()=>{if(!authenticated||teacher?.role!=='teacher')return;try{const {students:s}=await api.students({q:query,class:classFilter,status:statusFilter});setStudents(s);}catch(e){notify(e.message);}},[authenticated,teacher?.role,query,classFilter,statusFilter]);
  useEffect(()=>{if(!authenticated){setAuthChecking(false);return;}setAuthChecking(true);api.me().then(({user:t})=>{setTeacher(t);sessionStorage.setItem('gradecore_user',JSON.stringify(t));}).catch(()=>{sessionStorage.removeItem('gradecore_token');sessionStorage.removeItem('gradecore_user');setAuthenticated(false);}).finally(()=>setAuthChecking(false));},[authenticated]);
  useEffect(()=>{const expired=()=>{sessionStorage.removeItem('gradecore_user');setAuthenticated(false);setTeacher(null);};window.addEventListener('gradecore:unauthorized',expired);return()=>window.removeEventListener('gradecore:unauthorized',expired);},[]);
  useEffect(()=>{if(authenticated&&teacher?.role==='teacher')refresh();},[authenticated,teacher?.role,refresh]); useEffect(()=>{const t=setTimeout(refreshStudents,160);return()=>clearTimeout(t);},[refreshStudents]);
  const notify=message=>{setToast(message);setTimeout(()=>setToast(''),3200);};
  const signIn=async(email,password,role)=>{
    setLoginBusy(true);
    setLoginSigning(true);
    setLoginError('');
    try{
      const data=await api.login(email,password,role);
      await new Promise(resolve=>setTimeout(resolve,700));
      sessionStorage.setItem('gradecore_token',data.token);
      sessionStorage.setItem('gradecore_user',JSON.stringify(data.user));
      setTeacher(data.user);
      setAuthenticated(true);
    }catch(e){
      await new Promise(resolve=>setTimeout(resolve,350));
      setLoginError(e.message);
    }finally{
      setLoginSigning(false);
      setLoginBusy(false);
    }
  };
  const requestSignOut=()=>{setSignOutConfirm(true);};
  const signOut=async()=>{
    setSignOutConfirm(false);
    setSigningOut(true);
    try{await api.logout();}catch{}
    await new Promise(resolve=>setTimeout(resolve,850));
    sessionStorage.removeItem('gradecore_token');
    sessionStorage.removeItem('gradecore_user');
    setAuthenticated(false);
    setTeacher(null);
    setSigningOut(false);
    setDash(null);
    setStudents([]);
    setLeaveRequests([]);
    setPage('overview');
    setShowLanding(true);
  };
  const openForm=s=>{setEditing(s||null);setError('');setDialog(true);};
  const save=async event=>{event.preventDefault();setBusy(true);const f=new FormData(event.currentTarget);const payload={name:f.get('name'),email:f.get('email'),className:'12',status:f.get('status'),grades:Object.fromEntries(courses.map(c=>[c,Number(f.get(`grade-${c}`))]))};try{editing?await api.updateStudent(editing.id,payload):await api.createStudent(payload);setDialog(false);notify(editing?'Student record updated':'Student added to your school');await refresh();await refreshStudents();}catch(e){setError(e.message);}finally{setBusy(false);}};
  const remove=async s=>{if(!window.confirm(`Remove ${s.name} from your student records?`))return;try{await api.deleteStudent(s.id);notify('Student record removed');await refresh();await refreshStudents();}catch(e){notify(e.message);}};
  const saveGrade=async(s,course,value)=>{const score=Number(value);if(!Number.isFinite(score)||score<0||score>100){notify('Enter a mark between 0 and 100.');return;}if(score===Number(s.grades[course]))return;const key=`${s.id}-${course}`;setGradeSaving(key);try{const grades={...s.grades,[course]:score};const {student:updated}=await api.updateStudent(s.id,{name:s.name,email:s.email,className:s.className,status:s.status,grades});setStudents(current=>current.map(row=>row.id===s.id?{...row,...updated}:row));await refresh();notify(`${course} mark saved · overall ${updated.average}% (${updated.letter})`);}catch(e){notify(e.message);}finally{setGradeSaving('');}};
  const reviewLeave=async(id,status)=>{setLeaveBusy(id);try{await api.reviewLeave(id,status);notify(`Leave request ${status.toLowerCase()}`);await refresh();}catch(e){notify(e.message);}finally{setLeaveBusy('');}};
  const reviewStudentRequest=async(request,status)=>{setLeaveBusy(request.id);try{await api.reviewStudentServiceRequest(request.type==='Course registration'?'course-registration':request.type==='Exam application'?'exam-application':'revaluation',request.id,status);notify(`${request.type} ${status.toLowerCase()}`);await refresh();}catch(e){notify(e.message);}finally{setLeaveBusy('');}};
  const changePage=p=>{setPage(p);setMenu(false);window.location.hash=p==='overview'?'overview':p;};
  const exportCsv=()=>{const rows=[['Student','Email','Class','Status',...courses,'Total marks','Overall percentage','Letter grade'],...students.map(s=>[s.name,s.email,s.className,s.status,...courses.map(c=>s.grades[c]),s.totalMarks,s.average,s.letter])];const csv=rows.map(r=>r.map(v=>`"${String(v??'').replaceAll('"','""')}"`).join(',')).join('\r\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='gradecore-gradebook.csv';a.click();URL.revokeObjectURL(a.href);};
  const classes=useMemo(()=>classOptions,[classOptions]);
  if(authChecking)return <main className="auth-loading"><div className="auth-loading-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M14 5h3.5A1.5 1.5 0 0 1 19 6.5v11a1.5 1.5 0 0 1-1.5 1.5H14"/><path d="M10 8l-4 4 4 4"/><path d="M6 12h10"/></svg><i/></div><span>Opening Melbourne University…</span></main>;
  if(!authenticated)return <>
    {showLanding?<LandingPage onLogin={role=>{setLoginRole(role);setShowLanding(false);setLoginError('');}}/>:<LoginPage onLogin={signIn} onBack={()=>setShowLanding(true)} busy={loginBusy} error={loginError} initialRole={loginRole}/>}
    <SignInOverlay busy={loginSigning} role={loginRole}/>
  </>;
  if(teacher?.role==='student')return <>
    <StudentPortal user={teacher} onSignOut={requestSignOut}/>
    <SignOutOverlay confirmOpen={signOutConfirm} signingOut={signingOut} onCancel={()=>setSignOutConfirm(false)} onConfirm={signOut} role="student"/>
  </>;
  return <>
  <div className="app-shell">
    <aside className={`sidebar ${menu?'sidebar-open':''}`}><a className="brand" href="#overview" onClick={()=>changePage('overview')}><span className="brand-icon"><svg viewBox="0 0 36 36" fill="none"><path d="M7 22.8 13.8 16l4.5 4.5L29 9.8M22.4 9.8H29v6.6M8 29h20" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg></span><span className="brand-copy"><strong>Melbourne University</strong></span></a><div className="workspace-label">WORKSPACE</div><nav aria-label="Main navigation"><button className={`nav-link ${page==='overview'?'active':''}`} onClick={()=>changePage('overview')}><Icon name="grid"/>Overview</button><button className={`nav-link ${page==='students'?'active':''}`} onClick={()=>changePage('students')}><Icon name="people"/>Students<span className="nav-count">{dash?.total??'—'}</span></button><button className={`nav-link ${page==='attendance'?'active':''}`} onClick={()=>changePage('attendance')}><Icon name="clock"/>Attendance</button><button className={`nav-link ${page==='gradebook'?'active':''}`} onClick={()=>changePage('gradebook')}><Icon name="book"/>Gradebook</button><button className={`nav-link ${page==='requests'?'active':''}`} onClick={()=>changePage('requests')}><Icon name="calendar"/>Student requests{Boolean(serviceRequests.filter(item=>item.status==='Pending').length)&&<span className="nav-count">{serviceRequests.filter(item=>item.status==='Pending').length}</span>}</button><button className={`nav-link ${page==='leaves'?'active':''}`} onClick={()=>changePage('leaves')}><Icon name="calendar"/>Leave requests{Boolean(dash?.leavePending)&&<span className="nav-count">{dash.leavePending}</span>}</button><div className="nav-section-label">YOUR SCHOOL</div><div className="school-card"><span className="school-avatar">M</span><span className="school-copy"><strong>Melbourne University</strong><small>Academic year 2026–27</small></span><span>⌄</span></div></nav><div className="sidebar-bottom"><div className="help-card"><strong>Need a hand?</strong><span>We're always happy to help.</span><a href="mailto:faculty@melbourne.edu">Get in touch <span>↗</span></a></div><button className="profile-button" onClick={requestSignOut} title="Sign out" aria-label="Sign out"><span className="profile-avatar">{teacher?initials(teacher.name):'MT'}</span><span className="profile-info"><strong>{teacher?.name||'Faculty member'}</strong><small>Faculty · Sign out</small></span><svg className="profile-signout-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/><path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/></svg></button></div></aside>
    <button className="sidebar-scrim" aria-label="Close navigation" onClick={()=>setMenu(false)}/>
    <main className="main-area"><header className="topbar"><button className="mobile-menu" onClick={()=>setMenu(!menu)} aria-label="Toggle menu" aria-expanded={menu}>Menu</button><div className="breadcrumbs">Melbourne University <span>/</span> <strong>{page==='overview'?'Overview':page==='students'?'Students':page==='requests'?'Student requests':page==='leaves'?'Leave requests':'Gradebook'}</strong></div><div className="topbar-actions"><div className="term-select"><i/> Fall semester 2026 <span>⌄</span></div><button className="icon-button" aria-label="Notifications">Alerts<i/></button><button className="faculty-signout-button" onClick={requestSignOut} title="Sign out" aria-label="Sign out"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/><path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/></svg><span>Sign out</span></button><span className="topbar-avatar">{teacher?initials(teacher.name):'MT'}</span></div></header>
      <section className="page-content">{page==='requests'?<StudentServiceRequestsPage requests={serviceRequests} onReview={reviewStudentRequest} busy={leaveBusy}/>:page==='leaves'?<LeaveRequestsPage requests={leaveRequests} onReview={reviewLeave} busy={leaveBusy}/>:page==='overview'?<><div className="welcome-row"><div><div className="eyebrow"><span/> {today}</div><h1>Good morning, {teacher?.name?.split(' ')[0]||'Teacher'} </h1><p className="page-subtitle">Here’s what’s happening across your school today.</p></div><button className="primary-button" onClick={()=>openForm()}><span className="plus">+</span> Add a student</button></div>
      {error&&<div className="error-banner">{error} <button onClick={()=>{setError('');refresh();}}>Try again</button></div>}
      <div className="stats-grid"><article className="stat-card"><div className="stat-top">Total students</div><div className="stat-value">{dash?.total??'—'}</div><div className="stat-foot"><i className="green-bullet"/> {dash?.active??'—'} currently active</div></article><article className="stat-card"><div className="stat-top">Class average<span className="stat-icon peach">✦</span></div><div className="stat-value">{dash?.average??'—'}<small>%</small></div><div className="stat-foot"><span className="trend-up">↗ {dash?.average>=80?'Looking good':'Room to grow'}</span> this semester</div></article><article className="stat-card"><div className="stat-top">Students at risk<span className="stat-icon coral">✦</span></div><div className="stat-value">{dash?.atRisk??'—'}</div><div className="stat-foot"><span className="risk-indicator">Needs a little attention</span></div></article><article className="stat-card"><div className="stat-top">Grade distribution</div><div className="grade-distribution">{['A','B','C','D','F'].map((g,i)=><div key={g} className={`dist-bar dist-${g}`} style={{height:`${Math.max(8,((dash?.distribution?.[g]||0)/(dash?.active||1))*100)}%`}} title={`${g}: ${dash?.distribution?.[g]||0} students`}/>)}</div><div className="distribution-labels"><span>A–B</span><span>C–D</span><span>F</span></div></article></div>
      <div className="dashboard-grid"><section className="panel performance-panel"><div className="panel-heading"><div><h2>Class performance</h2><p>Average score by subject</p></div><span className="subtle-select">This semester <span>⌄</span></span></div><div className="performance-chart">{(dash?.byCourse||courses.map(name=>({name,average:0}))).map(({name,average},i)=><div className="chart-column" key={name}><div className="bar-area"><div className="bar-value">{average}%</div><div className={`chart-bar ${colors[i%colors.length]}`} style={{height:`${Math.max(3,average)}%`}}/></div><span>{name}</span></div>)}</div><div className="chart-footer"><span><i/> Average grade</span><span>Scores out of 100</span></div></section><section className="panel roster-panel"><div className="panel-heading"><div><h2>Recently added</h2><p>Your newest students</p></div><button className="text-button" onClick={()=>changePage('students')}>View all <span>→</span></button></div><div className="recent-list">{(dash?.recent||[]).map((s,i)=><div className="recent-student" key={s.id}><span className={`student-avatar ${colors[i%colors.length]}`}>{initials(s.name)}</span><span className="recent-info"><strong>{s.name}</strong><small>Class {s.className}</small></span><span className={`grade-pill grade-${s.letter}`}>{s.letter}</span></div>)}</div></section></div>
      <section className="panel activity-panel"><div className="panel-heading"><div><h2>At a glance</h2><p>A snapshot of your classroom</p></div><button className="text-button" onClick={()=>changePage('gradebook')}>Open gradebook <span>→</span></button></div><div className="at-glance-grid"><div className="glance-item"><div><strong>{courses.length||'—'}</strong><span>Courses tracked</span></div></div><div className="glance-item"><span className="glance-icon pink">↗</span><div><strong className="glance-course">{[...(dash?.byCourse||[])].sort((a,b)=>b.average-a.average)[0]?.name||'—'}</strong><span>Highest scoring subject</span></div></div><div className="glance-item"><div><strong>{(dash?.active||0)-(dash?.atRisk||0)}</strong><span>Students passing</span></div></div><div className="glance-item"><span className="glance-icon green">◷</span><div><strong>Fall 2026</strong><span>Current semester</span></div></div></div></section><footer className="page-footer"><span>© {new Date().getFullYear()} GradeCore</span><span>Made with gratitude for educators</span></footer></>:<><div className="page-title-row"><div><div className="eyebrow"><span/> YOUR SCHOOL</div><h1>{page==='students'?'Students':'Gradebook'}</h1><p className="page-subtitle">{page==='students'?'Get to know the learners behind the grades.':'A little progress adds up to big things.'}</p></div>{page==='students'?<button className="primary-button" onClick={()=>openForm()}><span className="plus">+</span> Add a student</button>:<button className="secondary-button" onClick={exportCsv}><span>↓</span> Export CSV</button>}</div>
      <section className="panel table-panel">{page==='students'?<div className="table-toolbar"><label className="search-box"><Icon name="search"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search students..." aria-label="Search students"/></label><div className="filter-group"><select value={classFilter} onChange={e=>setClassFilter(e.target.value)} aria-label="Filter by class"><option value="">All classes</option>{classes.map(c=><option key={c}>{c}</option>)}</select><select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)} aria-label="Filter by status"><option value="">All students</option><option>Active</option><option>Inactive</option></select></div></div>:<div className="gradebook-heading"><div><h2>All course grades</h2><p>Scores are out of 100 points</p></div><span className="term-chip"><i/> Fall semester 2026</span></div>}<div className="table-scroll"><table><thead><tr><th>STUDENT</th><th>CLASS</th><th>STATUS</th>{page==='gradebook'&&courses.map(c=><th key={c}>{c.toUpperCase()}</th>)}<th>TOTAL MARKS</th><th>AVERAGE</th><th>GRADE</th>{page==='students'&&<th/>}</tr></thead><tbody>{students.map(s=><tr key={s.id}><td><div className="table-student"><span className="student-avatar blue">{initials(s.name)}</span><span><strong>{s.name}</strong><small>{s.email}</small></span></div></td><td><span className="class-badge">{s.className}</span></td><td><span className={`status-badge ${s.status==='Active'?'status-active':'status-inactive'}`}>{s.status}</span></td>{page==='gradebook'&&courses.map(c=><td key={c}><div className="mark-cell"><input aria-label={`${s.name} ${c} mark`} className={`mark-input ${Number(s.grades[c])<70?'score-low':''}`} type="number" min="0" max="100" step="1" defaultValue={s.grades[c]} disabled={s.status!=='Active'||Boolean(gradeSaving)} onKeyDown={e=>e.key==='Enter'&&e.currentTarget.blur()} onBlur={e=>{const value=e.currentTarget.value;if(value===''||Number(value)<0||Number(value)>100){e.currentTarget.value=s.grades[c];notify('Enter a mark from 0 to 100.');return;}saveGrade(s,c,value)}}/><span>%</span>{gradeSaving===`${s.id}-${c}`&&<i className="save-spinner"/>}</div></td>)}<td><strong className="average-score">{s.totalMarks}<small className="out-of-marks">/{s.outOfMarks}</small></strong></td><td><strong className="average-score">{s.average}%</strong></td><td><span className={`grade-pill grade-${s.letter}`}>{s.letter}</span></td>{page==='students'&&<td><div className="row-actions"><button onClick={()=>openForm(s)} aria-label={`Edit ${s.name}`}>✎</button><button onClick={()=>remove(s)} aria-label={`Remove ${s.name}`}>×</button></div></td>}</tr>)}</tbody></table>{students.length===0&&<div className="empty-state">No students found. Try a different search, or add a student.</div>}</div><div className="table-bottom">{page==='gradebook'&&<span className="autosave-note"><i/>{gradeSaving?'Saving mark...':'Edit a score · overall mark and letter grade update automatically'}</span>}Showing <strong>{students.length}</strong> {students.length===1?'student':'students'} <span>·</span> <strong>{dash?.active??0}</strong> active</div></section></>}</section></main>
  </div>
  {page==='attendance'&&<AttendanceWorkspace onBack={()=>changePage('overview')} onSignOut={requestSignOut}/>}
  {dialog&&<StudentDialog student={editing} courses={courses} busy={busy} error={error} onClose={()=>setDialog(false)} onSave={save}/>}
  {toast&&<div className="toast" role="status">{toast}</div>}
  <SignOutOverlay confirmOpen={signOutConfirm} signingOut={signingOut} onCancel={()=>setSignOutConfirm(false)} onConfirm={signOut} role="teacher"/>
  </>;
}
