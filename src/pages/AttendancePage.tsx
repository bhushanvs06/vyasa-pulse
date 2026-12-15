import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, CheckCircle2, ClipboardCheck, ShieldAlert, XCircle } from 'lucide-react';
import { apiRequest } from '../api/client';
import {
  GroupedBarChart,
  HorizontalBarList,
  MonthlyCalendarGrid,
  TrendAreaChart,
} from '../components/Charts';
import {
  Badge,
  calculateAttendanceMargin,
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
  AttendanceBarGraphResponse,
  AttendanceCalendarResponse,
  AttendanceConfig,
  AttendanceOverallCourseResponse,
} from '../types/dhi';

export const AttendancePage: React.FC = () => {
  const { user, activeContext } = useAuth();
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [selectedCourse, setSelectedCourse] = useState<string>('ALL');
  const [courseMode, setCourseMode] = useState<'overall' | 'calendar'>('overall');

  const configQuery = useQuery({
    queryKey: ['att-config', activeContext?.degreeId, activeContext?.degreeBatch],
    queryFn: () =>
      apiRequest<AttendanceConfig>(
        `/studentatndconfig/findattendanceconfigbydegree?degreeid=${encodeURIComponent(activeContext!.degreeId)}&degreebatch=${encodeURIComponent(activeContext!.degreeBatch)}`
      ),
    enabled: !!activeContext,
  });

  const monthsQuery = useQuery({
    queryKey: ['att-months', user?.id, activeContext?.academicYear],
    queryFn: () =>
      apiRequest<string[]>(
        `/attendances/students/monthforall?academicyear=${encodeURIComponent(activeContext!.academicYear)}&studentid=${encodeURIComponent(user!.id)}`
      ),
    enabled: !!user && !!activeContext,
  });

  const barQuery = useQuery({
    queryKey: ['att-bargraph', user?.id, activeContext?.academicYear, selectedMonth],
    queryFn: () =>
      apiRequest<AttendanceBarGraphResponse>(
        `/attendances/students/bargraph?academicyear=${encodeURIComponent(activeContext!.academicYear)}&studentid=${encodeURIComponent(user!.id)}&month=${encodeURIComponent(selectedMonth)}`
      ),
    enabled: !!user && !!activeContext,
  });

  const courseOverallQuery = useQuery({
    queryKey: ['att-course-overall', user?.id, activeContext?.academicYear, selectedCourse],
    queryFn: () =>
      apiRequest<AttendanceOverallCourseResponse>(
        `/attendances/students/overall?academicyear=${encodeURIComponent(activeContext!.academicYear)}&coursecode=${encodeURIComponent(selectedCourse)}&studentid=${encodeURIComponent(user!.id)}`
      ),
    enabled: !!user && !!activeContext && selectedCourse !== 'ALL',
  });

  const activeCalendarMonth =
    selectedMonth !== 'ALL' ? selectedMonth : monthsQuery.data?.find((m) => m !== 'ALL') || 'DECEMBER';

  const courseCalendarQuery = useQuery({
    queryKey: ['att-course-calendar', user?.id, activeContext?.academicYear, selectedCourse, activeCalendarMonth],
    queryFn: () =>
      apiRequest<AttendanceCalendarResponse>(
        `/attendances/students/monthattendance?academicyear=${encodeURIComponent(activeContext!.academicYear)}&coursecode=${encodeURIComponent(selectedCourse)}&month=${encodeURIComponent(activeCalendarMonth)}&studentid=${encodeURIComponent(user!.id)}`
      ),
    enabled: !!user && !!activeContext && selectedCourse !== 'ALL' && courseMode === 'calendar',
  });

  const rawThreshold = configQuery.data?.shortageAttendanceCriteria?.filterMinPercentage;
  const threshold = rawThreshold && rawThreshold > 0 ? rawThreshold : 75;
  const summary =
    selectedCourse === 'ALL'
      ? barQuery.data?.summary
      : courseMode === 'calendar'
        ? courseCalendarQuery.data?.summary
        : courseOverallQuery.data?.summary;

  const courses = barQuery.data?.attendanceBarGraph ?? [];
  const months = monthsQuery.data ?? ['ALL'];

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title="Attendance"
        description={`Track your percentage & class margin • Required minimum: ${threshold}%`}
        actions={
          <SyncButton
            isFetching={barQuery.isFetching || courseOverallQuery.isFetching || courseCalendarQuery.isFetching}
            onRefresh={() => {
              barQuery.refetch();
              if (selectedCourse !== 'ALL') {
                courseOverallQuery.refetch();
                courseCalendarQuery.refetch();
              }
            }}
          />
        }
      />

      {/* Filter Bar */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:gap-4">
          <div className="w-full sm:min-w-48 sm:flex-1">
            <label
              htmlFor="att-course"
              className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400"
            >
              Subject
            </label>
            <select
              id="att-course"
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-base font-medium text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 sm:text-sm"
            >
              <option value="ALL">All Subjects</option>
              {courses.map((c) => (
                <option key={c.courseCode} value={c.courseCode}>
                  {c.courseName} ({c.courseCode})
                </option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-44">
            <label
              htmlFor="att-month"
              className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400"
            >
              Month
            </label>
            <select
              id="att-month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-base font-medium text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 sm:text-sm"
            >
              {months.map((m) => (
                <option key={m} value={m}>
                  {m === 'ALL' ? 'All Months' : m}
                </option>
              ))}
            </select>
          </div>

          {selectedCourse !== 'ALL' && (
            <div className="grid w-full grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-semibold dark:bg-slate-800 sm:inline-flex sm:w-auto">
              <button
                onClick={() => setCourseMode('overall')}
                className={`min-h-9 rounded-lg px-3 py-1.5 transition-colors ${
                  courseMode === 'overall'
                    ? 'bg-white text-indigo-700 shadow-2xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Monthly Trend
              </button>
              <button
                onClick={() => setCourseMode('calendar')}
                className={`min-h-9 rounded-lg px-3 py-1.5 transition-colors ${
                  courseMode === 'calendar'
                    ? 'bg-white text-indigo-700 shadow-2xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Daily Log
              </button>
            </div>
          )}
        </div>
      </Card>

      {barQuery.error && (
        <ErrorBanner message={barQuery.error.message} onRetry={() => barQuery.refetch()} />
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <StatCard
          label="Overall %"
          value={`${Math.round((summary?.percentage ?? 0) * 10) / 10}%`}
          icon={<ClipboardCheck className="h-5 w-5" />}
          tone={(summary?.percentage ?? 0) >= threshold ? 'emerald' : 'rose'}
        />
        <StatCard
          label="Classes Held"
          value={summary?.attendanceCount ?? 0}
          icon={<CalendarDays className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          label="Attended"
          value={summary?.presentCount ?? 0}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label="Missed"
          value={summary?.absentCount ?? 0}
          icon={<XCircle className="h-5 w-5" />}
          tone="rose"
        />
        <StatCard
          label="Exempt / N/A"
          value={summary?.notApplicableCount ?? 0}
          icon={<ShieldAlert className="h-5 w-5" />}
          tone="slate"
        />
      </div>

      {barQuery.isLoading ? (
        <LoadingState label="Loading attendance..." />
      ) : selectedCourse === 'ALL' ? (
        <div className="space-y-6">
          {/* Subject Margin Cards */}
          <Card>
            <CardHeader
              title="Subject-by-Subject Breakdown"
              subtitle="Click any subject to see its monthly & daily log"
            />
            <div className="p-4 sm:p-5">
              {courses.length === 0 ? (
                <EmptyState title="No attendance records yet" />
              ) : (
                <>
                  {/* Mobile Subject Cards */}
                  <div className="space-y-3 md:hidden">
                    {courses.map((c) => {
                      const margin = calculateAttendanceMargin(
                        c.presentCount,
                        c.attendanceCount,
                        threshold
                      );
                      return (
                        <button
                          key={c.courseCode}
                          type="button"
                          onClick={() => setSelectedCourse(c.courseCode)}
                          className="w-full rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-left transition-all active:scale-[0.99] dark:border-slate-800 dark:bg-slate-800/40"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 dark:text-white">
                                {c.courseName}
                              </div>
                              <div className="mt-0.5 font-mono text-[11px] text-slate-400">
                                {c.courseCode}
                              </div>
                            </div>
                            <Badge tone={c.percentage >= threshold ? 'emerald' : 'rose'}>
                              {Math.round(c.percentage * 10) / 10}%
                            </Badge>
                          </div>
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="text-slate-600 dark:text-slate-300">
                              Attended <strong>{c.presentCount}/{c.attendanceCount}</strong> • Missed{' '}
                              <strong className="text-rose-600 dark:text-rose-400">{c.absentCount}</strong>
                            </span>
                            <Badge
                              tone={
                                margin.status === 'safe'
                                  ? 'emerald'
                                  : margin.status === 'borderline'
                                    ? 'amber'
                                    : 'rose'
                              }
                            >
                              {margin.text}
                            </Badge>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-100 text-xs uppercase text-slate-400 dark:border-slate-800">
                          <th className="pb-3 font-semibold">Subject</th>
                          <th className="pb-3 font-semibold">Attended</th>
                          <th className="pb-3 font-semibold">Missed</th>
                          <th className="pb-3 font-semibold">Status</th>
                          <th className="pb-3 font-semibold">Class Margin</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                        {courses.map((c) => {
                          const margin = calculateAttendanceMargin(
                            c.presentCount,
                            c.attendanceCount,
                            threshold
                          );
                          return (
                            <tr
                              key={c.courseCode}
                              onClick={() => setSelectedCourse(c.courseCode)}
                              className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                            >
                              <td className="py-3.5 pr-4">
                                <div className="font-semibold text-slate-900 dark:text-white">
                                  {c.courseName}
                                </div>
                                <div className="font-mono text-xs text-slate-400">{c.courseCode}</div>
                              </td>
                              <td className="py-3.5 font-medium text-slate-700 dark:text-slate-300">
                                {c.presentCount} / {c.attendanceCount}
                              </td>
                              <td className="py-3.5 font-medium text-rose-600 dark:text-rose-400">
                                {c.absentCount}
                              </td>
                              <td className="py-3.5">
                                <Badge tone={c.percentage >= threshold ? 'emerald' : 'rose'}>
                                  {Math.round(c.percentage * 10) / 10}%
                                </Badge>
                              </td>
                              <td className="py-3.5">
                                <Badge
                                  tone={
                                    margin.status === 'safe'
                                      ? 'emerald'
                                      : margin.status === 'borderline'
                                        ? 'amber'
                                        : 'rose'
                                  }
                                >
                                  {margin.text}
                                </Badge>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </Card>

          {courses.length > 0 && (
            <Card>
              <CardHeader title="Visual Comparison" subtitle={`Period: ${selectedMonth}`} />
              <div className="p-5">
                <GroupedBarChart
                  items={courses.map((c) => ({
                    label: c.courseShortName || c.courseCode,
                    primary: c.presentCount,
                    secondary: c.attendanceCount,
                  }))}
                />
              </div>
            </Card>
          )}
        </div>
      ) : courseMode === 'overall' ? (
        <Card>
          <CardHeader
            title={`Monthly Trend — ${selectedCourse}`}
            subtitle="Switch to Daily Log above to inspect the calendar view"
          />
          <div className="space-y-6 p-5">
            {courseOverallQuery.isLoading ? (
              <LoadingState label="Loading monthly trend..." />
            ) : !(courseOverallQuery.data?.attendanceGraph?.length) ? (
              <EmptyState title="No monthly data available" />
            ) : (
              <>
                <TrendAreaChart
                  points={courseOverallQuery.data.attendanceGraph.map((g) => {
                    const pct =
                      g.percentage && g.percentage > 0
                        ? g.percentage
                        : g.attendanceCount > 0
                          ? (g.presentCount / g.attendanceCount) * 100
                          : 0;
                    return {
                      label: g.monthName,
                      value: pct,
                      subtitle: `${g.presentCount}/${g.attendanceCount}`,
                    };
                  })}
                  maxValue={100}
                  unit="%"
                  color="#6366f1"
                />
                <HorizontalBarList
                  threshold={threshold}
                  items={courseOverallQuery.data.attendanceGraph.map((g, idx) => {
                    const computedPct =
                      g.percentage && g.percentage > 0
                        ? g.percentage
                        : g.attendanceCount > 0
                          ? (g.presentCount / g.attendanceCount) * 100
                          : 0;
                    return {
                      key: `${g.monthName}-${idx}`,
                      label: g.monthName,
                      value: g.presentCount,
                      max: g.attendanceCount,
                      displayRight: `${g.presentCount}/${g.attendanceCount} (${Math.round(computedPct)}%)`,
                      tone: 'auto',
                    };
                  })}
                />
              </>
            )}
          </div>
        </Card>
      ) : (
        <Card>
          <CardHeader
            title={`Attendance Calendar — ${selectedCourse} (${activeCalendarMonth})`}
            subtitle="Green = Present • Red = Absent • Click any date for session details"
          />
          <div className="p-5">
            {courseCalendarQuery.isLoading ? (
              <LoadingState label="Loading calendar..." />
            ) : !(courseCalendarQuery.data?.tableDto?.length) ? (
              <EmptyState title={`No classes logged in ${activeCalendarMonth}`} />
            ) : (
              <MonthlyCalendarGrid
                emptyText="No class logged on this date"
                events={courseCalendarQuery.data.tableDto.map((entry) => {
                  const status = (entry.attendanceStatus || entry.title || '').toUpperCase();
                  const isPresent = status.includes('PRESENT');
                  const isAbsent = status.includes('ABSENT');
                  return {
                    date: entry.date || entry.start || '',
                    title: isPresent ? 'Present' : isAbsent ? 'Absent' : entry.attendanceStatus || 'Logged',
                    tone: isPresent ? 'emerald' : isAbsent ? 'rose' : 'slate',
                    subtitle: entry.day,
                  };
                })}
              />
            )}
          </div>
        </Card>
      )}
    </div>
  );
};
