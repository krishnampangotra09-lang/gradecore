import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const COURSES = Object.freeze(['Mathematics', 'Science', 'English', 'History']);
export const ATTENDANCE_PERIODS = Object.freeze([
  Object.freeze({ period: 1, startTime: '08:30', endTime: '09:15' }),
  Object.freeze({ period: 2, startTime: '09:15', endTime: '10:00' }),
  Object.freeze({ period: 3, startTime: '10:15', endTime: '11:00' }),
  Object.freeze({ period: 4, startTime: '11:00', endTime: '11:45' }),
  Object.freeze({ period: 5, startTime: '11:45', endTime: '12:30' }),
  Object.freeze({ period: 6, startTime: '13:15', endTime: '14:00' }),
  Object.freeze({ period: 7, startTime: '14:00', endTime: '14:45' }),
  Object.freeze({ period: 8, startTime: '15:00', endTime: '15:45' }),
]);
const DATA_FILE = path.resolve(process.env.GRADECORE_DATA_FILE || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../data/gradecore.json'));
const initialStudents = [
  ['Aarav Sharma','aarav.sharma@melbourne.edu','1A','Active',[94,88,96,91]], ['Ananya Iyer','ananya.iyer@melbourne.edu','1B','Active',[82,91,78,86]],
  ['Vihaan Patel','vihaan.patel@melbourne.edu','2A','Active',[97,95,93,98]], ['Diya Nair','diya.nair@melbourne.edu','2B','Active',[71,84,80,76]],
  ['Ishaan Reddy','ishaan.reddy@melbourne.edu','3A','Active',[89,92,87,94]], ['Meera Joshi','meera.joshi@melbourne.edu','1A','Active',[63,74,69,72]],
  ['Kabir Mehta','kabir.mehta@melbourne.edu','3B','Active',[91,86,95,89]], ['Aadhya Rao','aadhya.rao@melbourne.edu','2A','Active',[76,81,73,79]],
  ['Reyansh Kulkarni','reyansh.kulkarni@melbourne.edu','4A','Active',[96,91,98,94]], ['Saanvi Das','saanvi.das@melbourne.edu','4B','Inactive',[68,77,72,70]],
];
const demoRoster = [
  'Arjun Menon','Ira Kapoor','Advait Shah','Anika Verma','Rohan Bhat','Myra Reddy','Dhruv Sinha','Tara Kulkarni','Neil Fernandes','Sara Khan',
  'Kian Malhotra','Navya Pillai','Vivaan Desai','Riya Chawla','Atharv Rao','Aanya Shetty','Krish Malhotra','Siya Banerjee','Dev Iyer','Kiara Nair',
  'Aarush Jain','Anvi Ghosh','Arnav Gupta','Diya Mukherjee','Samar Joshi','Aditi Menon','Yash Agarwal','Mira Thomas','Parth Mehta','Ishita Roy',
  'Rehan Siddiqui','Avni Kapoor','Kabir Anand','Pihu Reddy','Shaurya Bose','Nisha Pillai','Ritvik Sharma','Aarohi Das','Om Prakash','Sana Mirza',
  'Manav Bansal','Tia Fernandes','Ayaan Khanna','Veda Iyer','Rudra Sethi','Ishani Rao','Zain Qureshi','Prisha Nambiar','Eshan Dutta','Kavya Narang',
];
const feePaidAmounts = [85000, 60000, 85000, 45000, 70000, 85000, 50000, 85000, 65000, 40000];
const feeRecord = index => ({ total: 85000, paid: feePaidAmounts[index % feePaidAmounts.length], dueDate: '2026-12-20', lastPaymentDate: '2026-11-15' });
function addDemoStudents(data) {
  const emails = new Set(data.students.map(student => student.email.toLowerCase()));
  let changed = false;
  for (const student of data.students) {
    if (student.demoRecord && student.status !== 'Active') {
      student.status = 'Active';
      changed = true;
    }
  }
  for (let index = 0; data.students.length < 60 && index < demoRoster.length; index += 1) {
    const name = demoRoster[index];
    const emailName = name.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '');
    const email = `${emailName}@melbourne.edu`;
    if (emails.has(email)) continue;
    const grades = Object.fromEntries(COURSES.map((course, courseIndex) => [
      course,
      60 + ((index * 13 + courseIndex * 17 + 11) % 41),
    ]));
    const now = new Date();
    data.students.push({
      id: crypto.randomUUID(),
      name,
      email,
      className: '12',
      status: 'Active',
      grades,
      fees: feeRecord(index + initialStudents.length),
      createdAt: new Date(now.getTime() - (index + initialStudents.length) * 86400000).toISOString(),
      updatedAt: now.toISOString(),
      demoRecord: true,
    });
    emails.add(email);
    changed = true;
  }
  if (data.students.length < 60) throw new Error('Unable to populate the 60-student demo roster.');
  return changed;
}
function seed() {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    const now = new Date().toISOString();
    const data = { students: initialStudents.map((row, index) => ({
      id: crypto.randomUUID(), name: row[0], email: row[1], className: '12', status: row[3],
      grades: Object.fromEntries(COURSES.map((course, i) => [course, row[4][i]])),
      fees: feeRecord(index),
      createdAt: new Date(Date.now() - index * 86400000).toISOString(), updatedAt: now,
    })), leaveRequests: [], feedback: [], courseRegistrations: [], examApplications: [], revaluationRequests: [], attendanceSessions: [] };
    addDemoStudents(data);
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  } else {
    const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    let changed = false;
    for (const collection of ['leaveRequests', 'feedback', 'courseRegistrations', 'examApplications', 'revaluationRequests', 'attendanceSessions']) {
      if (!Array.isArray(data[collection])) { data[collection] = []; changed = true; }
    }
    for (const student of data.students) {
      if (student.className !== '12') { student.className = '12'; changed = true; }
    }
    data.students.forEach((student, index) => { if (!student.fees) { student.fees = feeRecord(index); changed = true; } });
    if (addDemoStudents(data)) changed = true;
    if (changed) fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  }
}
export class StudentStore {
  constructor() { seed(); }
  read() { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
  all() { return this.read().students; }
  allLeaves() { return this.read().leaveRequests || []; }
  allAttendanceSessions() { return this.read().attendanceSessions || []; }
  attendanceSession(date, period) {
    return this.allAttendanceSessions().find(session => session.date === date && session.period === period) || null;
  }
  saveAttendanceSession(session) {
    const data = this.read();
    const sessions = data.attendanceSessions || [];
    const index = sessions.findIndex(item => item.date === session.date && item.period === session.period);
    if (index < 0) sessions.unshift(session);
    else sessions[index] = session;
    data.attendanceSessions = sessions;
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    return session;
  }
  collection(name) {
    if (!['feedback', 'courseRegistrations', 'examApplications', 'revaluationRequests'].includes(name)) {
      throw new Error(`Unknown student service collection: ${name}`);
    }
    return this.read()[name] || [];
  }
  appendToCollection(name, record) {
    if (!['feedback', 'courseRegistrations', 'examApplications', 'revaluationRequests'].includes(name)) {
      throw new Error(`Unknown student service collection: ${name}`);
    }
    const data = this.read();
    data[name] = [...(data[name] || []), record];
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    return record;
  }
  updateCollection(name, id, changes) {
    if (!['feedback', 'courseRegistrations', 'examApplications', 'revaluationRequests'].includes(name)) {
      throw new Error(`Unknown student service collection: ${name}`);
    }
    const data = this.read();
    const records = data[name] || [];
    const index = records.findIndex(record => record.id === id);
    if (index < 0) return null;
    records[index] = { ...records[index], ...changes };
    data[name] = records;
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    return records[index];
  }
  save(students) { const data = this.read(); data.students = students; fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2)); }
  saveLeaves(leaveRequests) { const data = this.read(); data.leaveRequests = leaveRequests; fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2)); }
  create(student) { const students = this.all(); students.unshift(student); this.save(students); return student; }
  update(id, changes) { const students = this.all(), index = students.findIndex(s => s.id === id); if (index < 0) return null; students[index] = { ...students[index], ...changes }; this.save(students); return students[index]; }
  remove(id) { const students = this.all(), next = students.filter(s => s.id !== id); if (next.length === students.length) return false; this.save(next); return true; }
  createLeave(request) { const requests = this.allLeaves(); requests.unshift(request); this.saveLeaves(requests); return request; }
  updateLeave(id, changes) { const requests = this.allLeaves(), index = requests.findIndex(request => request.id === id); if (index < 0) return null; requests[index] = { ...requests[index], ...changes }; this.saveLeaves(requests); return requests[index]; }
}
