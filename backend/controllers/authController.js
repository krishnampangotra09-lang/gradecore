import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { studentStore as students } from '../models/Student.js';

const scrypt = promisify(crypto.scrypt);
const teacherEmail = (process.env.MELBOURNE_TEACHER_EMAIL || 'teacher@melbourne.edu').trim().toLowerCase();
const teacherName = process.env.MELBOURNE_TEACHER_NAME || 'Priya Sharma';
const teacherPassword = process.env.MELBOURNE_TEACHER_PASSWORD || (process.env.NODE_ENV === 'production' ? '' : 'MelbourneTeach@2026');
const studentPassword = process.env.MELBOURNE_STUDENT_PASSWORD || (process.env.NODE_ENV === 'production' ? '' : 'MelbourneStudent@2026');
if (!teacherPassword || !studentPassword) {
  throw new Error('Set MELBOURNE_TEACHER_PASSWORD and MELBOURNE_STUDENT_PASSWORD before starting in production.');
}
const teacherSalt = process.env.MELBOURNE_PASSWORD_SALT || crypto.randomBytes(16).toString('hex');
const studentSalt = process.env.MELBOURNE_STUDENT_PASSWORD_SALT || crypto.randomBytes(16).toString('hex');
const teacherHash = crypto.scryptSync(teacherPassword, teacherSalt, 64);
const studentHash = crypto.scryptSync(studentPassword, studentSalt, 64);
const sessions = new Map();
const SESSION_MS = 8 * 60 * 60 * 1000;

export const authController = {
  async login(input) {
    const email = String(input.email || '').trim().toLowerCase();
    const password = String(input.password || '');
    const role = input.role === 'student' ? 'student' : 'teacher';

    if (role === 'teacher') {
      const candidate = await scrypt(password, teacherSalt, 64);
      const passwordMatches = crypto.timingSafeEqual(candidate, teacherHash);
      if (email !== teacherEmail || !passwordMatches) return { status: 401, error: 'That email and password do not match.' };
      return this.startSession({ role, name: teacherName, email });
    }

    const student = students.all().find(record => record.email.toLowerCase() === email && record.status === 'Active');
    const candidate = await scrypt(password, studentSalt, 64);
    const passwordMatches = crypto.timingSafeEqual(candidate, studentHash);
    if (!student || !passwordMatches) return { status: 401, error: 'That student email and password do not match.' };
    return this.startSession({ role, id: student.id, name: student.name, email: student.email });
  },
  startSession(user) {
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = Date.now() + SESSION_MS;
    sessions.set(token, { user, expiresAt });
    return { status: 200, token, expiresAt, user };
  },
  userFor(token) {
    const session = sessions.get(token);
    if (!session) return null;
    if (session.expiresAt < Date.now()) { sessions.delete(token); return null; }
    return session.user;
  },
  logout(token) { if (token) sessions.delete(token); },
};
