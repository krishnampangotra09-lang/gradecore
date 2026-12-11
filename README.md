# GradeCore · Melbourne University

Melbourne Universitys faculty and student portal for academic results, fee summaries, and leave requests.

## Start the app

You need Node.js 20.19 or newer and a running MongoDB server. The backend connects to `mongodb://127.0.0.1:27017/gradecore` by default. To use MongoDB Atlas or another server, set `MONGODB_URI` in the environment before starting the backend. `MONGODB_DB` can optionally override the database name in the URI.

Open two terminals in this `GradeCore` folder.

In the first terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the local address Vite prints (normally `http://localhost:5173`). In the second terminal:

```powershell
cd backend
npm run dev
```

The API listens at `http://localhost:3000`. Vite forwards `/api` requests to it while developing.

## Demo sign-in

Choose **Faculty** or **Student** on the sign-in screen.

- **Faculty:** `teacher@melbourne.edu` / `MelbourneTeach@2026`
- **Student:** `ananya.iyer@melbourne.edu` / `MelbourneStudent@2026`

The student demo password works for all active sample student accounts. Student sample fee figures, payment dates, marks, and leave requests are demonstration datanot real university records.

Set `MELBOURNE_TEACHER_NAME`, `MELBOURNE_TEACHER_EMAIL`, and `MELBOURNE_TEACHER_PASSWORD` before starting the backend to change the demo faculty account. Set `MELBOURNE_STUDENT_PASSWORD` to change the shared student demo password. These credentials are for local demos; use a database, individual student passwords, and HTTPS for a real deployment. Sessions expire after eight hours or when the backend restarts.

Student records, attendance, leave requests, and student service requests are stored in MongoDB. On first startup, if the MongoDB database has no students, GradeCore imports `backend/data/gradecore.json` when present; otherwise it creates the sample Melbourne records. The initial roster is extended to 60 records with clearly marked demo students (`demoRecord: true`), and existing students are migrated to Class 12. The JSON file is only used for this one-time bootstrap and is not updated after startup. The roster is limited to 60 students; deactivating a student keeps their record in the class roster. Generated demo records use fictional identities, example grades/fees, and the shared student demo password for active accounts.

## Production build

```powershell
cd frontend
npm install
npm run build
cd ../backend
npm start
```

The backend serves the built site and API together at `http://localhost:3000`. Set `PORT` to change the port.

## Deploy online with Render

GradeCore is configured as one Render web service by [`render.yaml`](./render.yaml): its build installs both apps and builds the React site, and the backend serves that site and API from the same public URL.

1. Create a MongoDB Atlas cluster and database user. Add `0.0.0.0/0` to Atlas network access so Render can connect (Render's outbound IPs may change). Use a strong, unique database password and copy the Atlas connection string. **Do not commit or share the connection string.**
2. Push this repository to GitHub. The `.gitignore` excludes dependencies, build output, local settings, and `backend/data/*.json`. **Do not upload the data JSON file:** it may contain student names, emails, grades, and fee records.
3. In Render, select **New → Blueprint**, connect the GitHub repository, and let Render load `render.yaml` from the repository root.
4. When prompted, enter the Atlas URI for `MONGODB_URI` (replace `<password>` with the database user's password), plus new values for `MELBOURNE_TEACHER_PASSWORD` and `MELBOURNE_STUDENT_PASSWORD`. Enter these as Render secrets, not in source files or chat. Production startup fails if either app password is missing.
5. Deploy. When the build succeeds, open the `onrender.com` URL shown in Render and try both sign-in roles. Render provides `PORT`; the blueprint sets the database name to `gradecore`.

Records persist in MongoDB across deploys and restarts; a Render persistent disk is not needed for application data. Render's free web services can spin down when idle, so the first page load may take about a minute. [Render web service behavior](https://render.com/docs/faq).

Render's free web services can spin down when idle, so the first page load may take about a minute; open the site shortly before presenting. [Render web service behavior](https://render.com/docs/faq).

The student accounts currently share one demo password, and the fee figures are sample data. This setup is suitable for a project presentation, not for real student records. A public production release should use individual student credentials, a secured managed database, HTTPS, and proper account and payment controls.

## What the portal includes

- Public Melbourne landing page with layered 3D effects and a scroll-driven story.
- College-style landing page with clear Faculty and Student login buttons, academic highlights, and student-life links.
- Separate faculty and student sign-in experiences.
- Faculty dashboard, searchable student directory, and gradebook with CSV export.
- One Class 12 roster of 60 students, with faculty attendance marking for each of the eight scheduled periods.
- Inline teacher mark entry with automatic total, percentage, and letter-grade calculation.
- Student dashboard with semester results and individual course marks.
- Student fee summary showing total, amount paid, and balance due.
- Student leave applications, filterable leave-status history, and a faculty review page to approve or decline requests.
- Student hub with profile, fee statement printing, class results, attendance and mentor status, saved feedback, course-registration requests, exam applications, re-valuation requests, and a short interactive quiz.
- Faculty attendance is stored by date and period, and appears in each student's attendance view. Fee payments are not processed in the portal; mentor information appears only when records are provided.
- Protected API routes that distinguish faculty access from student access.

## API routes

All routes below require a bearer token except `POST /api/auth/login`.

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | Public | Sign in with email, password, and role |
| `GET` | `/api/auth/me` | Signed in | Check the current session |
| `POST` | `/api/auth/logout` | Signed in | End the session |
| `GET` | `/api/student/portal` | Student | View own profile, results, fees, and service history |
| `POST` | `/api/student/leaves` | Student | Submit a leave request |
| `POST` | `/api/student/feedback` | Student | Save feedback |
| `POST` | `/api/student/course-registration` | Student | Request course registration |
| `POST` | `/api/student/exam-application` | Student | Submit an exam application |
| `POST` | `/api/student/revaluation` | Student | Request a grade review |
| `GET` | `/api/leaves` | Faculty | View and filter leave requests |
| `PATCH` | `/api/leaves/:id` | Faculty | Approve or reject a request |
| `GET` | `/api/student-service-requests` | Faculty | View feedback and student service requests |
| `PATCH` | `/api/student-service-requests/:type/:id` | Faculty | Approve or reject a course, exam, or re-valuation request |
| `GET` | `/api/attendance?date=YYYY-MM-DD&period=1` | Faculty | Load Class 12 attendance for a date and period |
| `PUT` | `/api/attendance` | Faculty | Save Present/Absent marks for the complete roster |
| `GET` | `/api/dashboard` | Faculty | Dashboard summaries |
| `GET` | `/api/courses` | Faculty | Course list |
| `GET` | `/api/students` | Faculty | Search and filter student records |
| `POST` | `/api/students` | Faculty | Add a student |
| `PUT` | `/api/students/:id` | Faculty | Edit a student or marks |
| `DELETE` | `/api/students/:id` | Faculty | Remove a student record |

## Grade scale

`A` = 90100 · `B` = 8089 · `C` = 7079 · `D` = 6069 · `F` = below 60. The overall percentage is the four subject marks divided by 400. An active student with an overall average below 70 is counted at risk.
