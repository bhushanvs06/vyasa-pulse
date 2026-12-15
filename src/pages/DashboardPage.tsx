import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CreditCard,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { DonutGauge } from '../components/Charts';
import {
  Badge,
  calculateAttendanceMargin,
  Card,
  CardHeader,
  EmptyState,
  formatCurrency,
  getCurrentSemesterFee,
  getGreeting,
  StatCard,
  SyncButton,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import type {
  AttendanceCourse,
  DashboardIAItem,
  FeeDetailsSummary,
  LessonPlanWidgetItem,
  TimetableEntry,
} from '../types/dhi';

export const DashboardPage: React.FC = () => {
  const { user, activeContext } = useAuth();
  const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });

  const attendanceQuery = useQuery({
    queryKey: ['dash-attendance', user?.id, activeContext?.academicYear],
    queryFn: () =>
      apiRequest<AttendanceCourse[]>(
        `/attendances/students/courses?studentid=${encodeURIComponent(user!.id)}&academicyear=${encodeURIComponent(activeContext!.academicYear)}`
      ),
    enabled: !!user && !!activeContext,
  });

  const timetableQuery = useQuery({
    queryKey: ['dash-timetable', user?.id, activeContext?.academicYear, activeContext?.termNumber, todayName],
    queryFn: () =>
      apiRequest<TimetableEntry[]>(
        `/studentdashboard/studenttimetabllewidgetinfo?studentid=${encodeURIComponent(user!.id)}&academicyear=${encodeURIComponent(activeContext!.academicYear)}&termNumber=${encodeURIComponent(activeContext!.termNumber)}&deptid=${encodeURIComponent(activeContext!.deptId)}&degreeid=${encodeURIComponent(activeContext!.degreeId)}&section=${encodeURIComponent(activeContext!.section)}&day=${encodeURIComponent(todayName)}&termBatch=${encodeURIComponent(activeContext!.degreeBatch)}&scheme=${encodeURIComponent(activeContext!.scheme)}`
      ),
    enabled: !!user && !!activeContext,
  });

  const iaQuery = useQuery({
    queryKey: ['dash-ia', user?.id, activeContext?.academicYear, activeContext?.termNumber],
    queryFn: () =>
      apiRequest<DashboardIAItem[]>(
        `/studentdashboard/dashboardia?studentid=${encodeURIComponent(user!.id)}&academicyear=${encodeURIComponent(activeContext!.academicYear)}&degreeid=${encodeURIComponent(activeContext!.degreeId)}&degreebatch=${encodeURIComponent(activeContext!.degreeBatch)}&deptid=${encodeURIComponent(activeContext!.deptId)}&termno=${encodeURIComponent(activeContext!.termNumber)}&scheme=${encodeURIComponent(activeContext!.scheme)}&section=${encodeURIComponent(activeContext!.section)}&assessment-type=INTERNAL_ASSESSMENT&oa-type=INTERNAL_ASSESSMENT`
      ),
    enabled: !!user && !!activeContext,
  });

  const lessonQuery = useQuery({
    queryKey: ['dash-lessonplan', user?.id, activeContext?.academicYear, activeContext?.termNumber],
    queryFn: () =>
      apiRequest<LessonPlanWidgetItem[]>(
        `/studentdashboard/getlessonplan?academicyear=${encodeURIComponent(activeContext!.academicYear)}&degreeid=${encodeURIComponent(activeContext!.degreeId)}&deptid=${encodeURIComponent(activeContext!.deptId)}&semid=${encodeURIComponent(activeContext!.termNumber)}&section=${encodeURIComponent(activeContext!.section)}&studentid=${encodeURIComponent(user!.id)}&category=ALL&degreebatch=${encodeURIComponent(activeContext!.degreeBatch)}`
      ),
    enabled: !!user && !!activeContext,
  });

  const feesQuery = useQuery({
    queryKey: ['fees-summary', user?.id],
    queryFn: () =>
      apiRequest<FeeDetailsSummary>(
        `/studentprofile/get-student-fee-details?id=${encodeURIComponent(user!.id)}&role=STUDENT`
      ),
    enabled: !!user,
  });

  const courses = attendanceQuery.data ?? [];
  const totalTaken = courses.reduce((sum, c) => sum + (c.attendanceCount || 0), 0);
  const totalPresent = courses.reduce((sum, c) => sum + (c.presentCount || 0), 0);
  const overallAttPct = totalTaken > 0 ? Math.round((totalPresent / totalTaken) * 1000) / 10 : 0;
  const overallMargin = calculateAttendanceMargin(totalPresent, totalTaken, 75);
  const atRiskCount = courses.filter((c) => c.percentage < 75).length;

  const todayCount = timetableQuery.data?.length ?? 0;
  const iaList = iaQuery.data ?? [];
  const lessonPlans = lessonQuery.data ?? [];

  const currency = feesQuery.data?.currencyType || 'INR';
  const semFee = getCurrentSemesterFee(feesQuery.data, activeContext?.termNumber);

  const refetchAll = () => {
    attendanceQuery.refetch();
    timetableQuery.refetch();
    iaQuery.refetch();
    lessonQuery.refetch();
    feesQuery.refetch();
  };

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Compact Hero Summary Strip */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 p-4 text-white shadow-md sm:p-5">
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-indigo-200">
              <span className="rounded-full bg-white/10 px-2.5 py-0.5">
                {activeContext?.termName} • Sec {activeContext?.section}
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono">{user?.usn}</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              {getGreeting()}, {user?.name?.split(' ')[0] || 'Student'}
            </h1>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <Link
                to="/timetable"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/25"
              >
                <Calendar className="h-3.5 w-3.5" />
                Timetable ({todayCount} today)
              </Link>
              <SyncButton
                isFetching={
                  attendanceQuery.isFetching ||
                  iaQuery.isFetching ||
                  lessonQuery.isFetching ||
                  feesQuery.isFetching
                }
                onRefresh={refetchAll}
                label="Refresh"
              />
            </div>
          </div>

          <div className="flex w-full items-center gap-4 rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur-md sm:w-auto">
            <DonutGauge
              percentage={overallAttPct}
              size={72}
              strokeWidth={7}
              label={`${overallAttPct}%`}
              sublabel="Overall"
              darkTrack
            />
            <div className="text-xs">
              <div className="font-semibold text-white">Overall Attendance</div>
              <div className="text-indigo-100/80">
                {totalPresent} / {totalTaken} classes
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-emerald-300">
                {overallMargin.text}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Compact 4-Tile KPI Row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Subjects Safe"
          value={`${courses.length - atRiskCount} / ${courses.length}`}
          sublabel={atRiskCount > 0 ? `${atRiskCount} below 75%` : 'All above 75%'}
          icon={atRiskCount > 0 ? <UserCheck className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
          tone={atRiskCount > 0 ? 'amber' : 'emerald'}
        />
        <StatCard
          label={`${semFee.label} Pending`}
          value={formatCurrency(semFee.balance, currency)}
          sublabel={`Paid: ${formatCurrency(semFee.paid, currency)}`}
          icon={<CreditCard className="h-5 w-5" />}
          tone={semFee.balance > 0 ? 'amber' : 'emerald'}
        />
        <StatCard
          label="Timetable"
          value={`${todayCount} classes`}
          sublabel={`${todayName} • Tap Schedule`}
          icon={<Calendar className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          label="IA Subjects"
          value={iaList.length}
          sublabel={`${activeContext?.termName}`}
          icon={<Award className="h-5 w-5" />}
          tone="slate"
        />
      </div>

      {/* Single-View Bento Grid: Attendance + IA Marks + Syllabus */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Compact 2-Column Subject Attendance Grid (No long scroll!) */}
        <Card className="lg:col-span-7">
          <CardHeader
            title="Attendance & Margin"
            subtitle="75% target"
            icon={<UserCheck className="h-4 w-4" />}
            action={
              <Link
                to="/attendance"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Details <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          <div className="p-3.5 sm:p-4">
            {courses.length === 0 ? (
              <EmptyState title="No attendance logged yet" />
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {courses.map((c) => {
                  const pct = Math.round(c.percentage);
                  const margin = calculateAttendanceMargin(c.presentCount, c.attendanceCount, 75);
                  const barColor =
                    pct >= 85
                      ? 'bg-emerald-500'
                      : pct >= 75
                        ? 'bg-indigo-500'
                        : pct >= 65
                          ? 'bg-amber-500'
                          : 'bg-rose-500';
                  return (
                    <Link
                      key={c.courseCode}
                      to="/attendance"
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 transition-colors hover:border-indigo-200 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-slate-700"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-semibold text-slate-900 dark:text-white" title={c.courseName}>
                          {c.courseShortName || c.courseName}
                        </span>
                        <Badge tone={pct >= 75 ? 'emerald' : pct >= 65 ? 'amber' : 'rose'}>
                          {pct}%
                        </Badge>
                      </div>
                      <div className="relative mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                        <div
                          className="absolute inset-y-0 z-10 w-0.5 bg-slate-500/70"
                          style={{ left: '75%' }}
                        />
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                          style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                        />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-1 text-[11px]">
                        <span className="font-mono text-slate-400">
                          {c.presentCount}/{c.attendanceCount}
                        </span>
                        <span
                          className={`truncate font-medium ${
                            margin.status === 'safe'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : margin.status === 'borderline'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {margin.text}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </Card>

        {/* Right Compact Column: IA Marks + Syllabus */}
        <div className="space-y-4 lg:col-span-5">
          {/* Compact IA Marks */}
          <Card>
            <CardHeader
              title="IA Marks"
              icon={<Award className="h-4 w-4" />}
              action={
                <Link
                  to="/academics"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  All <ArrowRight className="h-3 w-3" />
                </Link>
              }
            />
            <div className="divide-y divide-slate-100 px-4 py-2 dark:divide-slate-800/80">
              {iaList.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-400">No IA marks yet</p>
              ) : (
                iaList.map((row) => (
                  <div
                    key={row.courseShortName}
                    className="flex items-center justify-between gap-2 py-2 text-xs"
                  >
                    <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
                      {row.courseShortName}
                    </span>
                    <div className="flex shrink-0 flex-wrap gap-1">
                      {(row.iaScores ?? []).map((sc, i) => (
                        <Badge key={i} tone={sc.notConducted ? 'slate' : 'indigo'}>
                          {sc.notConducted
                            ? 'N/C'
                            : `${sc.scoreValue ?? sc.score ?? '—'}${sc.collegeMaxMarks ? `/${sc.collegeMaxMarks}` : ''}`}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* Compact Syllabus Progress */}
          <Card>
            <CardHeader
              title="Syllabus"
              icon={<BookOpen className="h-4 w-4" />}
              action={
                <Link
                  to="/academics?tab=syllabus"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Topics <ArrowRight className="h-3 w-3" />
                </Link>
              }
            />
            <div className="divide-y divide-slate-100 px-4 py-2 dark:divide-slate-800/80">
              {lessonPlans.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-400">No syllabus data yet</p>
              ) : (
                lessonPlans.slice(0, 5).map((lp) => {
                  const mods = lp.lessonPlanPortionCoveredSummaryDTO ?? [];
                  const done = mods.filter((m) => m.portionCoveredStatus === 'COMPLETED').length;
                  return (
                    <div
                      key={lp.courseCode}
                      className="flex items-center justify-between gap-2 py-2 text-xs"
                    >
                      <span className="truncate font-medium text-slate-800 dark:text-slate-100">
                        {lp.courseName}
                      </span>
                      <div className="flex shrink-0 items-center gap-1">
                        {mods.map((m, i) => (
                          <span
                            key={i}
                            className={`h-2.5 w-2.5 rounded-full ${
                              m.portionCoveredStatus === 'COMPLETED'
                                ? 'bg-emerald-500'
                                : 'bg-slate-200 dark:bg-slate-700'
                            }`}
                            title={`Module ${m.moduleNumber ?? i + 1}: ${m.portionCoveredStatus}`}
                          />
                        ))}
                        <span className="ml-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {done}/{mods.length}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
