import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MongoClient } from 'mongodb';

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
const COLLECTIONS = ['students', 'leaveRequests', 'feedback', 'courseRegistrations', 'examApplications', 'revaluationRequests', 'attendanceSessions'];

function initialData() {
  const data = fs.existsSync(DATA_FILE)
    ? JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'))
    : {
      students: initialStudents.map((row, index) => ({
        id: crypto.randomUUID(), name: row[0], email: row[1], className: '12', status: row[3],
        grades: Object.fromEntries(COURSES.map((course, i) => [course, row[4][i]])),
        fees: feeRecord(index),
        createdAt: new Date(Date.now() - index * 86400000).toISOString(),
        updatedAt: new Date().toISOString(),
      })),
    };
  for (const collection of COLLECTIONS) {
    if (!Array.isArray(data[collection])) data[collection] = [];
  }
  for (const student of data.students) {
    student.className = '12';
  }
  data.students.forEach((student, index) => {
    if (!student.fees) student.fees = feeRecord(index);
  });
  addDemoStudents(data);
  return data;
}

export class StudentStore {
  constructor() {
    this.client = null;
    this.db = null;
    this.data = Object.fromEntries(COLLECTIONS.map(name => [name, []]));
  }
  async connect() {
    if (this.db) return;
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/gradecore';
    this.client = new MongoClient(uri);
    await this.client.connect();
    this.db = this.client.db(process.env.MONGODB_DB || undefined);
    await this.db.collection('students').createIndex({ id: 1 }, { unique: true });
    await this.db.collection('students').createIndex({ email: 1 }, { unique: true });
    await this.db.collection('attendanceSessions').createIndex({ date: 1, period: 1 }, { unique: true });
    const seed = await this.db.collection('students').countDocuments() === 0 ? initialData() : null;
    for (const name of COLLECTIONS) {
      if (seed && await this.db.collection(name).countDocuments() === 0) {
        if (seed[name].length) await this.db.collection(name).insertMany(seed[name]);
      }
      this.data[name] = await this.db.collection(name).find({}, { projection: { _id: 0 } }).toArray();
    }
  }
  async close() {
    if (this.client) await this.client.close();
  }
  all() { return this.data.students; }
  allLeaves() { return this.data.leaveRequests; }
  allAttendanceSessions() { return this.data.attendanceSessions; }
  attendanceSession(date, period) {
    return this.allAttendanceSessions().find(session => session.date === date && session.period === period) || null;
  }
  async saveAttendanceSession(session) {
    await this.db.collection('attendanceSessions').replaceOne(
      { date: session.date, period: session.period },
      session,
      { upsert: true },
    );
    const sessions = this.data.attendanceSessions;
    const index = sessions.findIndex(item => item.date === session.date && item.period === session.period);
    if (index < 0) sessions.unshift(session);
    else sessions[index] = session;
    return session;
  }
  collection(name) {
    if (!['feedback', 'courseRegistrations', 'examApplications', 'revaluationRequests'].includes(name)) {
      throw new Error(`Unknown student service collection: ${name}`);
    }
    return this.data[name];
  }
  async appendToCollection(name, record) {
    if (!['feedback', 'courseRegistrations', 'examApplications', 'revaluationRequests'].includes(name)) {
      throw new Error(`Unknown student service collection: ${name}`);
    }
    await this.db.collection(name).insertOne(record);
    this.data[name].push(record);
    return record;
  }
  async updateCollection(name, id, changes) {
    if (!['feedback', 'courseRegistrations', 'examApplications', 'revaluationRequests'].includes(name)) {
      throw new Error(`Unknown student service collection: ${name}`);
    }
    const records = this.data[name];
    const index = records.findIndex(record => record.id === id);
    if (index < 0) return null;
    const result = await this.db.collection(name).updateOne({ id }, { $set: changes });
    if (!result.matchedCount) return null;
    records[index] = { ...records[index], ...changes };
    return records[index];
  }
  async create(student) {
    await this.db.collection('students').insertOne(student);
    this.data.students.unshift(student);
    return student;
  }
  async update(id, changes) {
    const index = this.data.students.findIndex(student => student.id === id);
    if (index < 0) return null;
    const result = await this.db.collection('students').updateOne({ id }, { $set: changes });
    if (!result.matchedCount) return null;
    this.data.students[index] = { ...this.data.students[index], ...changes };
    return this.data.students[index];
  }
  async remove(id) {
    const result = await this.db.collection('students').deleteOne({ id });
    if (!result.deletedCount) return false;
    this.data.students = this.data.students.filter(student => student.id !== id);
    return true;
  }
  async createLeave(request) {
    await this.db.collection('leaveRequests').insertOne(request);
    this.data.leaveRequests.unshift(request);
    return request;
  }
  async updateLeave(id, changes) {
    const index = this.data.leaveRequests.findIndex(request => request.id === id);
    if (index < 0) return null;
    const result = await this.db.collection('leaveRequests').updateOne({ id }, { $set: changes });
    if (!result.matchedCount) return null;
    this.data.leaveRequests[index] = { ...this.data.leaveRequests[index], ...changes };
    return this.data.leaveRequests[index];
  }
}

export const studentStore = new StudentStore();
