# S-VYASA DHI Portal — Complete API Catalog

Discovered from the live S-VYASA DHI Student Portal (`https://svyasauniversity.dhi-edu.com/svyasa_svyasa/`).

## Base URLs & Required Headers

| Service | Base URL |
|---|---|
| **Keycloak / OIDC Auth** | `https://auth.dhi-edu.com/auth/realms/svyasauniversity/protocol/openid-connect` |
| **Main DHI ERP API** | `https://svyasauniversity.dhi-edu.com/dhiapiserver/api` |
| **MCQ / Feedback API** | `https://mcq.dhi-edu.com/mcqapiserver/api` |

### Required Headers (ERP & MCQ APIs)
```http
Authorization: Bearer <access_token>
tenant-id: svyasa_svyasa
academic-type: COLLEGE
Content-Type: application/json
```

---

## 1. Authentication & OIDC (`auth.dhi-edu.com`)

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/.well-known/openid-configuration` | OIDC discovery metadata (supports `authorization_code`, `refresh_token`, `password`, `implicit`, `client_credentials`, PKCE `S256`) |
| `GET` | `/auth` | OIDC Authorization endpoint (`client_id=svyasa_svyasa`, `response_type=code`, `scope=openid`, `code_challenge_method=S256`) |
| `POST` | `/token` | Token exchange (`authorization_code` + `code_verifier`, `password` direct grant, or `refresh_token`) |
| `GET` | `/userinfo` | OIDC UserInfo endpoint |
| `GET` | `/logout` | End session / Keycloak logout |

---

## 2. Shell, Auth Hydration, Config & Notifications

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/login/kc-init?college={tenantId}` | Fetch Keycloak `realm`, `resource`, `auth-server-url`, `ssl-required` |
| `GET` | `/login/kcuser?college={tenantId}` | Hydrate authenticated student profile (`id`, `usn`, `degreeId`, `termNumber`, `courseEnrollmentDetails[]`, etc.) and set `JSESSIONID` |
| `POST` | `/routing-config/auth-guard` | Route authorization check (`{ id, email, root, currentRole }`) |
| `GET` | `/navigationbarconfig/get-leftnav-items-for-user?userid={id}&usertype=STUDENT&rolename=STUDENT&platform=WEB&microfrontendtype=MY_PROFILE&microFrontend=true` | Left sidebar navigation tree |
| `GET` | `/nomenclatureconfig/useritems?userid={id}&usertype=STUDENT&rolename=STUDENT&microFrontend=true&microfrontendtype=MY_PROFILE&platform=WEB` | Navigation items + dashboard widget definitions |
| `GET` | `/backgroundimageconfig/header/collegeinfo` | Header logos, college name, and `uiConfigMap` feature flags |
| `GET` | `/college` | Full institution & degree metadata |
| `GET` | `/helpdesk/getinfo` | Help desk emails and contact numbers |
| `GET` | `/notifications/active/{userId}/{role}` | Active notifications count & list |
| `GET` | `/notifications/{userId}/{role}` | All notifications / circulars (`HTML` body, category, timestamps) |
| `GET` | `/admissioncommonconfig/getadmissioncommonconfig` | Currency, receipt templates, concession flags |
| `GET` | `/studentdataconfiguration/getstudentdataconfigurationbydegreeId?degreeid={degreeId}` | Payment gateway & fee component configuration |
| `GET` | `/duedatefine/find-all-due-date-and-fine-by-degree?degree={degreeId}` | Due date & fine rules (returns `400` if unconfigured) |
| `GET` | `/enrolmentformconfiguration/getenrollmentformconfigurationbydegreeId?degreeid={degreeId}` | Enrollment form configuration (returns `400` if unconfigured) |

---

## 3. Dashboard Widgets

| Method | Endpoint | Widget |
|---|---|---|
| `GET` | `/attendances/students/courses?studentid={id}&academicyear={year}` | My Attendance summary per course |
| `GET` | `/studentdashboard/dashboardia?studentid={id}&academicyear={year}&degreeid={deg}&degreebatch={batch}&deptid={dept}&termno={term}&scheme={scheme}&section={sec}&assessment-type=INTERNAL_ASSESSMENT&oa-type=INTERNAL_ASSESSMENT` | IA Score matrix |
| `GET` | `/notifications/{userId}/STUDENT` | Alerts widget |
| `GET` | `/studentdashboard/studenttimetabllewidgetinfo?studentid={id}&academicyear={year}&termNumber={term}&deptid={dept}&degreeid={deg}&section={sec}&day={DayName}&termBatch={batch}&scheme={scheme}` | Today's Class Timetable |
| `GET` | `/hoddashboard/calendarevents?deptid={dept}&degree={deg}&degreebatch={batch}&id={userId}` | Calendar of Events |
| `GET` | `/studentdashboard/getlessonplan?academicyear={year}&degreeid={deg}&deptid={dept}&semid={term}&section={sec}&studentid={id}&category=ALL&degreebatch={batch}` | Lesson Plan module completion |

---

## 4. Attendance

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/studentatndconfig/findattendanceconfigbydegree?degreeid={deg}&degreebatch={batch}` | Attendance criteria & shortage threshold |
| `GET` | `/enrollments/studentbyid?studentid={id}` | All enrolled courses across terms |
| `GET` | `/attendances/students/monthforall?academicyear={year}&studentid={id}` | Available attendance months |
| `GET` | `/daywisestudentattendances/getStudentInfo-coursewise?academicYear={year}&degreeId={deg}&deptId={dept}&degreeBatch={batch}&scheme={scheme}&termNumber={term}&section={sec}&candidateId={candId}` | Day-wise attendance (when enabled) |
| `GET` | `/attendances/students/bargraph?academicyear={year}&studentid={id}&month={ALL\|MONTH}` | Overall & course-wise attendance bar chart data |
| `GET` | `/attendances/students/overall?academicyear={year}&coursecode={code}&studentid={id}` | Month-by-month trend for a selected course |
| `GET` | `/attendances/students/monthattendance?academicyear={year}&coursecode={code}&month={MONTH}&studentid={id}` | Day-by-day calendar status for a course & month |

---

## 5. Fees, Transactions & Receipts

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/studentprofile/get-student-fee-details?id={id}&role=STUDENT` | High-level fee summary & term balances |
| `GET` | `/reports/get-fee-details-data-config-wise?id={id}&role=STUDENT` | Detailed component breakdown across all semesters |
| `GET` | `/studentlogin-fee-detail/getInstallmentPlan?studentId={id}` | Installment schedule |
| `GET` | `/reports/getalltransactionsinascendingorderbycandidateig?candidateId={candId}` | Chronological payment transactions & modes |
| `GET` | `/studentreceipts?id={candId}` | Generated fee receipts |
| `GET` | `/feereceipttemplate/getreceiptshowstatus?name={receiptName}&degreeid={deg}&studentid={usn}&heading={heading}` | Receipt display configuration flags |
| `GET` | `/studentdataconfiguration/getstudentdataconfiguration` | Global student data configuration |

---

## 6. Course Enrollment

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/enrollments/student?academicyear={year}&degreeid={deg}&semid={term}&studentid={id}&degreebatch={batch}&scheme={scheme}&deptid={dept}&section={sec}` | Enrolled courses for selected semester |
| `GET` | `/courseenrollments/checkenrollmentblocked?studentid={id}` | Check if enrollment is blocked |
| `GET` | `/courseenrollmentconfig/check-category-wise-enrollment?studentid={id}` | Category-wise enrollment flag |
| `GET` | `/courseenrollments/student?academicyear={year}&degreeid={deg}&termnumber={term}&termtype=Semester&scheme={scheme}&studentid={id}&specialization=&section={sec}&status=REGULAR&degreebatch={batch}&deptid={dept}` | Available regular courses to enroll |
| `GET` | `/courseenrollments/checkEligibleToRegisterForFastTrack?studentid={id}` | Fast-track eligibility |
| `GET` | `/courseenrollments/checkEligibiltyForBacklogRegistration?studentid={id}` | Backlog registration eligibility |
| `GET` | `/courseenrollments/specializations?degreeid={deg}` | Specializations list |
| `GET` | `/studentapplication/getacademicdegreesandcollege` | Academic degrees & college info |

---

## 7. Timetable, Assessment Schedules & Events

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/timetable/student?studentid={id}&academicyear={year}&termNumber={term}&deptid={dept}&degreeid={deg}&section={sec}&day={Day}&termBatch={batch}&scheme={scheme}` | Day-wise class timetable |
| `GET` | `/timetable/getdays?degreeid={deg}&deptid={dept}&termnumber={term}&academicyear={year}&section={sec}&scheme={scheme}&degreebatch={batch}` | Active days of week |
| `GET` | `/timetable/studentweekview?studentid={id}&academicyear={year}&termNumber={term}&deptid={dept}&degreeid={deg}&section={sec}&termBatch={batch}&scheme={scheme}&weeknumber={wk}` | Full weekly timetable grid |
| `GET` | `/internal-assessment/score/student/getSubAssessmentTypes?degreeid={deg}&deptid={dept}&termno={term}&academicyear={year}&section={sec}&scheme={scheme}&degreebatch={batch}&assessmentType={INTERNAL_ASSESSMENT\|OTHER_ASSESSMENT}` | Assessment subtypes (`INTERNAL_ASSESSMENT`, `CIA`, etc.) |
| `GET` | `/internal-assessment/score/student/assessmentNumbers?degreeid={deg}&termno={term}&academicyear={year}&deptid={dept}&scheme={scheme}&degreebatch={batch}&section={sec}&assessment-type={type}&oa-type={subType}` | Assessment numbers map |
| `POST` | `/internal-assessment/score/student/schedule?studentid={id}&degreeid={deg}&termno={term}&academicyear={year}&section={sec}&assessmentSubType={sub}&assessmentType={type}&deptid={dept}&scheme={scheme}&degreebatch={batch}` | Assessment schedule (Body: `string[]` of assessment numbers) |
| `GET` | `/internal/getqpandstudentevalstatus?id={assessmentId}&studentid={id}` | Question paper & answer sheet evaluation status |
| `GET` | `/report-config/reportconfigbydegreeid/{deg}` | Report configurations for degree |
| `GET` | `/calendarevents/calendareventsbycategory?deptid={dept}&category=ALL&degreeid={deg}&id={userId}` | Calendar events by category |
| `GET` | `/commondropdown/getallactiveacademicyearsdeptadmin?degreeid={deg}` | Active academic years |
| `GET` | `/holidays/getholidaybydegree?degreeid={deg}` | Holidays calendar |

---

## 8. Lesson Plan

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/facultycoursemerge/student-enrollment?studentid={id}&featurename=LESSON_PLAN` | Courses with lesson plans |
| `GET` | `/lessonplan/lessonexecution/lessonplanforstudent?academicyear={year}&degreeid={deg}&termnumber={term}&deptid={dept}&coursecode={code}&scheme={scheme}&section={sec}&coursesubtype={THEORY\|LAB}` | Detailed lessons, COs, materials & status |
| `GET` | `/lessonplan/lessonexecution/lessonplandownloadpdf?id={lessonPlanId}` | Lesson plan PDF download |

---

## 9. Scores & Results (IA, OA, University Exam, Lab, CIA Overall)

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/iareportconfigurations/getiareportconfigurations?degreeid={deg}&degreeBatch={batch}` | IA report config |
| `GET` | `/courseenrollmentconfig/course-groups?degreeid={deg}&degreebatch={batch}&academicyear={year}&deptid={dept}&termnumber={term}&scheme={scheme}` | Course group filters |
| `GET` | `/internal-assessment/score/student/graph?studentid={id}&degreeid={deg}&termno={term}&academicyear={year}&assessmentnumber={num}&deptid={dept}&scheme={scheme}&degreebatch={batch}&section={sec}&assessment-type={type}&selectedcoursegroup=ALL&oa-type={subType}` | Subject & question-wise IA/OA marks + section rank |
| `GET` | `/internal-assessment/score/student/getOverAllScore?studentid={id}&degreeid={deg}&termno={term}&academicyear={year}&deptid={dept}&scheme={scheme}&degreebatch={batch}&section={sec}&assessment-type={type}&oa-type={subType}&selectedcoursegroup=ALL` | Overall matrix across all IA/OA numbers |
| `GET` | `/university-exam/score/students/termsforstudentfromue?degree={deg}&degreebatch={batch}&academicyear={year}&studentid={id}` | Terms & exam identifiers with published UE results |
| `GET` | `/university-exam/score/students/{studentId}?academicyear={year}&degree={deg}&departmentid={dept}&termNumber={term}&scheme={scheme}&examid={examId}&usn={usn}` | University exam grades, SGPA, CGPA, credits, backlogs |
| `GET` | `/university-exam/score/students/download/` | UE Marks Card PDF download |
| `GET` | `/university-exam/schedule/student/list?academicyear={year}` | University exam timetable |
| `GET` | `/lab/studentExperimentMarks?degree={deg}&deptid={dept}&coursecode={code}&termBatch={batch}&studentid={id}&syllabusscheme={scheme}&batch={batchNum}&coursesubtype=LAB&termnumber={term}` | Lab experiment marks & aggregate |
| `GET` | `/assessmentreport/assessmentScoreForStudent?studentId={id}&degreeId={deg}&termNumber={term}&academicYear={year}&deptId={dept}&scheme={scheme}&degreeBatch={batch}&section={sec}` | CIA Overall consolidated scores |

---

## 10. Mentoring

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/mentoring/mentorbymentee/{studentId}/{deptOrAdmissionDept}/{degreeId}` | Assigned faculty mentor(s) |
| `GET` | `/mentoring/meetingDetilas/{studentId}/{facultyId}/{deptId}/{degreeId}` | Mentoring session log & action items |

---

## 11. Exam Registration & Revaluation

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/exam-registration/get-student-data?usn={usn}` | Student profile for exam registration |
| `GET` | `/exam-registration/student-data?degreeid={deg}&degreebatch={batch}&scheme={scheme}&termNumber={term}&academicyear={year}` | Current exam identifier & type |
| `GET` | `/termdetail/get-current-examterms?id={id}&academicyear={year}` | Current exam terms |
| `GET` | `/termdetail/get-current-exam-identifiers?academicyear={year}&degreeid={deg}&degreebatch={batch}&termnumber={term}&scheme={scheme}` | Exam identifiers |
| `GET` | `/exam-application-config/get-configuration?academicyear={year}&degreeid={deg}&degreebatch={batch}&examId={examId}&examType=REGULAR&termNumber={term}&scheme={scheme}` | Exam registration rules & dates |
| `GET` | `/exam-registration/registration?usn={usn}&examidentifier={examId}&termnumber={term}&scheme={scheme}&examinationtype=REGULAR&academicyear={year}&courseTermNumber=null&degreeBatch={batch}` | Eligible & applied exam courses |
| `GET` | `/exam-registration/check-payment-iscaptured-not` | Payment capture status |
| `GET` | `/exam-registration/fetch-gateway-name?degreeId={deg}` | Payment gateway (`RAZORPAY`) |
| `GET` | `/exam-registration/get-course-options` | Exam course options |
| `GET` | `/college/details` | College details for exam portal |
| `GET` | `/studentseligibility/get-exam-attendance-configuration` | Exam attendance eligibility rules |
| `GET` | `/revaluationdetails/fetch-revaluation-types` | Revaluation types (Revaluation, Challenge, Photocopy, Recheck) |

---

## 12. Feedback (`mcq.dhi-edu.com/mcqapiserver/api`)

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/feedbackquestionbank/getcurrentrolebasedonrespondant?academic_year={year}&degree_id={deg}&degree_batch={batch}&dept_id={dept}&current_role=STUDENT&user_id={id}&term_number={term}` | Active feedback templates for student |
| `GET` | `/feedback-conduct-test/get-view-test?studentid={id}&headertype=ACADEMIC&masterConfigId={cfgId}&termnumber={term}&scheme={scheme}&academicyear={year}&section={sec}&deptid={dept}` | Course/faculty feedback list & questions |
| `GET` | `/feedbackquestionbank/getallacademicyear` | Academic years for feedback |

---

## 13. Student Data Update / Profile

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/student-data-approval/student-form` | Full student master record JSON |
| `GET` | `/studentregistrationformconfiguration/getstudentregformconfigbydegreeid?degreeId={deg}&role=STUDENT&formname=REGULAR_REGISTRATION` | Field visibility & editability rules |
| `GET` | `/studentregistrationformconfiguration/getalldropdownsforform?degreeId={deg}` | Country/state/district dropdowns |
| `POST` | `/preAdmissionBasicConfig/image` | Fetch base64 student photo (`{ objectId }`) |
| `GET` | `/studentdataconfiguration/getfilteredstudentdataconfigurationbydegreeId?degreeid={deg}` | Filtered student data config |
| `GET` | `/years` | Academic/calendar years |
| `GET` | `/college/acadamicLevelType` | Academic level types |
| `GET` | `/studentbasicconfiguration/get-education-qualification-marks-types` | Marks types (`CGPA`, `%`, etc.) |
