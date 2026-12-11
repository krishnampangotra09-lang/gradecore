import crypto from 'node:crypto';
import { studentStore as store, COURSES, ATTENDANCE_PERIODS } from '../models/Student.js';
import { calculateAverage, calculateLetterGrade } from '../utils/gradeCalculator.js';

const withGrade = student => { const totalMarks = Object.values(student.grades).reduce((sum, score) => sum + Number(score), 0); const outOfMarks = Object.keys(student.grades).length * 100; const average = outOfMarks ? Math.round((totalMarks / outOfMarks) * 100) : 0; return { ...student, totalMarks, outOfMarks, average, letter: calculateLetterGrade(average) }; };
const validDate = value => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const timestamp=Date.parse(`${value}T00:00:00.000Z`);
  return Number.isFinite(timestamp)&&new Date(timestamp).toISOString().slice(0,10)===value;
};
function validate(input) {
  const name = String(input.name || '').trim(), email = String(input.email || '').trim().toLowerCase(), className = String(input.className || '').trim();
  if (!name || name.length > 80) return 'Enter a student name (up to 80 characters).';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email address.';
  if (className !== '12') return 'All students must belong to Class 12.';
  const grades = {};
  for (const course of COURSES) { const score = Number(input.grades?.[course] ?? 0); if (!Number.isFinite(score) || score < 0 || score > 100) return `${course} grade must be between 0 and 100.`; grades[course] = score; }
  return { name, email, className, grades, status: input.status === 'Inactive' ? 'Inactive' : 'Active' };
}
export const studentController = {
  list(url) {
    const q=(url.searchParams.get('q')||'').toLowerCase(), cls=url.searchParams.get('class'), status=url.searchParams.get('status');
    return store.all().filter(s=>(!q||`${s.name} ${s.email} ${s.className}`.toLowerCase().includes(q))&&(!cls||s.className===cls)&&(!status||s.status===status)).map(withGrade);
  },
  dashboard() {
    const all=store.all(), active=all.filter(s=>s.status==='Active'), scores=active.map(s=>calculateAverage(s.grades));
    const distribution={A:0,B:0,C:0,D:0,F:0}; active.forEach(s=>distribution[calculateLetterGrade(calculateAverage(s.grades))]++);
    const byCourse=COURSES.map(name=>({name,average:Math.round(active.reduce((sum,s)=>sum+Number(s.grades[name]||0),0)/(active.length||1))}));
    const recent=[...all].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).slice(0,4).map(withGrade);
    const leavePending=store.allLeaves().filter(leave=>leave.status==='Pending').length;
    return {total:all.length,active:active.length,average:scores.length?Math.round(scores.reduce((a,b)=>a+b,0)/scores.length):0,atRisk:active.filter(s=>calculateAverage(s.grades)<70).length,leavePending,distribution,byCourse,recent};
  },
  studentPortal(studentId) {
    const student=store.all().find(record=>record.id===studentId);
    if(!student)return null;
    const fees=student.fees||{total:85000,paid:0,dueDate:'2026-12-20',lastPaymentDate:null};
    const leaves=store.allLeaves().filter(leave=>leave.studentId===studentId);
    const services={
      feedback:store.collection('feedback').filter(item=>item.studentId===studentId),
      courseRegistrations:store.collection('courseRegistrations').filter(item=>item.studentId===studentId),
      examApplications:store.collection('examApplications').filter(item=>item.studentId===studentId),
      revaluationRequests:store.collection('revaluationRequests').filter(item=>item.studentId===studentId),
      attendance:[
        ...store.allAttendanceSessions().flatMap(session=>(session.records||[])
          .filter(record=>record.studentId===studentId)
          .map(record=>({
            id:`${session.date}-${session.period}-${studentId}`,
            date:session.date,
            period:session.period,
            startTime:session.startTime,
            endTime:session.endTime,
            status:record.status,
          }))),
        ...(Array.isArray(student.attendance)?student.attendance:[]),
      ].sort((a,b)=>new Date(`${b.date}T00:00:00Z`)-new Date(`${a.date}T00:00:00Z`)),
      mentor:student.mentor||null,
    };
    return {...withGrade(student),fees:{...fees,due:Math.max(0,fees.total-fees.paid),paymentPercent:fees.total?Math.min(100,Math.round(fees.paid/fees.total*100)):0},leaves,services};
  },
  async createStudentServiceRequest(studentId,type,input) {
    const student=store.all().find(record=>record.id===studentId);
    if(!student||student.status!=='Active')return {status:404,error:'Active student record not found.'};
    const now=new Date().toISOString();
    const base={id:crypto.randomUUID(),studentId:student.id,studentName:student.name,createdAt:now};
    let collection,request;

    if(type==='feedback'){
      const category=String(input.category||'').trim();
      const rating=Number(input.rating);
      const message=String(input.message||'').trim();
      if(!['Course','Campus','Student services'].includes(category))return {status:400,error:'Choose a feedback category.'};
      if(!Number.isInteger(rating)||rating<1||rating>5)return {status:400,error:'Choose a rating from 1 to 5.'};
      if(message.length<5||message.length>800)return {status:400,error:'Feedback must be between 5 and 800 characters.'};
      collection='feedback';
      request={...base,category,rating,message,status:'Received'};
    }else if(type==='course-registration'){
      const course=String(input.course||'').trim();
      const term=String(input.term||'Upcoming term').trim();
      if(!COURSES.includes(course))return {status:400,error:'Choose a course from the list.'};
      if(!term||term.length>40)return {status:400,error:'Enter a valid term.'};
      const exists=store.collection('courseRegistrations').some(item=>item.studentId===studentId&&item.course===course&&item.term===term&&item.status!=='Rejected');
      if(exists)return {status:409,error:'You already have a registration request for this course and term.'};
      collection='courseRegistrations';
      request={...base,course,term,status:'Pending'};
    }else if(type==='exam-application'){
      const examType=String(input.examType||'').trim();
      const course=String(input.course||'').trim();
      const reason=String(input.reason||'').trim();
      if(!['Regular examination','Supplementary examination','Improvement examination'].includes(examType))return {status:400,error:'Choose a valid exam type.'};
      if(!COURSES.includes(course))return {status:400,error:'Choose a course from the list.'};
      if(reason.length<5||reason.length>400)return {status:400,error:'Add a reason (5 to 400 characters).'};
      collection='examApplications';
      request={...base,examType,course,reason,status:'Pending'};
    }else if(type==='revaluation'){
      const course=String(input.course||'').trim();
      const reason=String(input.reason||'').trim();
      if(!COURSES.includes(course))return {status:400,error:'Choose a course from the list.'};
      if(reason.length<5||reason.length>400)return {status:400,error:'Add a reason (5 to 400 characters).'};
      const exists=store.collection('revaluationRequests').some(item=>item.studentId===studentId&&item.course===course&&item.status==='Pending');
      if(exists)return {status:409,error:'A re-valuation request for this course is already pending.'};
      collection='revaluationRequests';
      request={...base,course,reason,status:'Pending'};
    }else{
      return {status:404,error:'Student service not found.'};
    }
    return {status:201,request:await store.appendToCollection(collection,request)};
  },
  studentServiceRequests() {
    const sources=[
      ['feedback','Feedback'],
      ['courseRegistrations','Course registration'],
      ['examApplications','Exam application'],
      ['revaluationRequests','Re-valuation'],
    ];
    const students=new Map(store.all().map(student=>[student.id,student]));
    return sources.flatMap(([collection,type])=>store.collection(collection).map(request=>({
      ...request,
      type,
      className:students.get(request.studentId)?.className||'',
    }))).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
  },
  async reviewStudentServiceRequest(type,id,input,teacherName) {
    const collections={
      'course-registration':'courseRegistrations',
      'exam-application':'examApplications',
      revaluation:'revaluationRequests',
    };
    const collection=collections[type];
    if(!collection)return {status:404,error:'Reviewable student request not found.'};
    const status=String(input.status||'');
    if(!['Approved','Rejected'].includes(status))return {status:400,error:'Choose approve or reject.'};
    const request=store.collection(collection).find(item=>item.id===id);
    if(!request)return {status:404,error:'Student request not found.'};
    if(request.status!=='Pending')return {status:409,error:'This request has already been reviewed.'};
    const updated=await store.updateCollection(collection,id,{status,reviewedAt:new Date().toISOString(),reviewedBy:teacherName});
    return {status:200,request:updated};
  },
  leaveRequests(status) {
    return store.allLeaves().filter(request=>!status||request.status===status).sort((a,b)=>new Date(b.submittedAt)-new Date(a.submittedAt));
  },
  async createLeaveRequest(studentId,input) {
    const student=store.all().find(record=>record.id===studentId);
    if(!student)return {status:404,error:'Student not found.'};
    const leaveType=String(input.leaveType||'').trim(),startDate=String(input.startDate||''),endDate=String(input.endDate||''),reason=String(input.reason||'').trim();
    if(!['Sick leave','Personal leave','Family responsibility','Other'].includes(leaveType))return {status:400,error:'Choose a valid leave type.'};
    const start=Date.parse(`${startDate}T00:00:00Z`),end=Date.parse(`${endDate}T00:00:00Z`);
    if(!Number.isFinite(start)||!Number.isFinite(end)||startDate.length!==10||endDate.length!==10||end<start)return {status:400,error:'Enter valid leave dates, with the end date on or after the start date.'};
    if(reason.length<5||reason.length>400)return {status:400,error:'Add a short reason (5 to 400 characters).'};
    const request={id:crypto.randomUUID(),studentId:student.id,studentName:student.name,className:student.className,leaveType,startDate,endDate,days:Math.floor((end-start)/86400000)+1,reason,status:'Pending',submittedAt:new Date().toISOString()};
    return {status:201,request:await store.createLeave(request)};
  },
  async reviewLeaveRequest(id,input,teacherName) {
    const status=String(input.status||'');
    if(!['Approved','Rejected'].includes(status))return {status:400,error:'Choose approve or reject.'};
    const request=store.allLeaves().find(item=>item.id===id);
    if(!request)return {status:404,error:'Leave request not found.'};
    if(request.status!=='Pending')return {status:409,error:'This request has already been reviewed.'};
    return {status:200,request:await store.updateLeave(id,{status,reviewedAt:new Date().toISOString(),reviewedBy:teacherName})};
  },
  attendance(date, periodInput) {
    const period=Number(periodInput);
    const schedule=ATTENDANCE_PERIODS.find(item=>item.period===period);
    if (!validDate(date||'')) {
      return {status:400,error:'Choose a valid attendance date.'};
    }
    if (!Number.isInteger(period) || !schedule) return {status:400,error:'Choose a valid class period.'};
    const session=store.attendanceSession(date,period);
    const savedRecords=new Map((session?.records||[]).map(record=>[record.studentId,record.status]));
    const students=store.all().map(student=>({
      id:student.id,
      name:student.name,
      email:student.email,
      className:'12',
      status:savedRecords.get(student.id)||null,
    }));
    return {status:200,attendance:{
      date,
      period,
      startTime:schedule.startTime,
      endTime:schedule.endTime,
      className:'12',
      periods:ATTENDANCE_PERIODS,
      students,
      saved:Boolean(session),
      updatedAt:session?.updatedAt||null,
    }};
  },
  async saveAttendance(input,teacherName) {
    const date=String(input.date||'');
    const period=Number(input.period);
    const schedule=ATTENDANCE_PERIODS.find(item=>item.period===period);
    if (!validDate(date)) {
      return {status:400,error:'Choose a valid attendance date.'};
    }
    if (!Number.isInteger(period) || !schedule) return {status:400,error:'Choose a valid class period.'};
    if (!Array.isArray(input.records)) return {status:400,error:'Attendance records are required.'};
    const roster=store.all();
    if (input.records.length!==roster.length) return {status:400,error:'Mark every Class 12 student before saving attendance.'};
    const rosterIds=new Set(roster.map(student=>student.id));
    const submittedIds=new Set();
    for (const record of input.records) {
      if (!record || !rosterIds.has(record.studentId)) return {status:400,error:'Attendance contains an unknown student.'};
      if (submittedIds.has(record.studentId)) return {status:400,error:'A student can only be marked once per period.'};
      if (!['Present','Absent'].includes(record.status)) return {status:400,error:'Mark each student Present or Absent.'};
      submittedIds.add(record.studentId);
    }
    if (submittedIds.size!==rosterIds.size) return {status:400,error:'Mark every Class 12 student before saving attendance.'};
    const now=new Date().toISOString();
    await store.saveAttendanceSession({
      date,
      period,
      startTime:schedule.startTime,
      endTime:schedule.endTime,
      className:'12',
      records:input.records.map(record=>({
        studentId:record.studentId,
        status:record.status,
      })),
      updatedAt:now,
      updatedBy:teacherName,
    });
    return {status:200,attendance:this.attendance(date,period).attendance};
  },
  async create(input) {
    const data=validate(input); if(typeof data==='string')return {status:400,error:data};
    if(store.all().length>=60)return {status:409,error:'The Class 12 roster is limited to 60 students.'};
    if(store.all().some(s=>s.email===data.email))return {status:409,error:'A student with that email already exists.'};
    const now=new Date().toISOString(); return {status:201,student:withGrade(await store.create({id:crypto.randomUUID(),...data,fees:{total:85000,paid:0,dueDate:'2026-12-20',lastPaymentDate:null},createdAt:now,updatedAt:now}))};
  },
  async update(id,input) {
    const current=store.all().find(s=>s.id===id); if(!current)return {status:404,error:'Student not found.'};
    const data=validate(input); if(typeof data==='string')return {status:400,error:data};
    if(store.all().some(s=>s.email===data.email&&s.id!==id))return {status:409,error:'A student with that email already exists.'};
    return {status:200,student:withGrade(await store.update(id,{...data,updatedAt:new Date().toISOString()}))};
  },
  async remove(id) { return await store.remove(id)?{status:200,ok:true}:{status:404,error:'Student not found.'}; },
};
