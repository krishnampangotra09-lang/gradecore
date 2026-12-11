import { studentController } from '../controllers/studentController.js';
import { authController } from '../controllers/authController.js';

const json = (res, status, body) => { res.writeHead(status, { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store', 'Access-Control-Allow-Origin':'*' }); res.end(JSON.stringify(body)); };
const apiError = (res, error) => {
  const status = error.status || (error.code === 11000 ? 409 : 500);
  if (status === 500) console.error('API request failed:', error);
  return json(res, status, { error: status === 500 ? 'An internal error occurred.' : error.message });
};
const bodyOf = req => new Promise((resolve,reject)=>{let body='';req.on('data',chunk=>{body+=chunk;if(body.length>1e6)reject(Object.assign(new Error('Request too large'),{status:413}));});req.on('end',()=>{try{resolve(JSON.parse(body||'{}'));}catch{reject(Object.assign(new Error('Invalid JSON'),{status:400}));}});});
export async function handleStudentRoutes(req,res,url) {
  res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET,POST,PUT,PATCH,DELETE,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');
  if(req.method==='OPTIONS'){res.writeHead(204);return res.end();}
  if(url.pathname==='/api/auth/login'&&req.method==='POST'){try{const result=await authController.login(await bodyOf(req));return json(res,result.status,result);}catch(e){return apiError(res,e);}}
  const token=(req.headers.authorization||'').startsWith('Bearer ')?req.headers.authorization.slice(7):'';
  if(url.pathname==='/api/auth/logout'&&req.method==='POST'){authController.logout(token);return json(res,200,{ok:true});}
  const user=authController.userFor(token);
  if(url.pathname==='/api/auth/me'&&req.method==='GET')return user?json(res,200,{user}):json(res,401,{error:'Your session has expired. Please sign in again.'});
  if(!user)return json(res,401,{error:'Please sign in to continue.'});
  if(user.role==='student'){
    if(url.pathname==='/api/student/portal'&&req.method==='GET'){const student=studentController.studentPortal(user.id);return student?json(res,200,{student}):json(res,404,{error:'Student record not found.'});}
    if(url.pathname==='/api/student/leaves'&&req.method==='POST'){try{const result=await studentController.createLeaveRequest(user.id,await bodyOf(req));return json(res,result.status,result);}catch(e){return apiError(res,e);}}
    const serviceRoutes={
      '/api/student/feedback':'feedback',
      '/api/student/course-registration':'course-registration',
      '/api/student/exam-application':'exam-application',
      '/api/student/revaluation':'revaluation',
    };
    if(serviceRoutes[url.pathname]&&req.method==='POST'){
      try{
        const result=await studentController.createStudentServiceRequest(user.id,serviceRoutes[url.pathname],await bodyOf(req));
        return json(res,result.status,result);
      }catch(e){return apiError(res,e);}
    }
    return json(res,403,{error:'This area is only available to faculty.'});
  }
  if(url.pathname==='/api/leaves'&&req.method==='GET')return json(res,200,{requests:studentController.leaveRequests(url.searchParams.get('status'))});
  if(url.pathname==='/api/attendance'&&req.method==='GET'){
    const result=studentController.attendance(url.searchParams.get('date'),url.searchParams.get('period'));
    return json(res,result.status,result);
  }
  if(url.pathname==='/api/attendance'&&req.method==='PUT'){
    try{
      const result=await studentController.saveAttendance(await bodyOf(req),user.name);
      return json(res,result.status,result);
    }catch(e){return apiError(res,e);}
  }
  if(url.pathname==='/api/student-service-requests'&&req.method==='GET')return json(res,200,{requests:studentController.studentServiceRequests()});
  const serviceReviewMatch=url.pathname.match(/^\/api\/student-service-requests\/(course-registration|exam-application|revaluation)\/([^/]+)$/);
  if(serviceReviewMatch&&req.method==='PATCH'){
    try{
      const result=await studentController.reviewStudentServiceRequest(serviceReviewMatch[1],decodeURIComponent(serviceReviewMatch[2]),await bodyOf(req),user.name);
      return json(res,result.status,result);
    }catch(e){return apiError(res,e);}
  }
  const leaveMatch=url.pathname.match(/^\/api\/leaves\/([^/]+)$/);
  if(leaveMatch&&req.method==='PATCH'){try{const result=await studentController.reviewLeaveRequest(decodeURIComponent(leaveMatch[1]),await bodyOf(req),user.name);return json(res,result.status,result);}catch(e){return apiError(res,e);}}
  if(url.pathname==='/api/courses'&&req.method==='GET')return json(res,200,{courses:['Mathematics','Science','English','History']});
  if(url.pathname==='/api/dashboard'&&req.method==='GET')return json(res,200,studentController.dashboard());
  if(url.pathname==='/api/students'&&req.method==='GET')return json(res,200,{students:studentController.list(url)});
  if(url.pathname==='/api/students'&&req.method==='POST'){try{const result=await studentController.create(await bodyOf(req));return json(res,result.status,result);}catch(e){return apiError(res,e);}}
  const match=url.pathname.match(/^\/api\/students\/([^/]+)$/);
  if(match&&req.method==='PUT'){try{const result=await studentController.update(decodeURIComponent(match[1]),await bodyOf(req));return json(res,result.status,result);}catch(e){return apiError(res,e);}}
  if(match&&req.method==='DELETE'){try{const result=await studentController.remove(decodeURIComponent(match[1]));return json(res,result.status,result);}catch(e){return apiError(res,e);}}
  return json(res,404,{error:'API route not found.'});
}
