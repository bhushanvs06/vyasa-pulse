import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileCheck, MessageSquareHeart, Search, Users, Video } from 'lucide-react';
import { apiRequest } from '../api/client';
import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  ErrorBanner,
  LoadingState,
  PageHeader,
  SyncButton,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import type {
  ExamRegistrationResponse,
  FeedbackConfig,
  FeedbackTest,
  MentorInfo,
  MentoringSession,
} from '../types/dhi';

type ServiceTab = 'exams' | 'mentoring' | 'feedback';

export const ServicesPage: React.FC = () => {
  const [tab, setTab] = useState<ServiceTab>('exams');

  return (
    <div className="space-y-4 animate-fade-up">
      <PageHeader
        title="Campus Services"
        description="Exam registration, revaluation, faculty mentoring & course feedback"
      />

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto whitespace-nowrap rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xs dark:border-slate-800 dark:bg-[#131926]">
        {[
          { id: 'exams', label: 'Exams & Revaluation', icon: FileCheck },
          { id: 'mentoring', label: 'Mentoring', icon: Users },
          { id: 'feedback', label: 'Course Feedback', icon: MessageSquareHeart },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id as ServiceTab)}
              className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all active:scale-95 ${
                tab === item.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'exams' && <ExamsSection />}
      {tab === 'mentoring' && <MentoringSection />}
      {tab === 'feedback' && <FeedbackSection />}
    </div>
  );
};

/* ---------------- EXAMS & REVALUATION ---------------- */

const ExamsSection: React.FC = () => {
  const { user, activeContext } = useAuth();
  const [subTab, setSubTab] = useState<'registration' | 'revaluation'>('registration');
  const [examId, setExamId] = useState<string>('');
  const [selectedRevalType, setSelectedRevalType] = useState('');

  const identifiersQuery = useQuery({
    queryKey: ['exam-identifiers', activeContext?.academicYear, activeContext?.termNumber],
    queryFn: () =>
      apiRequest<Array<string | { examinationIdentifier?: string; displayName?: string }>>(
        `/termdetail/get-current-exam-identifiers?academicyear=${encodeURIComponent(activeContext!.academicYear)}&degreeid=${encodeURIComponent(activeContext!.degreeId)}&degreebatch=${encodeURIComponent(activeContext!.degreeBatch)}&termnumber=${encodeURIComponent(activeContext!.termNumber)}&scheme=${encodeURIComponent(activeContext!.scheme)}`
      ),
    enabled: !!activeContext,
  });

  const identifiers = (identifiersQuery.data ?? [])
    .map((item) => (typeof item === 'string' ? item : item.examinationIdentifier || item.displayName || ''))
    .filter(Boolean);

  useEffect(() => {
    if (identifiers.length > 0 && !examId) {
      setExamId(identifiers[0]);
    }
  }, [identifiers, examId]);

  const registrationQuery = useQuery({
    queryKey: ['exam-registration', user?.usn, activeContext?.academicYear, activeContext?.termNumber, examId],
    queryFn: () =>
      apiRequest<ExamRegistrationResponse>(
        `/exam-registration/registration?usn=${encodeURIComponent(user!.usn)}&examidentifier=${encodeURIComponent(examId)}&termnumber=${encodeURIComponent(activeContext!.termNumber)}&scheme=${encodeURIComponent(activeContext!.scheme)}&examinationtype=REGULAR&academicyear=${encodeURIComponent(activeContext!.academicYear)}&courseTermNumber=null&degreeBatch=${encodeURIComponent(activeContext!.degreeBatch)}`
      ),
    enabled: !!user?.usn && !!activeContext && !!examId && subTab === 'registration',
    retry: false,
  });

  const revaluationTypesQuery = useQuery({
    queryKey: ['revaluation-types'],
    queryFn: () =>
      apiRequest<Array<{ dropDownValue: string; enumValue: string }>>(
        '/revaluationdetails/fetch-revaluation-types'
      ),
    enabled: subTab === 'revaluation',
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-white p-1 text-xs font-semibold ring-1 ring-slate-200 dark:bg-[#131926] dark:ring-slate-800">
          <button
            onClick={() => setSubTab('registration')}
            className={`rounded-lg px-3.5 py-1.5 ${
              subTab === 'registration'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Exam Registration
          </button>
          <button
            onClick={() => setSubTab('revaluation')}
            className={`rounded-lg px-3.5 py-1.5 ${
              subTab === 'revaluation'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Revaluation
          </button>
        </div>

        <SyncButton
          isFetching={registrationQuery.isFetching || identifiersQuery.isFetching}
          onRefresh={() => {
            identifiersQuery.refetch();
            if (examId) registrationQuery.refetch();
          }}
        />
      </div>

      {subTab === 'registration' ? (
        <div className="space-y-5">
          <Card className="p-3.5 sm:p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:gap-4">
              <div className="w-full sm:min-w-64 sm:w-auto">
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Examination Session
                </label>
                <select
                  value={examId}
                  onChange={(e) => setExamId(e.target.value)}
                  className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-base font-medium text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 sm:text-sm"
                >
                  {identifiers.length === 0 && <option value="">No active exams</option>}
                  {identifiers.map((id) => (
                    <option key={id} value={id}>
                      {id}
                    </option>
                  ))}
                </select>
              </div>
              {registrationQuery.data && (
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Registration Window:{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {registrationQuery.data.startDate}
                  </strong>{' '}
                  →{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {registrationQuery.data.dueDate}
                  </strong>
                </div>
              )}
            </div>
          </Card>

          {registrationQuery.isLoading ? (
            <LoadingState label="Checking exam registration..." />
          ) : registrationQuery.error ? (
            <ErrorBanner message={registrationQuery.error.message} />
          ) : !(registrationQuery.data?.eligibleCourseDataDTOs?.length) ? (
            <EmptyState
              title="No active exam registration found"
              description="Eligible subjects appear here when exam registration opens."
            />
          ) : (
            <Card>
              <CardHeader
                title={`Exam Application — ${examId}`}
                subtitle={`USN: ${registrationQuery.data.usn || user?.usn}`}
              />
              <div className="p-4 sm:p-5">
                <div className="space-y-3 md:hidden">
                  {registrationQuery.data.eligibleCourseDataDTOs.map((c, idx) => (
                    <div
                      key={c.courseCode ?? idx}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 dark:text-white">
                            {c.courseName}
                          </div>
                          <div className="font-mono text-[11px] text-slate-400">{c.courseCode}</div>
                        </div>
                        <Badge tone={c.applied || c.alreadyApplied ? 'emerald' : 'slate'}>
                          {c.applied || c.alreadyApplied ? 'Applied' : 'Not Applied'}
                        </Badge>
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-slate-600 dark:text-slate-300">
                        <span>
                          {c.arrear ? 'Arrear' : 'Regular'} • {c.credit ?? '—'} cr
                        </span>
                        <span>{c.paymentStatus || '—'}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 uppercase text-slate-400 dark:border-slate-800">
                        <th className="pb-3 font-semibold">Subject</th>
                        <th className="pb-3 font-semibold">Category</th>
                        <th className="pb-3 font-semibold">Credits</th>
                        <th className="pb-3 font-semibold">Status</th>
                        <th className="pb-3 font-semibold">Hall Ticket / Fee</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {registrationQuery.data.eligibleCourseDataDTOs.map((c, idx) => (
                        <tr key={c.courseCode ?? idx}>
                          <td className="py-3 pr-4">
                            <div className="text-sm font-semibold text-slate-900 dark:text-white">
                              {c.courseName}
                            </div>
                            <div className="font-mono text-slate-400">{c.courseCode}</div>
                          </td>
                          <td className="py-3">
                            <Badge tone={c.arrear ? 'amber' : 'slate'}>
                              {c.arrear ? 'Arrear' : 'Regular'}
                            </Badge>
                          </td>
                          <td className="py-3 text-slate-700 dark:text-slate-300">{c.credit ?? '—'}</td>
                          <td className="py-3">
                            <Badge tone={c.applied || c.alreadyApplied ? 'emerald' : 'slate'}>
                              {c.applied || c.alreadyApplied ? 'Applied' : 'Not Applied'}
                            </Badge>
                          </td>
                          <td className="py-3 text-slate-600 dark:text-slate-400">
                            {c.paymentStatus || '—'} •{' '}
                            {c.universityHallTicketStatus || c.collegeHallTicketStatus || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Card>
          )}
        </div>
      ) : (
        <Card className="p-5">
          <div className="space-y-4">
            <div className="max-w-sm">
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Application Type
              </label>
              <select
                value={selectedRevalType}
                onChange={(e) => setSelectedRevalType(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
              >
                <option value="">Select type...</option>
                {(revaluationTypesQuery.data ?? []).map((t) => (
                  <option key={t.enumValue} value={t.enumValue}>
                    {t.dropDownValue}
                  </option>
                ))}
              </select>
            </div>
            <EmptyState
              title="Revaluation Status"
              description="Eligible exam papers appear here when the university opens a revaluation window."
            />
          </div>
        </Card>
      )}
    </div>
  );
};

/* ---------------- MENTORING ---------------- */

const MentoringSection: React.FC = () => {
  const { user, activeContext } = useAuth();
  const [selectedMentorId, setSelectedMentorId] = useState<string>('');
  const [search, setSearch] = useState('');

  const mentorsQuery = useQuery({
    queryKey: ['mentors', user?.id, activeContext?.deptId, activeContext?.degreeId],
    queryFn: () =>
      apiRequest<MentorInfo[]>(
        `/mentoring/mentorbymentee/${encodeURIComponent(user!.id)}/${encodeURIComponent(activeContext!.deptId)}/${encodeURIComponent(activeContext!.degreeId)}`
      ),
    enabled: !!user && !!activeContext,
  });

  const mentors = mentorsQuery.data ?? [];
  const activeMentor = mentors.find((m) => m.facultyId === selectedMentorId) ?? mentors[0];

  const sessionsQuery = useQuery({
    queryKey: ['mentoring-sessions', user?.id, activeMentor?.facultyId, activeContext?.deptId],
    queryFn: () =>
      apiRequest<MentoringSession[]>(
        `/mentoring/meetingDetilas/${encodeURIComponent(user!.id)}/${encodeURIComponent(activeMentor!.facultyId)}/${encodeURIComponent(activeContext!.deptId)}/${encodeURIComponent(activeContext!.degreeId)}`
      ),
    enabled: !!user && !!activeContext && !!activeMentor,
  });

  const filteredSessions = (sessionsQuery.data ?? []).filter((s) => {
    if (!search.trim()) return true;
    const hay = `${s.date ?? ''} ${s.subject?.join(' ') ?? ''} ${s.actionItem ?? ''} ${s.descriptionMentor ?? ''}`.toLowerCase();
    return hay.includes(search.toLowerCase());
  });

  if (mentorsQuery.isLoading) return <LoadingState label="Loading mentor details..." />;
  if (mentorsQuery.error) return <ErrorBanner message={mentorsQuery.error.message} />;
  if (mentors.length === 0) {
    return <EmptyState title="No faculty mentor assigned yet" icon={<Users className="h-5 w-5" />} />;
  }

  return (
    <div className="space-y-5">
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {mentors.map((m) => (
              <button
                key={m.facultyId}
                onClick={() => setSelectedMentorId(m.facultyId)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                  activeMentor?.facultyId === m.facultyId
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {m.facultyName} {m.coreFaculty ? '(Primary)' : ''}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sessions..."
              className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-base outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 sm:text-xs"
            />
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader
          title={`Mentoring Log — ${activeMentor?.facultyName}`}
          subtitle={`${filteredSessions.length} sessions`}
        />
        <div className="space-y-3 p-5">
          {sessionsQuery.isLoading ? (
            <LoadingState label="Loading sessions..." />
          ) : filteredSessions.length === 0 ? (
            <EmptyState title="No mentoring meetings recorded" />
          ) : (
            filteredSessions.map((s, idx) => (
              <div
                key={s.id ?? idx}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-indigo-700 dark:text-indigo-300">
                    {s.date} • {s.startTime} – {s.endTime}
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge tone="slate">{s.meetingType || 'In-person'}</Badge>
                    {s.mentorStatus && <Badge tone="emerald">{s.mentorStatus}</Badge>}
                  </div>
                </div>
                {s.subject && s.subject.length > 0 && (
                  <div className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                    {s.subject.join(', ')}
                  </div>
                )}
                {s.descriptionMentor && (
                  <p className="mt-1 text-slate-600 dark:text-slate-300">{s.descriptionMentor}</p>
                )}
                {(s.actionItem || (s.actionItems && s.actionItems.length > 0)) && (
                  <p className="mt-2 rounded-lg bg-white px-3 py-2 text-slate-700 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700">
                    <strong>Action Item:</strong> {s.actionItem || s.actionItems?.join('; ')}
                  </p>
                )}
                {s.meetingJoinUrl && (
                  <a
                    href={s.meetingJoinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    <Video className="h-3.5 w-3.5" /> Join Meeting
                  </a>
                )}
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
};

/* ---------------- FEEDBACK ---------------- */

const FeedbackSection: React.FC = () => {
  const { user, activeContext } = useAuth();
  const [selectedConfigId, setSelectedConfigId] = useState('');

  const configsQuery = useQuery({
    queryKey: ['feedback-configs', user?.id, activeContext?.academicYear, activeContext?.termNumber],
    queryFn: () =>
      apiRequest<FeedbackConfig[]>(
        `/feedbackquestionbank/getcurrentrolebasedonrespondant?academic_year=${encodeURIComponent(activeContext!.academicYear)}&degree_id=${encodeURIComponent(activeContext!.degreeId)}&degree_batch=${encodeURIComponent(activeContext!.degreeBatch)}&dept_id=${encodeURIComponent(activeContext!.deptId)}&current_role=STUDENT&user_id=${encodeURIComponent(user!.id)}&term_number=${encodeURIComponent(activeContext!.termNumber)}`,
        { service: 'MCQ' }
      ),
    enabled: !!user && !!activeContext,
  });

  const configs = configsQuery.data ?? [];
  useEffect(() => {
    if (configs.length > 0 && !selectedConfigId) {
      setSelectedConfigId(configs[0].masterConfigId);
    }
  }, [configs, selectedConfigId]);

  const testsQuery = useQuery({
    queryKey: ['feedback-tests', user?.id, selectedConfigId, activeContext?.termNumber],
    queryFn: () =>
      apiRequest<FeedbackTest[]>(
        `/feedback-conduct-test/get-view-test?studentid=${encodeURIComponent(user!.id)}&headertype=ACADEMIC&masterConfigId=${encodeURIComponent(selectedConfigId)}&termnumber=${encodeURIComponent(activeContext!.termNumber)}&scheme=${encodeURIComponent(activeContext!.scheme)}&academicyear=${encodeURIComponent(activeContext!.academicYear)}&section=${encodeURIComponent(activeContext!.section)}&deptid=${encodeURIComponent(activeContext!.deptId)}`,
        { service: 'MCQ' }
      ),
    enabled: !!user && !!activeContext && !!selectedConfigId,
  });

  return (
    <div className="space-y-5">
      <Card className="p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
          <div className="w-full sm:min-w-64 sm:flex-1">
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Feedback Form
            </label>
            <select
              value={selectedConfigId}
              onChange={(e) => setSelectedConfigId(e.target.value)}
              className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-base font-medium text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 sm:text-sm"
            >
              {configs.length === 0 && <option value="">No feedback forms active</option>}
              {configs.map((c) => (
                <option key={c.masterConfigId} value={c.masterConfigId}>
                  {c.templateName || c.masterConfigId}
                </option>
              ))}
            </select>
          </div>
          <SyncButton
            isFetching={configsQuery.isFetching || testsQuery.isFetching}
            onRefresh={() => {
              configsQuery.refetch();
              if (selectedConfigId) testsQuery.refetch();
            }}
          />
        </div>
      </Card>

      {configsQuery.isLoading || testsQuery.isLoading ? (
        <LoadingState label="Loading feedback forms..." />
      ) : configsQuery.error ? (
        <ErrorBanner message={configsQuery.error.message} />
      ) : testsQuery.error ? (
        <ErrorBanner message={testsQuery.error.message} />
      ) : !(testsQuery.data?.length) ? (
        <EmptyState title="No feedback forms pending" icon={<MessageSquareHeart className="h-5 w-5" />} />
      ) : (
        <Card>
          <CardHeader title="Course Feedback Status" subtitle={`${testsQuery.data.length} courses`} />
          <div className="p-4 sm:p-5">
            <div className="space-y-3 md:hidden">
              {testsQuery.data.map((t, idx) => (
                <div
                  key={t.testId ?? idx}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {t.title || t.templateName}
                      </div>
                      <div className="font-mono text-[11px] text-slate-400">{t.courseCode}</div>
                    </div>
                    <Badge
                      tone={
                        (t.testStatusValue || t.testStatus || '').toUpperCase().includes('SUBMIT')
                          ? 'emerald'
                          : 'amber'
                      }
                    >
                      {t.testStatusValue || t.testStatus || 'Pending'}
                    </Badge>
                  </div>
                  <div className="mt-2 text-slate-600 dark:text-slate-300">
                    {t.faculties?.map((f) => f.facultyName).join(', ') || t.createdBy || '—'} •{' '}
                    {t.numberOfQuestion ?? '—'} questions
                  </div>
                </div>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 uppercase text-slate-400 dark:border-slate-800">
                    <th className="pb-3 font-semibold">Subject</th>
                    <th className="pb-3 font-semibold">Faculty</th>
                    <th className="pb-3 font-semibold">Questions</th>
                    <th className="pb-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {testsQuery.data.map((t, idx) => (
                    <tr key={t.testId ?? idx}>
                      <td className="py-3 pr-4">
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">
                          {t.title || t.templateName}
                        </div>
                        <div className="font-mono text-slate-400">{t.courseCode}</div>
                      </td>
                      <td className="py-3 text-slate-700 dark:text-slate-300">
                        {t.faculties?.map((f) => f.facultyName).join(', ') || t.createdBy || '—'}
                      </td>
                      <td className="py-3 font-medium text-slate-700 dark:text-slate-300">
                        {t.numberOfQuestion ?? '—'}
                      </td>
                      <td className="py-3">
                        <Badge
                          tone={
                            (t.testStatusValue || t.testStatus || '').toUpperCase().includes('SUBMIT')
                              ? 'emerald'
                              : 'amber'
                          }
                        >
                          {t.testStatusValue || t.testStatus || 'Pending'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};
