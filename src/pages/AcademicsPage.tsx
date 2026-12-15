import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Award,
  BookMarked,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  FlaskConical,
  GraduationCap,
  Layers,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { DonutGauge, HorizontalBarList, VerticalMetricBarChart } from '../components/Charts';
import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  ErrorBanner,
  LoadingState,
  PageHeader,
  StatCard,
  SyncButton,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import type {
  CIAOverallResponse,
  EnrolledCourse,
  IAMarksResponse,
  IAOverallResponse,
  LabMarksResponse,
  LessonPlanDetail,
  UEResultResponse,
  UEResultTerm,
} from '../types/dhi';

type MainTab = 'marks' | 'courses' | 'syllabus';
type ScoreSubTab = 'ia' | 'oa' | 'ue' | 'lab' | 'cia';

export const AcademicsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as MainTab) || 'marks';
  const [mainTab, setMainTab] = useState<MainTab>(
    ['marks', 'courses', 'syllabus'].includes(initialTab) ? initialTab : 'marks'
  );

  const switchTab = (t: MainTab) => {
    setMainTab(t);
    setSearchParams({ tab: t }, { replace: true });
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title="Academics"
        description="Your exam marks, SGPA/CGPA results, enrolled courses & syllabus tracker"
      />

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto whitespace-nowrap rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xs dark:border-slate-800 dark:bg-[#131926]">
        {[
          { id: 'marks', label: 'Marks & Results', icon: Award },
          { id: 'courses', label: 'My Courses', icon: GraduationCap },
          { id: 'syllabus', label: 'Syllabus & Lesson Plan', icon: BookOpen },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => switchTab(item.id as MainTab)}
              className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all active:scale-95 ${
                mainTab === item.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {mainTab === 'marks' && <MarksSection />}
      {mainTab === 'courses' && <CoursesSection />}
      {mainTab === 'syllabus' && <SyllabusSection />}
    </div>
  );
};

/* ---------------- MARKS & RESULTS ---------------- */

const MarksSection: React.FC = () => {
  const { user, activeContext } = useAuth();
  const [subTab, setSubTab] = useState<ScoreSubTab>('ia');

  if (!user || !activeContext) return null;

  return (
    <div className="space-y-5">
      <div className="no-scrollbar flex gap-2 overflow-x-auto whitespace-nowrap pb-1">
        {[
          { id: 'ia', label: 'Internal (IA)' },
          { id: 'oa', label: 'Other (OA)' },
          { id: 'ue', label: 'Semester Result' },
          { id: 'lab', label: 'Lab Marks' },
          { id: 'cia', label: 'CIA Overall' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setSubTab(item.id as ScoreSubTab)}
            className={`min-h-9 shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors active:scale-95 ${
              subTab === item.id
                ? 'bg-slate-900 text-white dark:bg-indigo-500'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {subTab === 'ia' && <AssessmentScoresView type="INTERNAL_ASSESSMENT" />}
      {subTab === 'oa' && <AssessmentScoresView type="OTHER_ASSESSMENT" />}
      {subTab === 'ue' && <UniversityExamView />}
      {subTab === 'lab' && <LabScoresView />}
      {subTab === 'cia' && <CIAOverallView />}
    </div>
  );
};

const AssessmentScoresView: React.FC<{ type: 'INTERNAL_ASSESSMENT' | 'OTHER_ASSESSMENT' }> = ({
  type,
}) => {
  const { user, activeContext } = useAuth();
  const [subType, setSubType] = useState<string>(type === 'INTERNAL_ASSESSMENT' ? 'INTERNAL_ASSESSMENT' : '');
  const [selectedNum, setSelectedNum] = useState<string>('OVERALL');
  const [expandedCourse, setExpandedCourse] = useState<string | null>(null);

  const subTypesQuery = useQuery({
    queryKey: ['ia-subtypes', activeContext?.academicYear, activeContext?.termNumber, type],
    queryFn: () =>
      apiRequest<string[]>(
        `/internal-assessment/score/student/getSubAssessmentTypes?degreeid=${encodeURIComponent(activeContext!.degreeId)}&deptid=${encodeURIComponent(activeContext!.deptId)}&termno=${encodeURIComponent(activeContext!.termNumber)}&academicyear=${encodeURIComponent(activeContext!.academicYear)}&section=${encodeURIComponent(activeContext!.section)}&scheme=${encodeURIComponent(activeContext!.scheme)}&degreebatch=${encodeURIComponent(activeContext!.degreeBatch)}&assessmentType=${type}`
      ),
    enabled: !!activeContext,
  });

  useEffect(() => {
    const first = subTypesQuery.data?.[0];
    if (first) setSubType(first);
    else if (type === 'INTERNAL_ASSESSMENT') setSubType('INTERNAL_ASSESSMENT');
  }, [subTypesQuery.data, type]);

  const numbersQuery = useQuery({
    queryKey: ['ia-numbers', activeContext?.academicYear, activeContext?.termNumber, type, subType],
    queryFn: () =>
      apiRequest<Record<string, string>>(
        `/internal-assessment/score/student/assessmentNumbers?degreeid=${encodeURIComponent(activeContext!.degreeId)}&termno=${encodeURIComponent(activeContext!.termNumber)}&academicyear=${encodeURIComponent(activeContext!.academicYear)}&deptid=${encodeURIComponent(activeContext!.deptId)}&scheme=${encodeURIComponent(activeContext!.scheme)}&degreebatch=${encodeURIComponent(activeContext!.degreeBatch)}&section=${encodeURIComponent(activeContext!.section)}&assessment-type=${type}&oa-type=${encodeURIComponent(subType)}`
      ),
    enabled: !!activeContext && !!subType,
  });

  const overallQuery = useQuery({
    queryKey: ['ia-overall', user?.id, activeContext?.academicYear, activeContext?.termNumber, type, subType],
    queryFn: () =>
      apiRequest<IAOverallResponse>(
        `/internal-assessment/score/student/getOverAllScore?studentid=${encodeURIComponent(user!.id)}&degreeid=${encodeURIComponent(activeContext!.degreeId)}&termno=${encodeURIComponent(activeContext!.termNumber)}&academicyear=${encodeURIComponent(activeContext!.academicYear)}&deptid=${encodeURIComponent(activeContext!.deptId)}&scheme=${encodeURIComponent(activeContext!.scheme)}&degreebatch=${encodeURIComponent(activeContext!.degreeBatch)}&section=${encodeURIComponent(activeContext!.section)}&assessment-type=${type}&oa-type=${encodeURIComponent(subType)}&selectedcoursegroup=ALL`
      ),
    enabled: !!user && !!activeContext && !!subType && selectedNum === 'OVERALL',
  });

  const detailQuery = useQuery({
    queryKey: ['ia-detail', user?.id, activeContext?.academicYear, activeContext?.termNumber, type, subType, selectedNum],
    queryFn: () =>
      apiRequest<IAMarksResponse>(
        `/internal-assessment/score/student/graph?studentid=${encodeURIComponent(user!.id)}&degreeid=${encodeURIComponent(activeContext!.degreeId)}&termno=${encodeURIComponent(activeContext!.termNumber)}&academicyear=${encodeURIComponent(activeContext!.academicYear)}&assessmentnumber=${encodeURIComponent(selectedNum)}&deptid=${encodeURIComponent(activeContext!.deptId)}&scheme=${encodeURIComponent(activeContext!.scheme)}&degreebatch=${encodeURIComponent(activeContext!.degreeBatch)}&section=${encodeURIComponent(activeContext!.section)}&assessment-type=${type}&selectedcoursegroup=ALL&oa-type=${encodeURIComponent(subType)}`
      ),
    enabled: !!user && !!activeContext && !!subType && selectedNum !== 'OVERALL',
  });

  const numbersMap = numbersQuery.data ?? {};
  const subTypes = subTypesQuery.data ?? [];

  return (
    <div className="space-y-5">
      <Card className="p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4">
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:gap-4">
            {subTypes.length > 0 && (
              <div className="w-full sm:w-auto">
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Category
                </label>
                <select
                  value={subType}
                  onChange={(e) => setSubType(e.target.value)}
                  className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-base font-medium text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 sm:text-sm"
                >
                  {subTypes.map((st) => (
                    <option key={st} value={st}>
                      {st.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="w-full sm:w-auto">
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Test Number
              </label>
              <select
                value={selectedNum}
                onChange={(e) => setSelectedNum(e.target.value)}
                className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-base font-medium text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 sm:text-sm"
              >
                <option value="OVERALL">All Tests Summary</option>
                {Object.entries(numbersMap).map(([num, label]) => (
                  <option key={num} value={num}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <SyncButton
              isFetching={overallQuery.isFetching || detailQuery.isFetching}
              onRefresh={() => (selectedNum === 'OVERALL' ? overallQuery.refetch() : detailQuery.refetch())}
            />
          </div>
        </div>
      </Card>

      {selectedNum === 'OVERALL' ? (
        overallQuery.isLoading ? (
          <LoadingState label="Loading marks..." />
        ) : overallQuery.error ? (
          <ErrorBanner message={overallQuery.error.message} />
        ) : !(overallQuery.data?.courses?.length) ? (
          <EmptyState title="No marks published yet" />
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <StatCard
                label="Total Score"
                value={overallQuery.data.totalScore ?? '—'}
                icon={<Award className="h-5 w-5" />}
                tone="indigo"
              />
              <StatCard
                label="Section Rank"
                value={overallQuery.data.rank ?? '—'}
                icon={<GraduationCap className="h-5 w-5" />}
                tone="emerald"
              />
            </div>

            <Card>
              <CardHeader title="Subject Scores Summary" />
              <div className="p-4 sm:p-5">
                {/* Mobile Cards */}
                <div className="space-y-3 md:hidden">
                  {overallQuery.data.courses.map((c) => (
                    <div
                      key={c.courseCode}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {c.courseName}
                      </div>
                      <div className="font-mono text-[11px] text-slate-400">{c.courseCode}</div>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {(c.iaScores ?? []).map((s, idx) => (
                          <Badge key={idx} tone={s.presentStatus === 'ABSENT' ? 'rose' : 'indigo'}>
                            Test {s.assessmentNumber ?? idx + 1}: {s.displayScore ?? '—'}
                            {s.displayMaxMarks ? `/${s.displayMaxMarks}` : ''}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                {/* Desktop Table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-xs uppercase text-slate-400 dark:border-slate-800">
                        <th className="pb-3 font-semibold">Subject</th>
                        {(overallQuery.data.iaNumbers ?? []).map((n) => (
                          <th key={String(n)} className="pb-3 font-semibold">
                            Test {n}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {overallQuery.data.courses.map((c) => (
                        <tr key={c.courseCode}>
                          <td className="py-3 pr-4">
                            <div className="font-semibold text-slate-900 dark:text-white">{c.courseName}</div>
                            <div className="font-mono text-xs text-slate-400">{c.courseCode}</div>
                          </td>
                          {(c.iaScores ?? []).map((s, idx) => (
                            <td key={idx} className="py-3">
                              <Badge tone={s.presentStatus === 'ABSENT' ? 'rose' : 'indigo'}>
                                {s.displayScore ?? '—'}
                                {s.displayMaxMarks ? ` / ${s.displayMaxMarks}` : ''}
                              </Badge>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Card>
          </div>
        )
      ) : detailQuery.isLoading ? (
        <LoadingState label="Loading detailed marks..." />
      ) : detailQuery.error ? (
        <ErrorBanner message={detailQuery.error.message} />
      ) : !(detailQuery.data?.assessmentScoreList?.length) ? (
        <EmptyState title="No scores found for this test" />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              label="Total Score"
              value={`${detailQuery.data.totalScore ?? detailQuery.data.aggregateTotal ?? '—'}${
                detailQuery.data.totalMaxScore ? ` / ${detailQuery.data.totalMaxScore}` : ''
              }`}
              icon={<Award className="h-5 w-5" />}
              tone="indigo"
            />
            <StatCard
              label="Section Rank"
              value={detailQuery.data.rank ?? '—'}
              icon={<GraduationCap className="h-5 w-5" />}
              tone="emerald"
            />
            <StatCard
              label="Subjects Evaluated"
              value={detailQuery.data.assessmentScoreList.length}
              icon={<Layers className="h-5 w-5" />}
              tone="slate"
            />
          </div>

          <Card>
            <CardHeader title="Subject Scores Visualized" />
            <div className="p-5">
              <VerticalMetricBarChart
                items={detailQuery.data.assessmentScoreList.map((item) => {
                  const score = Number(item.totalScore ?? item.assessmentScore ?? 0);
                  const max = Number(item.collegeMaxMarks ?? 50);
                  return {
                    label: item.courseShortName || item.courseCode || 'Sub',
                    value: Number.isFinite(score) ? score : 0,
                    max: max > 0 ? max : 50,
                    displayValue: `${score}/${max}`,
                    tone: 'indigo',
                  };
                })}
              />
            </div>
          </Card>

          <Card>
            <CardHeader title="Subject Breakdown" subtitle="Click any subject to see question-by-question marks" />
            <div className="divide-y divide-slate-100 p-5 dark:divide-slate-800/80">
              {detailQuery.data.assessmentScoreList.map((item) => {
                const isOpen = expandedCourse === item.courseCode;
                return (
                  <div key={item.courseCode} className="py-3">
                    <button
                      onClick={() => setExpandedCourse(isOpen ? null : item.courseCode || null)}
                      className="flex w-full items-center justify-between gap-4 text-left"
                    >
                      <div className="flex items-center gap-2.5">
                        {isOpen ? (
                          <ChevronDown className="h-4 w-4 text-slate-400" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-slate-400" />
                        )}
                        <div>
                          <div className="text-sm font-semibold text-slate-900 dark:text-white">
                            {item.courseName}
                          </div>
                          <div className="font-mono text-xs text-slate-400">{item.courseCode}</div>
                        </div>
                      </div>
                      <Badge tone="indigo">
                        {item.totalScore ?? item.assessmentScore ?? '—'} / {item.collegeMaxMarks ?? '—'}
                      </Badge>
                    </button>

                    {isOpen && (
                      <div className="mt-3 ml-6 rounded-xl bg-slate-50 p-4 text-xs dark:bg-slate-800/50">
                        {item.questions && item.questions.length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {item.questions.map((q, idx) => (
                              <div
                                key={idx}
                                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 dark:border-slate-700 dark:bg-slate-900"
                              >
                                <span className="font-semibold text-slate-700 dark:text-slate-300">
                                  Q{q.questionNumber}:
                                </span>{' '}
                                <span className="font-mono text-indigo-700 dark:text-indigo-300">
                                  {q.marksObtained ?? 0}/{q.maxMarks ?? 0}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-slate-500 dark:text-slate-400">
                            Question-wise breakdown not uploaded.
                          </p>
                        )}
                        {item.remarks && (
                          <p className="mt-2 text-slate-600 dark:text-slate-300">
                            <strong>Remarks:</strong> {item.remarks}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

const UniversityExamView: React.FC = () => {
  const { user, activeContext } = useAuth();
  const [selectedYear, setSelectedYear] = useState<string>(activeContext?.academicYear || '');
  const [selectedTermKey, setSelectedTermKey] = useState<string>('');

  const availableYears = Array.from(
    new Set([
      ...(user?.courseEnrollmentDetails?.map((d) => d.academicYear) ?? []),
      activeContext?.academicYear || '',
      '2025-26',
      '2024-25',
    ])
  ).filter(Boolean);

  const termsQuery = useQuery({
    queryKey: ['ue-terms', user?.id, selectedYear],
    queryFn: () =>
      apiRequest<UEResultTerm[]>(
        `/university-exam/score/students/termsforstudentfromue?degree=${encodeURIComponent(activeContext!.degreeId)}&degreebatch=${encodeURIComponent(activeContext!.degreeBatch)}&academicyear=${encodeURIComponent(selectedYear)}&studentid=${encodeURIComponent(user!.id)}`
      ),
    enabled: !!user && !!activeContext && !!selectedYear,
    retry: false,
  });

  const terms = termsQuery.data ?? [];

  useEffect(() => {
    if (terms.length > 0) {
      const t = terms[0];
      const ex = t.examCalendars?.[0];
      if (ex) {
        setSelectedTermKey(`${t.termNumber}|${t.scheme}|${t.deptId || activeContext?.deptId}|${ex.examinationIdentifier}`);
      }
    } else {
      setSelectedTermKey('');
    }
  }, [terms, activeContext?.deptId]);

  const [termNo, scheme, deptId, examId] = selectedTermKey.split('|');

  const resultQuery = useQuery({
    queryKey: ['ue-result', user?.id, selectedYear, termNo, examId],
    queryFn: () =>
      apiRequest<UEResultResponse>(
        `/university-exam/score/students/${encodeURIComponent(user!.id)}?academicyear=${encodeURIComponent(selectedYear)}&degree=${encodeURIComponent(activeContext!.degreeId)}&departmentid=${encodeURIComponent(deptId)}&termNumber=${encodeURIComponent(termNo)}&scheme=${encodeURIComponent(scheme)}&examid=${encodeURIComponent(examId)}&usn=${encodeURIComponent(user!.usn)}`
      ),
    enabled: !!user && !!activeContext && !!examId,
  });

  const res = resultQuery.data;

  return (
    <div className="space-y-5">
      <Card className="p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4">
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:gap-4">
            <div className="w-full sm:w-auto">
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Academic Year
              </label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-base font-medium text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 sm:text-sm"
              >
                {availableYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="w-full sm:w-auto">
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Semester & Exam
              </label>
              <select
                value={selectedTermKey}
                onChange={(e) => setSelectedTermKey(e.target.value)}
                disabled={terms.length === 0}
                className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-base font-medium text-slate-800 outline-none focus:border-indigo-500 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 sm:min-w-64 sm:text-sm"
              >
                {terms.length === 0 && <option value="">No results published for {selectedYear}</option>}
                {terms.flatMap((t) =>
                  (t.examCalendars ?? []).map((ex) => {
                    const val = `${t.termNumber}|${t.scheme}|${t.deptId || activeContext?.deptId}|${ex.examinationIdentifier}`;
                    return (
                      <option key={val} value={val}>
                        {t.termDropDown || `Sem ${t.termNumber}`} —{' '}
                        {ex.examinationIdentifierDisplayName || ex.examinationIdentifier}
                      </option>
                    );
                  })
                )}
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <SyncButton
              isFetching={resultQuery.isFetching || termsQuery.isFetching}
              onRefresh={() => {
                termsQuery.refetch();
                if (examId) resultQuery.refetch();
              }}
            />
          </div>
        </div>
      </Card>

      {termsQuery.isLoading || resultQuery.isLoading ? (
        <LoadingState label="Loading semester results..." />
      ) : terms.length === 0 ? (
        <EmptyState
          title={`No results published for ${selectedYear} yet`}
          description="Try selecting a previous academic year (like 2025-26) to view completed semester grades."
        />
      ) : !res ? (
        <EmptyState title="Select an examination to view your result" />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
            <StatCard label="SGPA / %" value={res.sgpaOrPercentage ?? '—'} tone="indigo" />
            <StatCard label="CGPA" value={res.cgpa ?? '—'} tone="emerald" />
            <StatCard
              label="Credits"
              value={`${res.creditsEarned ?? '—'} / ${res.creditsOffered ?? '—'}`}
              tone="slate"
            />
            <StatCard
              label="Status"
              value={res.summary?.result || res.result || '—'}
              tone={(res.currentSemBacklog ?? 0) === 0 ? 'emerald' : 'rose'}
            />
            <StatCard
              label="Backlogs"
              value={res.progressiveBacklog ?? res.currentSemBacklog ?? 0}
              tone={(res.progressiveBacklog ?? 0) === 0 ? 'emerald' : 'rose'}
            />
          </div>

          {res.ueScoreGraph && res.ueScoreGraph.length > 0 && (
            <>
              <Card>
                <CardHeader title="Subject Grades Visualized" />
                <div className="p-5">
                  <HorizontalBarList
                    items={res.ueScoreGraph.map((g, idx) => ({
                      key: g.courseCode || String(idx),
                      label: g.courseName || g.courseCode || 'Subject',
                      sublabel: g.courseCode,
                      value: g.gradePoint ?? g.totalScore ?? 0,
                      max: g.gradePoint !== undefined ? 10 : g.maxTotalScore || 100,
                      displayRight:
                        g.gradeLetter !== undefined
                          ? `${g.gradeLetter} (${g.gradePoint ?? '—'})`
                          : `${g.totalScore ?? '—'}`,
                      tone: 'emerald',
                    }))}
                  />
                </div>
              </Card>

              <Card>
                <CardHeader title="Grade Card" />
                <div className="p-4 sm:p-5">
                  {/* Mobile Cards */}
                  <div className="space-y-3 md:hidden">
                    {res.ueScoreGraph.map((c, idx) => (
                      <div
                        key={c.courseCode || idx}
                        className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-900 dark:text-white">
                              {c.courseName}
                            </div>
                            <div className="font-mono text-[11px] text-slate-400">{c.courseCode}</div>
                          </div>
                          <Badge tone={c.backlog ? 'rose' : 'emerald'}>{c.result || 'PASS'}</Badge>
                        </div>
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-slate-600 dark:text-slate-300">
                          <span>
                            IA {c.iaScore ?? '—'} • Exam {c.ueScore ?? '—'} • Total{' '}
                            <strong>{c.totalScore ?? '—'}</strong>
                          </span>
                          <Badge tone="indigo">
                            Grade {c.gradeLetter || c.gradePoint || '—'} ({c.credit ?? '—'} cr)
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                  {/* Desktop Table */}
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-100 text-xs uppercase text-slate-400 dark:border-slate-800">
                          <th className="pb-3 font-semibold">Subject</th>
                          <th className="pb-3 font-semibold">IA</th>
                          <th className="pb-3 font-semibold">Exam</th>
                          <th className="pb-3 font-semibold">Total</th>
                          <th className="pb-3 font-semibold">Credits</th>
                          <th className="pb-3 font-semibold">Grade</th>
                          <th className="pb-3 font-semibold">Result</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                        {res.ueScoreGraph.map((c, idx) => (
                          <tr key={c.courseCode || idx}>
                            <td className="py-3 pr-4">
                              <div className="font-semibold text-slate-900 dark:text-white">{c.courseName}</div>
                              <div className="font-mono text-xs text-slate-400">{c.courseCode}</div>
                            </td>
                            <td className="py-3 text-slate-700 dark:text-slate-300">{c.iaScore ?? '—'}</td>
                            <td className="py-3 text-slate-700 dark:text-slate-300">{c.ueScore ?? '—'}</td>
                            <td className="py-3 font-semibold text-slate-900 dark:text-white">
                              {c.totalScore ?? '—'}
                            </td>
                            <td className="py-3 text-slate-700 dark:text-slate-300">{c.credit ?? '—'}</td>
                            <td className="py-3">
                              <Badge tone="indigo">{c.gradeLetter || c.gradePoint || '—'}</Badge>
                            </td>
                            <td className="py-3">
                              <Badge tone={c.backlog ? 'rose' : 'emerald'}>{c.result || 'PASS'}</Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </Card>
            </>
          )}
        </div>
      )}
    </div>
  );
};

const LabScoresView: React.FC = () => {
  const { user, activeContext } = useAuth();
  const [selectedCourse, setSelectedCourse] = useState<string>('');

  const enrolledQuery = useQuery({
    queryKey: ['courses-enrolled', user?.id, activeContext?.academicYear, activeContext?.termNumber],
    queryFn: () =>
      apiRequest<EnrolledCourse[]>(
        `/enrollments/student?academicyear=${encodeURIComponent(activeContext!.academicYear)}&degreeid=${encodeURIComponent(activeContext!.degreeId)}&semid=${encodeURIComponent(activeContext!.termNumber)}&studentid=${encodeURIComponent(user!.id)}&degreebatch=${encodeURIComponent(activeContext!.degreeBatch)}&scheme=${encodeURIComponent(activeContext!.scheme)}&deptid=${encodeURIComponent(activeContext!.deptId)}&section=${encodeURIComponent(activeContext!.section)}`
      ),
    enabled: !!user && !!activeContext,
  });

  const labCourses = (enrolledQuery.data ?? []).filter((c) =>
    (c.courseType || '').toUpperCase().includes('LAB')
  );
  const activeCourseObj = labCourses.find((c) => c.courseCode === selectedCourse) ?? labCourses[0];

  const labQuery = useQuery({
    queryKey: ['lab-marks', user?.id, activeCourseObj?.courseCode, activeContext?.termNumber],
    queryFn: () =>
      apiRequest<LabMarksResponse>(
        `/lab/studentExperimentMarks?degree=${encodeURIComponent(activeContext!.degreeId)}&deptid=${encodeURIComponent(activeContext!.deptId)}&coursecode=${encodeURIComponent(activeCourseObj!.courseCode)}&termBatch=${encodeURIComponent(activeContext!.degreeBatch)}&studentid=${encodeURIComponent(user!.id)}&syllabusscheme=${encodeURIComponent(activeContext!.scheme)}&batch=${encodeURIComponent(activeCourseObj!.batchNumber || 'ALL')}&coursesubtype=LAB&termnumber=${encodeURIComponent(activeContext!.termNumber)}`
      ),
    enabled: !!user && !!activeContext && !!activeCourseObj,
  });

  if (enrolledQuery.isLoading) return <LoadingState label="Loading lab subjects..." />;
  if (labCourses.length === 0) {
    return <EmptyState title="No Lab subjects in this semester" icon={<FlaskConical className="h-5 w-5" />} />;
  }

  return (
    <div className="space-y-5">
      <Card className="p-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Lab Subject
            </label>
            <select
              value={activeCourseObj?.courseCode || ''}
              onChange={(e) => setSelectedCourse(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
            >
              {labCourses.map((c) => (
                <option key={c.courseCode} value={c.courseCode}>
                  {c.courseCode} — {c.courseName}
                </option>
              ))}
            </select>
          </div>
          <SyncButton isFetching={labQuery.isFetching} onRefresh={() => labQuery.refetch()} />
        </div>
      </Card>

      {labQuery.isLoading ? (
        <LoadingState label="Loading lab experiments..." />
      ) : labQuery.error ? (
        <ErrorBanner message={labQuery.error.message} />
      ) : (
        <Card>
          <CardHeader
            title={labQuery.data?.courseName || activeCourseObj?.courseName || 'Lab Marks'}
            subtitle={`Aggregate: ${labQuery.data?.aggregate ?? '—'} / ${labQuery.data?.maxScore ?? '—'}`}
          />
          <div className="overflow-x-auto p-5">
            {!(labQuery.data?.experiments?.length) ? (
              <EmptyState title="No experiment marks recorded yet" />
            ) : (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase text-slate-400 dark:border-slate-800">
                    <th className="pb-3 font-semibold">#</th>
                    <th className="pb-3 font-semibold">Experiment</th>
                    <th className="pb-3 font-semibold">Marks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {labQuery.data.experiments.map((exp, i) => (
                    <tr key={exp.experimentId ?? i}>
                      <td className="py-3 font-mono text-xs text-slate-500">
                        {exp.experimentNumber ?? i + 1}
                      </td>
                      <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">
                        {exp.experimentName}
                      </td>
                      <td className="py-3">
                        <Badge tone="indigo">{exp.totalMarks ?? '—'}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      )}
    </div>
  );
};

const CIAOverallView: React.FC = () => {
  const { user, activeContext } = useAuth();
  const ciaQuery = useQuery({
    queryKey: ['cia-overall', user?.id, activeContext?.academicYear, activeContext?.termNumber],
    queryFn: () =>
      apiRequest<CIAOverallResponse>(
        `/assessmentreport/assessmentScoreForStudent?studentId=${encodeURIComponent(user!.id)}&degreeId=${encodeURIComponent(activeContext!.degreeId)}&termNumber=${encodeURIComponent(activeContext!.termNumber)}&academicYear=${encodeURIComponent(activeContext!.academicYear)}&deptId=${encodeURIComponent(activeContext!.deptId)}&scheme=${encodeURIComponent(activeContext!.scheme)}&degreeBatch=${encodeURIComponent(activeContext!.degreeBatch)}&section=${encodeURIComponent(activeContext!.section)}`
      ),
    enabled: !!user && !!activeContext,
  });

  if (ciaQuery.isLoading) return <LoadingState label="Loading consolidated CIA marks..." />;
  if (ciaQuery.error) return <ErrorBanner message={ciaQuery.error.message} />;

  const groups = Object.entries(ciaQuery.data?.configurationWiseCourses ?? {});
  if (groups.length === 0) {
    return <EmptyState title="No CIA consolidated report published for this semester" />;
  }

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <SyncButton isFetching={ciaQuery.isFetching} onRefresh={() => ciaQuery.refetch()} />
      </div>

      {groups.map(([groupName, courses]) => (
        <Card key={groupName}>
          <CardHeader title={groupName} subtitle={`${courses.length} subjects`} />
          <div className="overflow-x-auto p-5">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase text-slate-400 dark:border-slate-800">
                  <th className="pb-3 font-semibold">Subject</th>
                  <th className="pb-3 font-semibold">Attendance</th>
                  <th className="pb-3 font-semibold">Total Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {courses.map((c, idx) => (
                  <tr key={String(c.courseCode ?? idx)}>
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {String(c.courseName ?? c.courseShortName ?? 'Subject')}
                      </div>
                      <div className="font-mono text-xs text-slate-400">{String(c.courseCode ?? '')}</div>
                    </td>
                    <td className="py-3 text-slate-700 dark:text-slate-300">
                      {c.attendacePercentage !== undefined
                        ? `${Math.round(Number(c.attendacePercentage))}%`
                        : '—'}
                    </td>
                    <td className="py-3">
                      <Badge tone="indigo">{String(c.totalScore ?? '—')}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ))}
    </div>
  );
};

/* ---------------- MY COURSES ---------------- */

const CoursesSection: React.FC = () => {
  const { user, activeContext } = useAuth();
  const [subTab, setSubTab] = useState<'enrolled' | 'available'>('enrolled');

  const enrolledQuery = useQuery({
    queryKey: ['courses-enrolled', user?.id, activeContext?.academicYear, activeContext?.termNumber],
    queryFn: () =>
      apiRequest<EnrolledCourse[]>(
        `/enrollments/student?academicyear=${encodeURIComponent(activeContext!.academicYear)}&degreeid=${encodeURIComponent(activeContext!.degreeId)}&semid=${encodeURIComponent(activeContext!.termNumber)}&studentid=${encodeURIComponent(user!.id)}&degreebatch=${encodeURIComponent(activeContext!.degreeBatch)}&scheme=${encodeURIComponent(activeContext!.scheme)}&deptid=${encodeURIComponent(activeContext!.deptId)}&section=${encodeURIComponent(activeContext!.section)}`
      ),
    enabled: !!user && !!activeContext,
  });

  const availableQuery = useQuery({
    queryKey: ['courses-available', user?.id, activeContext?.academicYear, activeContext?.termNumber],
    queryFn: () =>
      apiRequest<EnrolledCourse[]>(
        `/courseenrollments/student?academicyear=${encodeURIComponent(activeContext!.academicYear)}&degreeid=${encodeURIComponent(activeContext!.degreeId)}&termnumber=${encodeURIComponent(activeContext!.termNumber)}&termtype=Semester&scheme=${encodeURIComponent(activeContext!.scheme)}&studentid=${encodeURIComponent(user!.id)}&specialization=&section=${encodeURIComponent(activeContext!.section)}&status=REGULAR&degreebatch=${encodeURIComponent(activeContext!.degreeBatch)}&deptid=${encodeURIComponent(activeContext!.deptId)}`
      ),
    enabled: !!user && !!activeContext && subTab === 'available',
    retry: false,
  });

  const courses = enrolledQuery.data ?? [];
  const totalCredits = courses.reduce((sum, c) => sum + (c.credit || 0), 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Enrolled Subjects"
          value={courses.length}
          icon={<BookMarked className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          label="Total Credits"
          value={totalCredits}
          icon={<GraduationCap className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label="Electives"
          value={courses.filter((c) => c.elective).length}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="slate"
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-white p-1 text-xs font-semibold ring-1 ring-slate-200 dark:bg-[#131926] dark:ring-slate-800">
          <button
            onClick={() => setSubTab('enrolled')}
            className={`rounded-lg px-3.5 py-1.5 ${
              subTab === 'enrolled'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Enrolled
          </button>
          <button
            onClick={() => setSubTab('available')}
            className={`rounded-lg px-3.5 py-1.5 ${
              subTab === 'available'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Open to Enroll
          </button>
        </div>

        <SyncButton isFetching={enrolledQuery.isFetching} onRefresh={() => enrolledQuery.refetch()} />
      </div>

      {subTab === 'enrolled' ? (
        enrolledQuery.isLoading ? (
          <LoadingState label="Loading courses..." />
        ) : enrolledQuery.error ? (
          <ErrorBanner message={enrolledQuery.error.message} />
        ) : courses.length === 0 ? (
          <EmptyState title="No enrolled courses found for this semester" />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {courses.map((c) => (
              <Card key={c.courseCode} className="p-5 hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    {c.courseCode}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Badge tone="slate">{c.courseType || 'Theory'}</Badge>
                    <Badge tone={c.elective ? 'amber' : 'emerald'}>
                      {c.elective ? 'Elective' : 'Core'}
                    </Badge>
                  </div>
                </div>
                <h4 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">
                  {c.courseName}
                </h4>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Credits: <strong className="text-slate-700 dark:text-slate-200">{c.credit ?? '—'}</strong>
                </p>
              </Card>
            ))}
          </div>
        )
      ) : availableQuery.isLoading ? (
        <LoadingState label="Checking open courses..." />
      ) : availableQuery.error || !(availableQuery.data?.length) ? (
        <EmptyState
          title="No open courses available for enrollment right now"
          description="Course registration opens during the university enrollment window."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {availableQuery.data.map((c) => (
            <Card key={c.courseCode} className="p-5">
              <div className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                {c.courseCode}
              </div>
              <h4 className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                {c.courseName}
              </h4>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {c.courseType} • {c.credit ?? '—'} credits
              </p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

/* ---------------- SYLLABUS / LESSON PLAN ---------------- */

const SyllabusSection: React.FC = () => {
  const { user, activeContext } = useAuth();
  const [selectedCourseCode, setSelectedCourseCode] = useState<string>('');

  const coursesQuery = useQuery({
    queryKey: ['lp-courses', user?.id],
    queryFn: () =>
      apiRequest<EnrolledCourse[]>(
        `/facultycoursemerge/student-enrollment?studentid=${encodeURIComponent(user!.id)}&featurename=LESSON_PLAN`
      ),
    enabled: !!user,
  });

  const courses = coursesQuery.data ?? [];
  const activeCourse = courses.find((c) => c.courseCode === selectedCourseCode) ?? courses[0];
  const subType = (activeCourse?.courseType || '').toUpperCase().includes('LAB') ? 'LAB' : 'THEORY';

  const detailQuery = useQuery({
    queryKey: ['lp-detail', activeContext?.academicYear, activeContext?.termNumber, activeCourse?.courseCode],
    queryFn: () =>
      apiRequest<LessonPlanDetail>(
        `/lessonplan/lessonexecution/lessonplanforstudent?academicyear=${encodeURIComponent(activeCourse?.academicYear || activeContext!.academicYear)}&degreeid=${encodeURIComponent(activeContext!.degreeId)}&termnumber=${encodeURIComponent(activeCourse?.termNumber || activeContext!.termNumber)}&deptid=${encodeURIComponent(activeCourse?.deptId || activeContext!.deptId)}&coursecode=${encodeURIComponent(activeCourse!.courseCode)}&scheme=${encodeURIComponent(activeCourse?.scheme || activeContext!.scheme)}&section=${encodeURIComponent(activeCourse?.section || activeContext!.section)}&coursesubtype=${subType}`
      ),
    enabled: !!activeContext && !!activeCourse,
  });

  const lessons = detailQuery.data?.lessons ?? [];
  const completed = lessons.filter((l) => l.lessonStatus === 'COMPLETED').length;
  const pct = lessons.length > 0 ? Math.round((completed / lessons.length) * 100) : 0;

  return (
    <div className="space-y-5">
      <Card className="p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="w-full sm:min-w-64 sm:flex-1">
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Subject
            </label>
            <select
              value={activeCourse?.courseCode || ''}
              onChange={(e) => setSelectedCourseCode(e.target.value)}
              className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-base font-medium text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 sm:text-sm"
            >
              {courses.map((c) => (
                <option key={c.courseCode} value={c.courseCode}>
                  {c.courseName} ({c.courseCode})
                </option>
              ))}
            </select>
          </div>

          {lessons.length > 0 && (
            <div className="flex items-center gap-4">
              <DonutGauge percentage={pct} size={64} strokeWidth={7} label={`${pct}%`} />
              <div className="text-xs">
                <div className="font-semibold text-slate-800 dark:text-slate-100">Topics Covered</div>
                <div className="text-slate-500 dark:text-slate-400">
                  {completed} of {lessons.length} sessions
                </div>
              </div>
            </div>
          )}
        </div>
      </Card>

      {coursesQuery.isLoading || detailQuery.isLoading ? (
        <LoadingState label="Loading syllabus..." />
      ) : detailQuery.error ? (
        <ErrorBanner message={detailQuery.error.message} />
      ) : lessons.length === 0 ? (
        <EmptyState title="No syllabus topics listed for this subject" />
      ) : (
        <Card>
          <CardHeader
            title={detailQuery.data?.courseName || activeCourse?.courseName || 'Lesson Plan'}
            subtitle={`Faculty: ${detailQuery.data?.faculties?.map((f) => f.facultyName).join(', ') || 'Assigned Faculty'}`}
          />
          <div className="divide-y divide-slate-100 p-5 dark:divide-slate-800/80">
            {lessons.map((l, idx) => {
              const done = l.lessonStatus === 'COMPLETED';
              return (
                <div key={l.id ?? idx} className="flex flex-wrap items-start justify-between gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs">
                      <Badge tone="slate">Module {l.moduleNumber ?? '—'}</Badge>
                      <span className="font-mono text-slate-400">
                        {l.actualDate || l.plannedDate || 'TBD'}
                      </span>
                    </div>
                    <div className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                      {l.lessonName || l.description || 'Topic'}
                    </div>
                    {l.topicsCovered && (
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {l.topicsCovered}
                      </p>
                    )}
                  </div>
                  <Badge tone={done ? 'emerald' : 'slate'}>
                    {done ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" /> Covered
                      </>
                    ) : (
                      <>
                        <Clock className="h-3 w-3" /> Upcoming
                      </>
                    )}
                  </Badge>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
};
