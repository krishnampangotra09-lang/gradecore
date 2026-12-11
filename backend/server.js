import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleStudentRoutes } from './routes/studentRoutes.js';
import { studentStore } from './models/Student.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const frontend=path.join(root,'frontend','dist');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon'};
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,`http://${req.headers.host||'localhost'}`);
  if(url.pathname.startsWith('/api/'))return handleStudentRoutes(req,res,url);
  const base=fs.existsSync(path.join(frontend,'index.html'))?frontend:path.join(root,'frontend');
  let file=path.resolve(base,'.'+decodeURIComponent(url.pathname));
  if(file!==base&&!file.startsWith(base+path.sep)){res.writeHead(403);return res.end('Forbidden');}
  if(!path.extname(file))file=path.join(base,'index.html');
  fs.readFile(file,(error,contents)=>{if(error){res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});return res.end('GradeCore frontend not found. Start the Vite development server in frontend/ or run npm run build first.');}res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(contents);});
});
const port=Number(process.env.PORT||3000);
try {
  await studentStore.connect();
  server.listen(port,'0.0.0.0',()=>console.log(`GradeCore API ready at http://localhost:${port}`));
} catch (error) {
  console.error('Unable to connect to MongoDB:', error.message);
  await studentStore.close();
  process.exitCode = 1;
}
