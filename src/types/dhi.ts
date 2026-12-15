export interface CourseEnrollmentDetail {
  id?: string;
  academicYear: string;
  deptId: string;
  section?: string;
  scheme?: string;
  termNumber: string;
  degreeBatch?: string;
  termName?: string;
  termType?: string;
  studentStatus?: string;
  current?: boolean;
  degreeYear?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  mobile?: string;
  deptId: string;
  deptName?: string;
  userName?: string;
  userType?: string;
  academicYear: string;
  termNumber: string;
  termName?: string;
  termType?: string;
  degreeId: string;
  degreeBatch: string;
  scheme: string;
  schemeYear?: string;
  section: string;
  usn: string;
  candidateId: string;
  roles?: string[];
  activeRole?: string;
  tenantId?: string;
  courseEnrollmentDetails?: CourseEnrollmentDetail[];
  hostelite?: boolean;
  active?: boolean;
}

export interface CollegeInfo {
  collegeName?: string;
  name?: string;
  collegeLogo?: string;
  collegeBackgroundImage?: string;
  headerLogo?: string;
  headerMiniLogo?: string;
  place?: string;
  address?: string;
  website?: string;
  email?: string;
  uiConfigMap?: Record<string, unknown>;
}

export interface HelpDeskInfo {
  id?: string;
  email?: string[];
  contactNo?: string[];
  organizationName?: string;
}

export interface NotificationItem {
  id: string;
  createdAt?: string;
  notificationTitle?: string;
  notificationMessage?: string;
  category?: string;
  viewed?: boolean;
  notified?: boolean;
  archived?: boolean;
  roles?: string[];
  webRoutingLink?: string;
  url?: string;
  noticeId?: string;
}

export interface AttendanceSummary {
  attendanceCount: number;
  presentCount: number;
  absentCount: number;
  notApplicableCount?: number;
  percentage: number;
}

export interface AttendanceCourse {
  courseCode: string;
  courseName: string;
  courseShortName?: string;
  attendanceCount: number;
  presentCount: number;
  absentCount: number;
  notApplicableCount?: number;
  percentage: number;
  courseType?: string;
  courseTypeAlias?: string;
  termStartDate?: string;
}

export interface AttendanceBarGraphResponse {
  summary?: AttendanceSummary;
  attendanceBarGraph?: AttendanceCourse[];
}

export interface AttendanceOverallCourseResponse {
  summary?: AttendanceSummary;
  attendanceGraph?: Array<{
    monthName: string;
    attendanceCount: number;
    presentCount: number;
    percentage: number;
  }>;
  termStartDate?: string;
}

export interface AttendanceCalendarResponse {
  termStartDate?: string;
  summary?: AttendanceSummary;
  tableDto?: Array<{
    day?: string;
    date?: string;
    attendanceStatus?: string;
    title?: string;
    start?: string;
    textColor?: string;
  }>;
}

export interface AttendanceConfig {
  academicYear?: string;
  degreeId?: string;
  degreeBatch?: string;
  shortageAttendanceCriteria?: {
    filterMinPercentage?: number;
    filterMaxPercentage?: number;
  };
  dayWiseAttendance?: boolean;
  courseWiseAttendance?: boolean;
}

export interface DashboardIAItem {
  courseShortName: string;
  iaScores?: Array<{
    assessmentNumber?: string | number;
    score?: number;
    evaluationStatus?: string;
    presentStatus?: string;
    notConducted?: boolean;
    collegeMaxMarks?: number;
    scoreValue?: string | number;
  }>;
}

export interface FacultyRef {
  facultyId?: string;
  facultyName?: string;
  facultyGivenId?: string;
  facultyDeptId?: string;
  primary?: boolean;
}

export interface TimetableEntry {
  id?: string;
  date?: string;
  day?: string;
  startTime?: string;
  endTime?: string;
  courseCode?: string;
  courseName?: string;
  courseShortName?: string;
  courseType?: string;
  roomNumber?: string;
  periodNumbers?: Array<string | number>;
  faculties?: FacultyRef[];
  classType?: string;
  batchName?: string;
  meetingJoinUrl?: string;
}

export interface TimetableWeekResponse {
  sectionTimetable?: Array<{
    classPeriods?: Array<{
      periodNumber?: string | number;
      startTime?: string;
      endTime?: string;
      periodType?: string;
    }>;
    mondayTimetable?: TimetableEntry[];
    tuesdayTimetable?: TimetableEntry[];
    wednesdayTimetable?: TimetableEntry[];
    thursdayTimetable?: TimetableEntry[];
    fridayTimetable?: TimetableEntry[];
    saturdayTimetable?: TimetableEntry[];
    sundayTimetable?: TimetableEntry[];
  }>;
}

export interface CalendarEvent {
  id?: string;
  eventName?: string;
  eventDescription?: string;
  eventCategory?: string;
  academicYear?: string;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  termStartDate?: string;
  termEndDate?: string;
  nextTermStartDate?: string;
}

export interface HolidayItem {
  date?: string;
  reasonForHoliday?: string;
  calendarYear?: string;
  holidayCategory?: string;
  degreesList?: string[];
}

export interface LessonPlanWidgetItem {
  academicYear?: string;
  degree?: string;
  semId?: string;
  deptId?: string;
  section?: string;
  courseCode?: string;
  courseName?: string;
  lessonPlanPortionCoveredSummaryDTO?: Array<{
    moduleNumber?: string | number;
    description?: string;
    totalPlannedPeriod?: number;
    totalApprovedPeriod?: number;
    completedPeriod?: number;
    portionCoveredStatus?: 'COMPLETED' | 'NOT_COMPLETED' | string;
    startDate?: string;
    endDate?: string;
  }>;
}

export interface LessonPlanDetail {
  id?: string;
  academicYear?: string;
  termStartDate?: string;
  termEndDate?: string;
  courseCode?: string;
  courseName?: string;
  courseShortName?: string;
  courseType?: string;
  faculties?: FacultyRef[];
  totalNumberOfUnits?: number;
  sourceMaterialList?: Array<Record<string, unknown>>;
  lessonPlanOutcomes?: Array<Record<string, unknown>>;
  lessons?: Array<{
    id?: string;
    period?: string | number;
    moduleNumber?: string | number;
    description?: string;
    lessonNumber?: string | number;
    lessonName?: string;
    plannedDate?: string;
    actualDate?: string;
    topicsCovered?: string;
    executionMethods?: string[];
    couseOutcomes?: Array<string | Record<string, unknown>>;
    bloomsLevel?: string;
    plannedEffortInHours?: number;
    plannedEffortInMinutes?: number;
    lessonStatus?: 'TODO' | 'COMPLETED' | string;
    lessonProgress?: string | number;
    materials?: Array<Record<string, unknown>>;
  }>;
}

export interface EnrolledCourse {
  id?: string;
  courseCode: string;
  courseName: string;
  courseShortName?: string;
  courseDeptId?: string;
  deptId?: string;
  degreeId?: string;
  academicYear?: string;
  section?: string;
  batchNumber?: string;
  courseType?: string;
  courseTypeAlias?: string;
  credit?: number;
  elective?: boolean;
  termNumber?: string;
  courseTermNumber?: string;
  scheme?: string;
  alreadyEnrolled?: boolean;
  droppableCourse?: boolean;
  droppedCourse?: boolean;
  iaScore?: number;
  ueScore?: number;
  totalScore?: number;
  result?: string;
}

export interface FeeTermSummary {
  termNumber?: string;
  degreeYear?: string;
  degreeYearName?: string;
  payableAmount?: number;
  paidAmount?: number;
  balance?: number;
  actualAmount?: number;
  concessionAppliedAmount?: number;
  feeStructureType?: string;
  studentFeeComponents?: Array<{
    id?: string;
    componentName?: string;
    actualAmount?: number;
    concessionAmount?: number;
    paidAmount?: number;
    balanceAmount?: number;
    studentFeeItems?: Array<Record<string, unknown>>;
  }>;
}

export interface FeeDetailsSummary {
  studentId?: string;
  candidateId?: string;
  usn?: string;
  name?: string;
  currentYear?: string;
  termNumber?: string;
  termName?: string;
  currentYearPayable?: number;
  currentYearPaidAmount?: number;
  currentYearBalance?: number;
  totalPaidAmount?: number;
  totalBalance?: number;
  termwiseFeeDetailsList?: FeeTermSummary[];
  otherFee?: Array<Record<string, unknown>>;
  displayFeePaymentButton?: boolean;
  currencyType?: string;
  paymentgatewayEnabled?: boolean;
}

export interface FeeTransaction {
  id?: string;
  usn?: string;
  candidateId?: string;
  payeeName?: string;
  paidAmount?: number;
  dateOfPayment?: string;
  academicYear?: string;
  degree?: string;
  year?: string;
  termNumber?: string;
  modesOfPayment?: Array<{
    paymentType?: string;
    onlinepaymentList?: Array<Record<string, unknown>>;
  }>;
  isValid?: boolean;
  transactionDateTime?: string;
  feeType?: string;
  paidFor?: string;
  receiptNumbers?: string[];
  feeTxnReceipts?: Array<{
    receiptNumber?: string;
    modeOfPayment?: string;
    feeComponents?: Array<Record<string, unknown>>;
    total?: number;
    amountInWords?: string;
  }>;
}

export interface FeeReceipt {
  id?: string;
  degreeId?: string;
  academicYear?: string;
  totalAmount?: number;
  receiptNumber?: string;
  feesForTheYear?: string;
  feesForTheTerm?: string;
  date?: string;
  createdDate?: string;
  feeRecieptComponents?: Array<{
    componentName?: string;
    componentAmount?: number;
    taxAmount?: number;
  }>;
  receiptName?: string;
  studentName?: string;
  degreeYear?: string;
  termName?: string;
  studentCandidateId?: string;
  amountInWords?: string;
  deptId?: string;
  heading?: string[];
  headingDescription?: string[];
  logo?: string;
}

export interface AssessmentScheduleGroup {
  assessmentNumber?: string | number;
  assessmentName?: string;
  enableAnswerSheetUpload?: boolean;
  assessmentDetails?: Array<{
    id?: string;
    assessmentId?: string;
    date?: string;
    startTime?: string;
    endTime?: string;
    courseCode?: string;
    courseName?: string;
    courseShortName?: string;
    courseType?: string;
    batchName?: string;
    completionStatus?: string;
    questionPaperStatus?: string;
    showQuestionPaper?: boolean;
    scoreTabulateStatus?: string;
    maxMarks?: number;
  }>;
}

export interface IAMarksResponse {
  studentId?: string;
  questionNumbers?: Array<string | number>;
  rank?: number | string;
  aggregateTotal?: number;
  totalScore?: number;
  totalMaxScore?: number;
  bloomsApplicable?: boolean;
  assessmentScoreList?: Array<{
    courseName?: string;
    courseCode?: string;
    courseShortName?: string;
    courseType?: string;
    evaluation?: string;
    present?: boolean | string;
    assessmentScore?: number;
    totalScore?: number;
    collegeMaxMarks?: number;
    faculties?: FacultyRef[];
    questions?: Array<{
      questionNumber?: string | number;
      marksObtained?: number;
      maxMarks?: number;
      part?: string;
      attempted?: boolean;
    }>;
    blooms?: string;
    remarks?: string;
    answerSheetFilePath?: string;
    assessmentName?: string;
  }>;
}

export interface IAOverallResponse {
  studentId?: string;
  totalScore?: number;
  rank?: number | string;
  iaNumbers?: Array<string | number>;
  assessmentNames?: string[];
  assessmentDisplayName?: string;
  courses?: Array<{
    courseName?: string;
    courseCode?: string;
    courseType?: string;
    courseShortName?: string;
    iaScores?: Array<{
      assessmentNumber?: string | number;
      assessmentName?: string;
      presentStatus?: string;
      evaluationStatus?: string;
      displayScore?: string | number;
      displayMaxMarks?: string | number;
    }>;
  }>;
}

export interface UEResultTerm {
  termNumber: string;
  scheme: string;
  termDropDown?: string;
  degreeId?: string;
  degreeBatch?: string;
  deptId?: string;
  examCalendars?: Array<{
    examinationIdentifier: string;
    examinationType?: string;
    examinationMonth?: string;
    academicYear?: string;
    examinationIdentifierDisplayName?: string;
  }>;
}

export interface UEResultResponse {
  studentName?: string;
  usn?: string;
  termNumber?: string;
  result?: string;
  resultType?: string;
  cgpa?: number;
  sgpaOrPercentage?: number;
  creditsOffered?: number;
  creditsEarned?: number;
  gradePointsEarned?: number;
  creditPointsEarned?: number;
  currentSemBacklog?: number;
  progressiveBacklog?: number;
  summary?: {
    result?: string;
    resultFullForm?: string;
    percentage?: number;
  };
  ueScoreGraph?: Array<{
    courseCode?: string;
    courseName?: string;
    courseShortName?: string;
    iaScore?: number;
    maxIaScore?: number;
    ueScore?: number;
    maxUeScore?: number;
    totalScore?: number;
    maxTotalScore?: number;
    gradePoint?: number;
    result?: string;
    gradeLetter?: string;
    credit?: number;
    creditPoint?: number;
    creditsEarned?: number;
    creditsOffered?: number;
    pass?: boolean;
    backlog?: boolean;
  }>;
}

export interface LabMarksResponse {
  courseCode?: string;
  courseName?: string;
  aggregate?: number;
  maxScore?: number;
  experiments?: Array<{
    experimentId?: string;
    experimentNumber?: string | number;
    experimentName?: string;
    courseOutcomes?: string;
    programOutcomes?: string;
    totalMarks?: number;
  }>;
}

export interface CIAOverallResponse {
  studentId?: string;
  usn?: string;
  studentName?: string;
  academicYear?: string;
  termNumber?: string;
  configurationWiseCourses?: Record<string, Array<Record<string, unknown>>>;
}

export interface MentorInfo {
  facultyId: string;
  facultyName: string;
  coreFaculty?: boolean;
}

export interface MentoringSession {
  id?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  descriptionMentor?: string;
  descriptionMentee?: string;
  subject?: string[];
  mentorStatus?: string;
  menteeStatus?: string;
  actionItem?: string;
  actionItems?: string[];
  meetingType?: string;
  meetingLocation?: string;
  onlineMeetingStatus?: string;
  meetingJoinUrl?: string;
}

export interface ExamRegistrationResponse {
  candidateId?: string;
  startDate?: string;
  dueDate?: string;
  dueDateWithPenalty?: string;
  academicYear?: string;
  usn?: string;
  name?: string;
  fatherName?: string;
  eligibleCourseDataDTOs?: Array<{
    courseCode?: string;
    courseName?: string;
    courseShortName?: string;
    courseType?: string;
    arrear?: boolean;
    applied?: boolean;
    attemptNumber?: number;
    termNumber?: string;
    batchNumber?: string;
    eligible?: boolean;
    credit?: number;
    collegeHallTicketStatus?: string;
    universityHallTicketStatus?: string;
    paymentStatus?: string;
    alreadyApplied?: boolean;
  }>;
}

export interface FeedbackConfig {
  masterConfigId: string;
  academicYear?: string;
  templateName?: string;
  feedbackTriggerLevel?: string;
  anonymous?: boolean;
}

export interface FeedbackTest {
  courseCode?: string;
  title?: string;
  testSettingId?: string;
  testId?: string;
  templateName?: string;
  feedbackTriggerLevel?: string;
  numberOfQuestion?: number;
  testStatus?: string;
  testStatusValue?: string;
  testNumber?: string | number;
  createdBy?: string;
  faculties?: FacultyRef[];
  fromTime?: string;
}

export interface ApiTelemetryEntry {
  id: string;
  timestamp: number;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  service: 'DHI' | 'MCQ' | 'OIDC';
  path: string;
  fullUrl: string;
  status: number;
  durationMs: number;
  ok: boolean;
  errorMessage?: string;
}

export interface ApiCatalogEntry {
  id: string;
  module: string;
  method: 'GET' | 'POST';
  service: 'DHI' | 'MCQ' | 'OIDC';
  pathTemplate: string;
  description: string;
  buildPath?: (user: UserProfile) => { path: string; body?: unknown };
}
