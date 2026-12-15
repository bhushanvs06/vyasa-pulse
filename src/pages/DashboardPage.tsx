import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpRight,
  Award,
  Bell,
  BookOpen,
  Calendar,
  Clock,
  CreditCard,
  MapPin,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import {
  DonutGauge,
  HorizontalBarList,
  VerticalMetricBarChart,
} from '../components/Charts';
import {
  Badge,
  calculateAttendanceMargin,
  Card,
  CardHeader,
  EmptyState,
  formatCurrency,
  getGreeting,
  StatCard,
  SyncButton,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import type {
  AttendanceCourse,
  CalendarEvent,
  DashboardIAItem,
  FeeDetailsSummary,
  LessonPlanWidgetItem,
  NotificationItem,
  TimetableEntry,
} from '../types/dhi';

function parseTimeToMinutes(t?: string): number | null {
  if (!t) return null;
  const match = t.trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?/i);
  if (!match) return null;
  let hr = Number(match[1]);
  const min = Number(match[2]);
  const mer = match[3]?.toUpperCase();
  if (mer === 'PM' && hr < 12) hr += 12;
  if (mer === 'AM' && hr === 12) hr = 0;
  return hr * 60 + min;
}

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

  const eventsQuery = useQuery({
    queryKey: ['dash-events', user?.id, activeContext?.deptId, activeContext?.degreeBatch],
    queryFn: () =>
      apiRequest<CalendarEvent[]>(
        `/hoddashboard/calendarevents?deptid=${encodeURIComponent(activeContext!.deptId)}&degree=${encodeURIComponent(activeContext!.degreeId)}&degreebatch=${encodeURIComponent(activeContext!.degreeBatch)}&id=${encodeURIComponent(user!.id)}`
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

  const alertsQuery = useQuery({
    queryKey: ['notifications-all', user?.id],
    queryFn: () => apiRequest<NotificationItem[]>(`/notifications/${user!.id}/STUDENT`),
    enabled: !!user,
  });

  const courses = attendanceQuery.data ?? [];
  const totalTaken = courses.reduce((sum, c) => sum + (c.attendanceCount || 0), 0);
  const totalPresent = courses.reduce((sum, c) => sum + (c.presentCount || 0), 0);
  const overallAttPct = totalTaken > 0 ? Math.round((totalPresent / totalTaken) * 1000) / 10 : 0;
  const overallMargin = calculateAttendanceMargin(totalPresent, totalTaken, 75);
  const atRiskCount = courses.filter((c) => c.percentage < 75).length;

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const todayClasses = (timetableQuery.data ?? []).map((slot) => {
    const startMin = parseTimeToMinutes(slot.startTime);
    const endMin = parseTimeToMinutes(slot.endTime);
    let status: 'live' | 'upcoming' | 'done' = 'upcoming';
    if (startMin !== null && endMin !== null) {
      if (nowMinutes >= startMin && nowMinutes <= endMin) status = 'live';
      else if (nowMinutes > endMin) status = 'done';
    }
    return { ...slot, status };
  });

  const nextClass =
    todayClasses.find((c) => c.status === 'live') ??
    todayClasses.find((c) => c.status === 'upcoming');

  const iaList = iaQuery.data ?? [];
  const lessonPlans = lessonQuery.data ?? [];
  const events = (eventsQuery.data ?? []).slice(0, 4);
  const alerts = (alertsQuery.data ?? []).slice(0, 4);

  const refetchAll = () => {
    attendanceQuery.refetch();
    timetableQuery.refetch();
    iaQuery.refetch();
    lessonQuery.refetch();
    eventsQuery.refetch();
    feesQuery.refetch();
    alertsQuery.refetch();
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Student Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 p-5 text-white shadow-lg sm:p-8">
        <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-indigo-200">
              <span className="rounded-full bg-white/10 px-3 py-1">
                {activeContext?.termName} • Section {activeContext?.section}
              </span>
              <span className="rounded-full bg-white/10 px-3 py-1 font-mono">
                {user?.usn}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {getGreeting()}, {user?.name?.split(' ')[0] || 'Student'}
            </h1>
            <p className="text-sm text-indigo-100/80">
              {nextClass ? (
                <>
                  {nextClass.status === 'live' ? 'Happening now: ' : 'Up next today: '}
                  <strong className="text-white">
                    {nextClass.courseName || nextClass.courseShortName}
                  </strong>{' '}
                  ({nextClass.startTime}
                  {nextClass.roomNumber ? ` • Room ${nextClass.roomNumber}` : ''})
                </>
              ) : (
                `${todayName} • ${todayClasses.length === 0 ? 'No classes scheduled today' : 'All classes completed for today'}`
              )}
            </p>
          </div>

          <div className="flex w-full items-center gap-4 rounded-2xl border border-white/15 bg-white/10 px-4 py-3.5 backdrop-blur-md sm:w-auto sm:px-5">
            <DonutGauge
              percentage={overallAttPct}
              size={84}
              strokeWidth={8}
              label={`${overallAttPct}%`}
              sublabel="Overall"
              darkTrack
            />
            <div className="text-xs">
              <div className="font-semibold text-white">Attendance</div>
              <div className="mt-0.5 text-indigo-100/80">
                {totalPresent} of {totalTaken} classes
              </div>
              <div className="mt-1 text-[11px] font-medium text-emerald-300">
                {overallMargin.text}
              </div>
              <Link
                to="/attendance"
                className="mt-1.5 inline-flex items-center gap-1 font-semibold text-indigo-200 hover:text-white"
              >
                View details <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Glance Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Subjects"
          value={courses.length}
          sublabel={atRiskCount > 0 ? `${atRiskCount} below 75%` : 'All above 75%'}
          icon={atRiskCount > 0 ? <UserCheck className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
          tone={atRiskCount > 0 ? 'amber' : 'emerald'}
        />
        <StatCard
          label="Today's Classes"
          value={todayClasses.length}
          sublabel={todayName}
          icon={<Clock className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          label="Fee Balance"
          value={
            feesQuery.data?.totalBalance === 0
              ? 'All Paid'
              : formatCurrency(feesQuery.data?.totalBalance, feesQuery.data?.currencyType)
          }
          sublabel={`Paid: ${formatCurrency(feesQuery.data?.totalPaidAmount, feesQuery.data?.currencyType)}`}
          icon={<CreditCard className="h-5 w-5" />}
          tone={feesQuery.data?.totalBalance ? 'amber' : 'emerald'}
        />
        <StatCard
          label="Circulars"
          value={alertsQuery.data?.length ?? 0}
          sublabel="University notices"
          icon={<Bell className="h-5 w-5" />}
          tone="slate"
        />
      </div>

      <div className="flex justify-end">
        <SyncButton
          isFetching={
            attendanceQuery.isFetching ||
            timetableQuery.isFetching ||
            iaQuery.isFetching ||
            lessonQuery.isFetching
          }
          onRefresh={refetchAll}
          label="Refresh Dashboard"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Course Attendance with Margin */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Subject Attendance"
            subtitle="75% minimum target line shown on bars"
            icon={<UserCheck className="h-4 w-4" />}
            action={
              <Link
                to="/attendance"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
              >
                Full calculator →
              </Link>
            }
          />
          <div className="p-5">
            {courses.length === 0 ? (
              <EmptyState title="No attendance logged yet" />
            ) : (
              <HorizontalBarList
                items={courses.map((c) => {
                  const margin = calculateAttendanceMargin(c.presentCount, c.attendanceCount, 75);
                  return {
                    key: c.courseCode,
                    label: c.courseName,
                    sublabel: c.courseCode,
                    value: c.presentCount,
                    max: c.attendanceCount,
                    hint: margin.text,
                    displayRight: `${Math.round(c.percentage)}%`,
                    tone: 'auto',
                  };
                })}
              />
            )}
          </div>
        </Card>

        {/* Today's Classes Timeline */}
        <Card>
          <CardHeader
            title="Today's Classes"
            subtitle={todayName}
            icon={<Clock className="h-4 w-4" />}
            action={
              <Link
                to="/timetable"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
              >
                Week view →
              </Link>
            }
          />
          <div className="space-y-3 p-5">
            {todayClasses.length === 0 ? (
              <EmptyState title="No classes today" description="Enjoy your day off!" />
            ) : (
              todayClasses.map((slot, idx) => (
                <div
                  key={`${slot.id ?? 'slot'}-${slot.startTime ?? ''}-${idx}`}
                  className={`rounded-xl border p-3.5 transition-all ${
                    slot.status === 'live'
                      ? 'border-indigo-300 bg-indigo-50/70 dark:border-indigo-500/40 dark:bg-indigo-500/10'
                      : slot.status === 'done'
                        ? 'border-slate-100 bg-slate-50/50 opacity-70 dark:border-slate-800 dark:bg-slate-800/30'
                        : 'border-slate-200/80 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-indigo-700 dark:text-indigo-300">
                      {slot.startTime} – {slot.endTime}
                    </span>
                    {slot.status === 'live' ? (
                      <Badge tone="emerald">Live Now</Badge>
                    ) : slot.roomNumber ? (
                      <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                        <MapPin className="h-3 w-3" /> {slot.roomNumber}
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                    {slot.courseName || slot.courseShortName}
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="truncate">{slot.faculties?.[0]?.facultyName || 'Faculty'}</span>
                    <span className="font-mono text-[11px]">{slot.courseCode}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Internal Assessment Snapshot */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent Internal Marks"
            subtitle={activeContext?.termName}
            icon={<Award className="h-4 w-4" />}
            action={
              <Link
                to="/academics"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
              >
                All results →
              </Link>
            }
          />
          <div className="p-5">
            {iaList.length === 0 ? (
              <EmptyState title="No internal assessment marks published yet" />
            ) : (
              <div className="space-y-5">
                <VerticalMetricBarChart
                  items={iaList.map((row) => {
                    const valid = (row.iaScores ?? []).filter((s) => !s.notConducted);
                    const latest = valid[valid.length - 1];
                    const score = Number(latest?.scoreValue ?? latest?.score ?? 0);
                    const max = Number(latest?.collegeMaxMarks ?? 50);
                    return {
                      label: row.courseShortName,
                      value: Number.isFinite(score) ? score : 0,
                      max: max > 0 ? max : 50,
                      displayValue: latest ? `${score}/${max}` : '—',
                      tone: 'indigo' as const,
                    };
                  })}
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {iaList.map((row) => (
                    <div
                      key={row.courseShortName}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div className="text-xs font-semibold text-slate-900 dark:text-white">
                        {row.courseShortName}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {(row.iaScores ?? []).map((sc, i) => (
                          <Badge key={i} tone={sc.notConducted ? 'slate' : 'indigo'}>
                            IA {sc.assessmentNumber ?? i + 1}:{' '}
                            {sc.notConducted
                              ? 'N/C'
                              : `${sc.scoreValue ?? sc.score ?? '—'}${sc.collegeMaxMarks ? `/${sc.collegeMaxMarks}` : ''}`}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Syllabus Progress */}
        <Card>
          <CardHeader
            title="Syllabus Progress"
            subtitle="Modules covered"
            icon={<BookOpen className="h-4 w-4" />}
            action={
              <Link
                to="/academics?tab=syllabus"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
              >
                Topics →
              </Link>
            }
          />
          <div className="space-y-3 p-5">
            {lessonPlans.length === 0 ? (
              <EmptyState title="No syllabus data yet" />
            ) : (
              lessonPlans.slice(0, 5).map((lp) => {
                const mods = lp.lessonPlanPortionCoveredSummaryDTO ?? [];
                const done = mods.filter((m) => m.portionCoveredStatus === 'COMPLETED').length;
                return (
                  <div
                    key={lp.courseCode}
                    className="rounded-xl border border-slate-100 p-3 dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
                        {lp.courseName}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {done}/{mods.length}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {mods.map((m, i) => (
                        <span
                          key={i}
                          className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                            m.portionCoveredStatus === 'COMPLETED'
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          M{m.moduleNumber ?? i + 1}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        {/* Events & Circulars */}
        <Card className="lg:col-span-3">
          <CardHeader title="Events & Announcements" icon={<Calendar className="h-4 w-4" />} />
          <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Upcoming Events
              </p>
              {events.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">No upcoming events.</p>
              ) : (
                events.map((ev, i) => (
                  <div
                    key={`${ev.id ?? 'ev'}-${ev.startDate ?? ''}-${i}`}
                    className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {ev.eventName}
                      </span>
                      <Badge tone="indigo">{ev.eventCategory || 'Event'}</Badge>
                    </div>
                    <p className="mt-1 text-slate-500 dark:text-slate-400">
                      {ev.startDate}
                      {ev.endDate && ev.endDate !== ev.startDate ? ` → ${ev.endDate}` : ''}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Recent Circulars
              </p>
              {alerts.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">No recent circulars.</p>
              ) : (
                alerts.map((al, i) => (
                  <div
                    key={`${al.id}-${al.createdAt ?? i}`}
                    className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {al.notificationTitle || 'University Circular'}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {al.createdAt ? new Date(al.createdAt).toLocaleDateString() : ''}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
