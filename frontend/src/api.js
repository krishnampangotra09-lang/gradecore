const BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
async function request(path, options = {}) {
  const token = sessionStorage.getItem('gradecore_token');
  const response = await fetch(`${BASE}${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } });
  const data = await response.json().catch(() => ({}));
  if (response.status === 401 && path !== '/auth/login') {
    sessionStorage.removeItem('gradecore_token');
    window.dispatchEvent(new Event('gradecore:unauthorized'));
  }
  if (!response.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}
export const api = {
  login: (email,password,role='teacher') => request('/auth/login', { method:'POST', body:JSON.stringify({email,password,role}) }),
  me: () => request('/auth/me'),
  logout: () => request('/auth/logout', { method:'POST' }),
  studentPortal: () => request('/student/portal'),
  submitLeave: (data) => request('/student/leaves', { method:'POST', body:JSON.stringify(data) }),
  submitStudentService: (service,data) => {
    const paths={feedback:'/student/feedback',registration:'/student/course-registration',exam:'/student/exam-application',revaluation:'/student/revaluation'};
    if(!paths[service])throw new Error('Unknown student service.');
    return request(paths[service], { method:'POST', body:JSON.stringify(data) });
  },
  studentServiceRequests: () => request('/student-service-requests'),
  reviewStudentServiceRequest: (type,id,status) => request(`/student-service-requests/${type}/${encodeURIComponent(id)}`, { method:'PATCH', body:JSON.stringify({status}) }),
  leaves: (status='') => request(`/leaves?${new URLSearchParams(status?{status}:{})}`),
  reviewLeave: (id,status) => request(`/leaves/${id}`, { method:'PATCH', body:JSON.stringify({status}) }),
  attendance: (date,period) => request(`/attendance?${new URLSearchParams({date,period:String(period)})}`),
  saveAttendance: (date,period,records) => request('/attendance', { method:'PUT', body:JSON.stringify({date,period,records}) }),
  dashboard: () => request('/dashboard'), courses: () => request('/courses'),
  students: (params = {}) => request(`/students?${new URLSearchParams(Object.entries(params).filter(([, value]) => value))}`),
  createStudent: (data) => request('/students', { method: 'POST', body: JSON.stringify(data) }),
  updateStudent: (id, data) => request(`/students/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteStudent: (id) => request(`/students/${id}`, { method: 'DELETE' }),
};
