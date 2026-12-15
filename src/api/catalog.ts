import type { ApiCatalogEntry } from '../types/dhi';
import { TENANT_ID } from './config';

function qp(params: Record<string, string | number | boolean | undefined | null>) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null) search.set(k, String(v));
  });
  return search.toString();
}

export const API_CATALOG: ApiCatalogEntry[] = [
  // Shell & Config
  {
    id: 'kc-init',
    module: 'Auth & Shell',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/login/kc-init?college={tenantId}',
    description: 'Fetch Keycloak realm & client config for tenant',
    buildPath: () => ({ path: `/login/kc-init?${qp({ college: TENANT_ID })}` }),
  },
  {
    id: 'kcuser',
    module: 'Auth & Shell',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/login/kcuser?college={tenantId}',
    description: 'Hydrate authenticated student profile & enrollment terms',
    buildPath: () => ({ path: `/login/kcuser?${qp({ college: TENANT_ID })}` }),
  },
  {
    id: 'college-header',
    module: 'Auth & Shell',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/backgroundimageconfig/header/collegeinfo',
    description: 'College branding, logos, and uiConfigMap flags',
    buildPath: () => ({ path: '/backgroundimageconfig/header/collegeinfo' }),
  },
  {
    id: 'college-info',
    module: 'Auth & Shell',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/college',
    description: 'Full institution details & degree catalog',
    buildPath: () => ({ path: '/college' }),
  },
  {
    id: 'helpdesk',
    module: 'Auth & Shell',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/helpdesk/getinfo',
    description: 'Support emails and contact phone numbers',
    buildPath: () => ({ path: '/helpdesk/getinfo' }),
  },
  {
    id: 'left-nav',
    module: 'Auth & Shell',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/navigationbarconfig/get-leftnav-items-for-user',
    description: 'Sidebar navigation configuration for student role',
    buildPath: (u) => ({
      path: `/navigationbarconfig/get-leftnav-items-for-user?${qp({
        userid: u.id,
        usertype: 'STUDENT',
        rolename: 'STUDENT',
        platform: 'WEB',
        microfrontendtype: 'MY_PROFILE',
        microFrontend: true,
      })}`,
    }),
  },
  {
    id: 'nomenclature',
    module: 'Auth & Shell',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/nomenclatureconfig/useritems',
    description: 'Navigation nomenclature & dashboard widget list',
    buildPath: (u) => ({
      path: `/nomenclatureconfig/useritems?${qp({
        userid: u.id,
        usertype: 'STUDENT',
        rolename: 'STUDENT',
        microFrontend: true,
        microfrontendtype: 'MY_PROFILE',
        platform: 'WEB',
      })}`,
    }),
  },
  {
    id: 'notifications-active',
    module: 'Notifications',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/notifications/active/{userId}/STUDENT',
    description: 'Active unread notifications',
    buildPath: (u) => ({ path: `/notifications/active/${u.id}/STUDENT` }),
  },
  {
    id: 'notifications-all',
    module: 'Notifications',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/notifications/{userId}/STUDENT',
    description: 'All circulars & notifications',
    buildPath: (u) => ({ path: `/notifications/${u.id}/STUDENT` }),
  },

  // Dashboard
  {
    id: 'dash-attendance',
    module: 'Dashboard',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/attendances/students/courses',
    description: 'Course-wise attendance summary widget',
    buildPath: (u) => ({
      path: `/attendances/students/courses?${qp({ studentid: u.id, academicyear: u.academicYear })}`,
    }),
  },
  {
    id: 'dash-ia',
    module: 'Dashboard',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/studentdashboard/dashboardia',
    description: 'Dashboard Internal Assessment score matrix',
    buildPath: (u) => ({
      path: `/studentdashboard/dashboardia?${qp({
        studentid: u.id,
        academicyear: u.academicYear,
        degreeid: u.degreeId,
        degreebatch: u.degreeBatch,
        deptid: u.deptId,
        termno: u.termNumber,
        scheme: u.scheme,
        section: u.section,
        'assessment-type': 'INTERNAL_ASSESSMENT',
        'oa-type': 'INTERNAL_ASSESSMENT',
      })}`,
    }),
  },
  {
    id: 'dash-timetable',
    module: 'Dashboard',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/studentdashboard/studenttimetabllewidgetinfo',
    description: 'Today’s class timetable widget',
    buildPath: (u) => {
      const day = new Date().toLocaleDateString('en-US', { weekday: 'long' });
      return {
        path: `/studentdashboard/studenttimetabllewidgetinfo?${qp({
          studentid: u.id,
          academicyear: u.academicYear,
          termNumber: u.termNumber,
          deptid: u.deptId,
          degreeid: u.degreeId,
          section: u.section,
          day,
          termBatch: u.degreeBatch,
          scheme: u.scheme,
        })}`,
      };
    },
  },
  {
    id: 'dash-events',
    module: 'Dashboard',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/hoddashboard/calendarevents',
    description: 'Academic calendar events widget',
    buildPath: (u) => ({
      path: `/hoddashboard/calendarevents?${qp({
        deptid: u.deptId,
        degree: u.degreeId,
        degreebatch: u.degreeBatch,
        id: u.id,
      })}`,
    }),
  },
  {
    id: 'dash-lessonplan',
    module: 'Dashboard',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/studentdashboard/getlessonplan',
    description: 'Lesson plan module completion widget',
    buildPath: (u) => ({
      path: `/studentdashboard/getlessonplan?${qp({
        academicyear: u.academicYear,
        degreeid: u.degreeId,
        deptid: u.deptId,
        semid: u.termNumber,
        section: u.section,
        studentid: u.id,
        category: 'ALL',
        degreebatch: u.degreeBatch,
      })}`,
    }),
  },

  // Attendance
  {
    id: 'att-config',
    module: 'Attendance',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/studentatndconfig/findattendanceconfigbydegree',
    description: 'Attendance threshold & shortage criteria by degree',
    buildPath: (u) => ({
      path: `/studentatndconfig/findattendanceconfigbydegree?${qp({
        degreeid: u.degreeId,
        degreebatch: u.degreeBatch,
      })}`,
    }),
  },
  {
    id: 'att-months',
    module: 'Attendance',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/attendances/students/monthforall',
    description: 'Available months for attendance filtering',
    buildPath: (u) => ({
      path: `/attendances/students/monthforall?${qp({
        academicyear: u.academicYear,
        studentid: u.id,
      })}`,
    }),
  },
  {
    id: 'att-bargraph',
    module: 'Attendance',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/attendances/students/bargraph',
    description: 'Overall & subject-wise attendance summary + bar graph',
    buildPath: (u) => ({
      path: `/attendances/students/bargraph?${qp({
        academicyear: u.academicYear,
        studentid: u.id,
        month: 'ALL',
      })}`,
    }),
  },
  {
    id: 'att-enrollments',
    module: 'Attendance',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/enrollments/studentbyid',
    description: 'All enrolled courses for student across terms',
    buildPath: (u) => ({ path: `/enrollments/studentbyid?${qp({ studentid: u.id })}` }),
  },

  // Fees & Receipts
  {
    id: 'fees-summary',
    module: 'Fees & Receipts',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/studentprofile/get-student-fee-details',
    description: 'Student current year & termwise fee balances',
    buildPath: (u) => ({
      path: `/studentprofile/get-student-fee-details?${qp({ id: u.id, role: 'STUDENT' })}`,
    }),
  },
  {
    id: 'fees-configwise',
    module: 'Fees & Receipts',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/reports/get-fee-details-data-config-wise',
    description: 'Detailed component-wise fee ledger across semesters',
    buildPath: (u) => ({
      path: `/reports/get-fee-details-data-config-wise?${qp({ id: u.id, role: 'STUDENT' })}`,
    }),
  },
  {
    id: 'fees-installment',
    module: 'Fees & Receipts',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/studentlogin-fee-detail/getInstallmentPlan',
    description: 'Configured fee installment plan',
    buildPath: (u) => ({
      path: `/studentlogin-fee-detail/getInstallmentPlan?${qp({ studentId: u.id })}`,
    }),
  },
  {
    id: 'fees-transactions',
    module: 'Fees & Receipts',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/reports/getalltransactionsinascendingorderbycandidateig',
    description: 'Chronological payment transactions & modes',
    buildPath: (u) => ({
      path: `/reports/getalltransactionsinascendingorderbycandidateig?${qp({
        candidateId: u.candidateId,
      })}`,
    }),
  },
  {
    id: 'fees-receipts',
    module: 'Fees & Receipts',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/studentreceipts',
    description: 'Generated student fee receipts',
    buildPath: (u) => ({ path: `/studentreceipts?${qp({ id: u.candidateId })}` }),
  },
  {
    id: 'fees-admission-config',
    module: 'Fees & Receipts',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/admissioncommonconfig/getadmissioncommonconfig',
    description: 'Currency, concession & receipt template config',
    buildPath: () => ({ path: '/admissioncommonconfig/getadmissioncommonconfig' }),
  },

  // Course Enrollment
  {
    id: 'courses-enrolled',
    module: 'Courses',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/enrollments/student',
    description: 'Enrolled courses for selected academic year & semester',
    buildPath: (u) => ({
      path: `/enrollments/student?${qp({
        academicyear: u.academicYear,
        degreeid: u.degreeId,
        semid: u.termNumber,
        studentid: u.id,
        degreebatch: u.degreeBatch,
        scheme: u.scheme,
        deptid: u.deptId,
        section: u.section,
      })}`,
    }),
  },
  {
    id: 'courses-blocked',
    module: 'Courses',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/courseenrollments/checkenrollmentblocked',
    description: 'Check whether enrollment is blocked for student',
    buildPath: (u) => ({
      path: `/courseenrollments/checkenrollmentblocked?${qp({ studentid: u.id })}`,
    }),
  },
  {
    id: 'courses-regular',
    module: 'Courses',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/courseenrollments/student',
    description: 'Available regular courses to enroll',
    buildPath: (u) => ({
      path: `/courseenrollments/student?${qp({
        academicyear: u.academicYear,
        degreeid: u.degreeId,
        termnumber: u.termNumber,
        termtype: u.termType || 'Semester',
        scheme: u.scheme,
        studentid: u.id,
        specialization: '',
        section: u.section,
        status: 'REGULAR',
        degreebatch: u.degreeBatch,
        deptid: u.deptId,
      })}`,
    }),
  },

  // Timetable & Events
  {
    id: 'tt-days',
    module: 'Timetable & Events',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/timetable/getdays',
    description: 'Active working days for timetable',
    buildPath: (u) => ({
      path: `/timetable/getdays?${qp({
        degreeid: u.degreeId,
        deptid: u.deptId,
        termnumber: u.termNumber,
        academicyear: u.academicYear,
        section: u.section,
        scheme: u.scheme,
        degreebatch: u.degreeBatch,
      })}`,
    }),
  },
  {
    id: 'tt-day',
    module: 'Timetable & Events',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/timetable/student',
    description: 'Day-wise class timetable schedule',
    buildPath: (u) => {
      const day = new Date().toLocaleDateString('en-US', { weekday: 'long' });
      return {
        path: `/timetable/student?${qp({
          studentid: u.id,
          academicyear: u.academicYear,
          termNumber: u.termNumber,
          deptid: u.deptId,
          degreeid: u.degreeId,
          section: u.section,
          day,
          termBatch: u.degreeBatch,
          scheme: u.scheme,
        })}`,
      };
    },
  },
  {
    id: 'tt-week',
    module: 'Timetable & Events',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/timetable/studentweekview',
    description: 'Full weekly class timetable grid',
    buildPath: (u) => ({
      path: `/timetable/studentweekview?${qp({
        studentid: u.id,
        academicyear: u.academicYear,
        termNumber: u.termNumber,
        deptid: u.deptId,
        degreeid: u.degreeId,
        section: u.section,
        termBatch: u.degreeBatch,
        scheme: u.scheme,
        weeknumber: 0,
      })}`,
    }),
  },
  {
    id: 'events-all',
    module: 'Timetable & Events',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/calendarevents/calendareventsbycategory',
    description: 'College, department & university events calendar',
    buildPath: (u) => ({
      path: `/calendarevents/calendareventsbycategory?${qp({
        deptid: u.deptId,
        category: 'ALL',
        degreeid: u.degreeId,
        id: u.id,
      })}`,
    }),
  },
  {
    id: 'holidays',
    module: 'Timetable & Events',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/holidays/getholidaybydegree',
    description: 'Academic holidays list by degree',
    buildPath: (u) => ({
      path: `/holidays/getholidaybydegree?${qp({ degreeid: u.degreeId })}`,
    }),
  },

  // Lesson Plan
  {
    id: 'lp-courses',
    module: 'Lesson Plan',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/facultycoursemerge/student-enrollment',
    description: 'Courses enabled with lesson plans',
    buildPath: (u) => ({
      path: `/facultycoursemerge/student-enrollment?${qp({
        studentid: u.id,
        featurename: 'LESSON_PLAN',
      })}`,
    }),
  },

  // Scores & Assessments
  {
    id: 'ia-subtypes',
    module: 'Scores & Assessments',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/internal-assessment/score/student/getSubAssessmentTypes',
    description: 'Sub-assessment types for IA or OA',
    buildPath: (u) => ({
      path: `/internal-assessment/score/student/getSubAssessmentTypes?${qp({
        degreeid: u.degreeId,
        deptid: u.deptId,
        termno: u.termNumber,
        academicyear: u.academicYear,
        section: u.section,
        scheme: u.scheme,
        degreebatch: u.degreeBatch,
        assessmentType: 'INTERNAL_ASSESSMENT',
      })}`,
    }),
  },
  {
    id: 'ia-numbers',
    module: 'Scores & Assessments',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/internal-assessment/score/student/assessmentNumbers',
    description: 'Available IA/OA assessment numbers',
    buildPath: (u) => ({
      path: `/internal-assessment/score/student/assessmentNumbers?${qp({
        degreeid: u.degreeId,
        termno: u.termNumber,
        academicyear: u.academicYear,
        deptid: u.deptId,
        scheme: u.scheme,
        degreebatch: u.degreeBatch,
        section: u.section,
        'assessment-type': 'INTERNAL_ASSESSMENT',
        'oa-type': 'INTERNAL_ASSESSMENT',
      })}`,
    }),
  },
  {
    id: 'ia-schedule',
    module: 'Scores & Assessments',
    method: 'POST',
    service: 'DHI',
    pathTemplate: '/internal-assessment/score/student/schedule',
    description: 'IA/OA timetable schedule & QP availability',
    buildPath: (u) => ({
      path: `/internal-assessment/score/student/schedule?${qp({
        studentid: u.id,
        degreeid: u.degreeId,
        termno: u.termNumber,
        academicyear: u.academicYear,
        section: u.section,
        assessmentSubType: 'INTERNAL_ASSESSMENT',
        assessmentType: 'INTERNAL_ASSESSMENT',
        deptid: u.deptId,
        scheme: u.scheme,
        degreebatch: u.degreeBatch,
      })}`,
      body: ['1', '2'],
    }),
  },
  {
    id: 'ia-overall',
    module: 'Scores & Assessments',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/internal-assessment/score/student/getOverAllScore',
    description: 'Overall IA scores matrix across assessments',
    buildPath: (u) => ({
      path: `/internal-assessment/score/student/getOverAllScore?${qp({
        studentid: u.id,
        degreeid: u.degreeId,
        termno: u.termNumber,
        academicyear: u.academicYear,
        deptid: u.deptId,
        scheme: u.scheme,
        degreebatch: u.degreeBatch,
        section: u.section,
        'assessment-type': 'INTERNAL_ASSESSMENT',
        'oa-type': 'INTERNAL_ASSESSMENT',
        selectedcoursegroup: 'ALL',
      })}`,
    }),
  },
  {
    id: 'cia-overall',
    module: 'Scores & Assessments',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/assessmentreport/assessmentScoreForStudent',
    description: 'Consolidated CIA Overall score sheet',
    buildPath: (u) => ({
      path: `/assessmentreport/assessmentScoreForStudent?${qp({
        studentId: u.id,
        degreeId: u.degreeId,
        termNumber: u.termNumber,
        academicYear: u.academicYear,
        deptId: u.deptId,
        scheme: u.scheme,
        degreeBatch: u.degreeBatch,
        section: u.section,
      })}`,
    }),
  },
  {
    id: 'ue-terms',
    module: 'Scores & Assessments',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/university-exam/score/students/termsforstudentfromue',
    description: 'Published university exam terms for an academic year',
    buildPath: (u) => ({
      path: `/university-exam/score/students/termsforstudentfromue?${qp({
        degree: u.degreeId,
        degreebatch: u.degreeBatch,
        academicyear: u.academicYear,
        studentid: u.id,
      })}`,
    }),
  },

  // Mentoring
  {
    id: 'mentor-list',
    module: 'Mentoring',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/mentoring/mentorbymentee/{studentId}/{deptId}/{degreeId}',
    description: 'Assigned faculty mentor(s) for student',
    buildPath: (u) => ({
      path: `/mentoring/mentorbymentee/${u.id}/${u.deptId}/${u.degreeId}`,
    }),
  },

  // Exam Registration & Revaluation
  {
    id: 'exam-student-data',
    module: 'Exams & Revaluation',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/exam-registration/get-student-data',
    description: 'Student master record in exam registration module',
    buildPath: (u) => ({
      path: `/exam-registration/get-student-data?${qp({ usn: u.usn })}`,
    }),
  },
  {
    id: 'exam-identifiers',
    module: 'Exams & Revaluation',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/termdetail/get-current-exam-identifiers',
    description: 'Active university exam identifiers',
    buildPath: (u) => ({
      path: `/termdetail/get-current-exam-identifiers?${qp({
        academicyear: u.academicYear,
        degreeid: u.degreeId,
        degreebatch: u.degreeBatch,
        termnumber: u.termNumber,
        scheme: u.scheme,
      })}`,
    }),
  },
  {
    id: 'exam-gateway',
    module: 'Exams & Revaluation',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/exam-registration/fetch-gateway-name',
    description: 'Configured exam payment gateway',
    buildPath: (u) => ({
      path: `/exam-registration/fetch-gateway-name?${qp({ degreeId: u.degreeId })}`,
    }),
  },
  {
    id: 'revaluation-types',
    module: 'Exams & Revaluation',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/revaluationdetails/fetch-revaluation-types',
    description: 'Available revaluation application types',
    buildPath: () => ({ path: '/revaluationdetails/fetch-revaluation-types' }),
  },

  // Feedback (MCQ)
  {
    id: 'feedback-configs',
    module: 'Feedback (MCQ)',
    method: 'GET',
    service: 'MCQ',
    pathTemplate: '/feedbackquestionbank/getcurrentrolebasedonrespondant',
    description: 'Active feedback templates for student',
    buildPath: (u) => ({
      path: `/feedbackquestionbank/getcurrentrolebasedonrespondant?${qp({
        academic_year: u.academicYear,
        degree_id: u.degreeId,
        degree_batch: u.degreeBatch,
        dept_id: u.deptId,
        current_role: 'STUDENT',
        user_id: u.id,
        term_number: u.termNumber,
      })}`,
    }),
  },

  // Student Profile / Data Update
  {
    id: 'student-form',
    module: 'Profile & Admission',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/student-data-approval/student-form',
    description: 'Complete student personal, parent, address & education data',
    buildPath: () => ({ path: '/student-data-approval/student-form' }),
  },
  {
    id: 'student-reg-config',
    module: 'Profile & Admission',
    method: 'GET',
    service: 'DHI',
    pathTemplate: '/studentregistrationformconfiguration/getstudentregformconfigbydegreeid',
    description: 'Field visibility & editability rules',
    buildPath: (u) => ({
      path: `/studentregistrationformconfiguration/getstudentregformconfigbydegreeid?${qp({
        degreeId: u.degreeId,
        role: 'STUDENT',
        formname: 'REGULAR_REGISTRATION',
      })}`,
    }),
  },
  {
    id: 'student-photo',
    module: 'Profile & Admission',
    method: 'POST',
    service: 'DHI',
    pathTemplate: '/preAdmissionBasicConfig/image',
    description: 'Fetch student profile image as base64',
    buildPath: (u) => ({
      path: '/preAdmissionBasicConfig/image',
      body: { objectId: u.id },
    }),
  },
];
