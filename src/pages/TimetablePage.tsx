import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Clock, FileText, MapPin, Sparkles, Video, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import { MonthlyCalendarGrid, VerticalMetricBarChart } from '../components/Charts';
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
  AssessmentScheduleGroup,
  CalendarEvent,
  HolidayItem,
  TimetableEntry,
  TimetableWeekResponse,
} from '../types/dhi';

type TimetableTab = 'class' | 'assessments' | 'events';

export const TimetablePage: React.FC = () => {
  const [tab, setTab] = useState<TimetableTab>('class');

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title="Schedule & Events"
        description="Your weekly classes, upcoming internal exams, academic events & holidays"
      />

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto whitespace-nowrap rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xs dark:border-slate-800 dark:bg-[#131926]">
        {[
          { id: 'class', label: 'Class Timetable' },
          { id: 'assessments', label: 'Exam Schedules' },
          { id: 'events', label: 'Events & Holidays' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id as TimetableTab)}
            className={`min-h-10 shrink-0 rounded-xl px-4 py-2 text-xs font-semibold transition-all active:scale-95 ${
              tab === item.id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'class' && <ClassTimetableView />}
      {tab === 'assessments' && <AssessmentSchedulesView />}
      {tab === 'events' && <EventsAndHolidaysView />}
    </div>
  );
};

const DAYS_FALLBACK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const ClassTimetableView: React.FC = () => {
  const { user, activeContext } = useAuth();
  const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const [viewMode, setViewMode] = useState<'day' | 'week'>('day');
  const [selectedDay, setSelectedDay] = useState<string>(
    DAYS_FALLBACK.includes(todayName) ? todayName : 'Monday'
  );
  const [weekNumber, setWeekNumber] = useState<number>(0);

  const daysQuery = useQuery({
    queryKey: ['tt-days', activeContext?.academicYear, activeContext?.termNumber],
    queryFn: () =>
      apiRequest<string[]>(
        `/timetable/getdays?degreeid=${encodeURIComponent(activeContext!.degreeId)}&deptid=${encodeURIComponent(activeContext!.deptId)}&termnumber=${encodeURIComponent(activeContext!.termNumber)}&academicyear=${encodeURIComponent(activeContext!.academicYear)}&section=${encodeURIComponent(activeContext!.section)}&scheme=${encodeURIComponent(activeContext!.scheme)}&degreebatch=${encodeURIComponent(activeContext!.degreeBatch)}`
      ),
    enabled: !!activeContext,
  });

  const dayQuery = useQuery({
    queryKey: ['tt-day', user?.id, activeContext?.academicYear, activeContext?.termNumber, selectedDay],
    queryFn: () =>
      apiRequest<TimetableEntry[]>(
        `/timetable/student?studentid=${encodeURIComponent(user!.id)}&academicyear=${encodeURIComponent(activeContext!.academicYear)}&termNumber=${encodeURIComponent(activeContext!.termNumber)}&deptid=${encodeURIComponent(activeContext!.deptId)}&degreeid=${encodeURIComponent(activeContext!.degreeId)}&section=${encodeURIComponent(activeContext!.section)}&day=${encodeURIComponent(selectedDay)}&termBatch=${encodeURIComponent(activeContext!.degreeBatch)}&scheme=${encodeURIComponent(activeContext!.scheme)}`
      ),
    enabled: !!user && !!activeContext && viewMode === 'day',
  });

  const days = daysQuery.data && daysQuery.data.length > 0 ? daysQuery.data : DAYS_FALLBACK;

  const weekQuery = useQuery({
    queryKey: ['tt-week', user?.id, activeContext?.academicYear, activeContext?.termNumber, weekNumber],
    queryFn: async (): Promise<TimetableWeekResponse> => {
      try {
        const res = await apiRequest<TimetableWeekResponse>(
          `/timetable/studentweekview?studentid=${encodeURIComponent(user!.id)}&academicyear=${encodeURIComponent(activeContext!.academicYear)}&termNumber=${encodeURIComponent(activeContext!.termNumber)}&deptid=${encodeURIComponent(activeContext!.deptId)}&degreeid=${encodeURIComponent(activeContext!.degreeId)}&section=${encodeURIComponent(activeContext!.section)}&termBatch=${encodeURIComponent(activeContext!.degreeBatch)}&scheme=${encodeURIComponent(activeContext!.scheme)}&weeknumber=${weekNumber}`
        );
        if (res?.sectionTimetable?.length) return res;
      } catch {
        // Fallback to day-wise timetable endpoints when institution does not configure week-numbered timetables
      }

      const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const results = await Promise.all(
        dayNames.map((d) =>
          apiRequest<TimetableEntry[]>(
            `/timetable/student?studentid=${encodeURIComponent(user!.id)}&academicyear=${encodeURIComponent(activeContext!.academicYear)}&termNumber=${encodeURIComponent(activeContext!.termNumber)}&deptid=${encodeURIComponent(activeContext!.deptId)}&degreeid=${encodeURIComponent(activeContext!.degreeId)}&section=${encodeURIComponent(activeContext!.section)}&day=${encodeURIComponent(d)}&termBatch=${encodeURIComponent(activeContext!.degreeBatch)}&scheme=${encodeURIComponent(activeContext!.scheme)}`
          ).catch(() => [] as TimetableEntry[])
        )
      );

      return {
        sectionTimetable: [
          {
            mondayTimetable: results[0],
            tuesdayTimetable: results[1],
            wednesdayTimetable: results[2],
            thursdayTimetable: results[3],
            fridayTimetable: results[4],
            saturdayTimetable: results[5],
          },
        ],
      };
    },
    enabled: !!user && !!activeContext && viewMode === 'week',
  });

  const weekSection = weekQuery.data?.sectionTimetable?.[0];

  const weekColumns = [
    { label: 'Monday', list: weekSection?.mondayTimetable ?? [] },
    { label: 'Tuesday', list: weekSection?.tuesdayTimetable ?? [] },
    { label: 'Wednesday', list: weekSection?.wednesdayTimetable ?? [] },
    { label: 'Thursday', list: weekSection?.thursdayTimetable ?? [] },
    { label: 'Friday', list: weekSection?.fridayTimetable ?? [] },
    { label: 'Saturday', list: weekSection?.saturdayTimetable ?? [] },
  ];

  return (
    <div className="space-y-5">
      <Card className="p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
          <div className="grid w-full grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-semibold dark:bg-slate-800 sm:inline-flex sm:w-auto">
            <button
              onClick={() => setViewMode('day')}
              className={`min-h-9 rounded-lg px-3.5 py-1.5 transition-colors ${
                viewMode === 'day'
                  ? 'bg-white text-indigo-700 shadow-2xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Day View
            </button>
            <button
              onClick={() => setViewMode('week')}
              className={`min-h-9 rounded-lg px-3.5 py-1.5 transition-colors ${
                viewMode === 'week'
                  ? 'bg-white text-indigo-700 shadow-2xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Week View
            </button>
          </div>

          {viewMode === 'day' ? (
            <div className="grid w-full grid-cols-6 gap-1.5 sm:flex sm:w-auto sm:flex-wrap">
              {days.map((d) => (
                <button
                  key={d}
                  onClick={() => setSelectedDay(d)}
                  className={`min-h-9 rounded-xl px-2 py-1.5 text-center text-xs font-semibold transition-colors active:scale-95 sm:px-3 ${
                    selectedDay === d
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {d.slice(0, 3)}
                </button>
              ))}
            </div>
          ) : (
            <div className="grid w-full grid-cols-3 gap-2 text-xs sm:flex sm:w-auto sm:items-center">
              <button
                onClick={() => setWeekNumber((w) => w - 1)}
                className="min-h-9 rounded-xl border border-slate-200 px-3 py-1.5 font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                ← Prev
              </button>
              <button
                onClick={() => setWeekNumber(0)}
                className="min-h-9 rounded-xl bg-indigo-50 px-3 py-1.5 font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
              >
                This Week
              </button>
              <button
                onClick={() => setWeekNumber((w) => w + 1)}
                className="min-h-9 rounded-xl border border-slate-200 px-3 py-1.5 font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                Next →
              </button>
            </div>
          )}

          <div className="flex justify-end">
            <SyncButton
              isFetching={dayQuery.isFetching || weekQuery.isFetching}
              onRefresh={() => (viewMode === 'day' ? dayQuery.refetch() : weekQuery.refetch())}
            />
          </div>
        </div>
      </Card>

      {viewMode === 'day' ? (
        dayQuery.isLoading ? (
          <LoadingState label={`Loading ${selectedDay} classes...`} />
        ) : dayQuery.error ? (
          <ErrorBanner message={dayQuery.error.message} />
        ) : !(dayQuery.data?.length) ? (
          <EmptyState title={`No classes scheduled on ${selectedDay}`} />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {dayQuery.data.map((slot, idx) => (
              <Card key={`${slot.id ?? 'slot'}-${slot.startTime ?? ''}-${idx}`} className="p-5 hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 font-mono text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                    <Clock className="h-3.5 w-3.5" />
                    {slot.startTime} – {slot.endTime}
                  </span>
                  <Badge tone="slate">{slot.courseType || 'Class'}</Badge>
                </div>
                <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                  {slot.courseName || slot.courseShortName}
                </h3>
                <p className="mt-0.5 font-mono text-xs text-slate-400">{slot.courseCode}</p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                  <span>{slot.faculties?.map((f) => f.facultyName).join(', ') || 'Faculty TBD'}</span>
                  <div className="flex items-center gap-2">
                    {slot.roomNumber && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" /> {slot.roomNumber}
                      </span>
                    )}
                    {slot.meetingJoinUrl && (
                      <a
                        href={slot.meetingJoinUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        <Video className="h-3.5 w-3.5" /> Join
                      </a>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : weekQuery.isLoading ? (
        <LoadingState label="Loading weekly schedule..." />
      ) : weekQuery.error ? (
        <ErrorBanner message={weekQuery.error.message} />
      ) : (
        <div className="space-y-5">
          <Card>
            <CardHeader title="Classes Per Day" subtitle="Weekly workload overview" />
            <div className="p-5">
              <VerticalMetricBarChart
                items={weekColumns.map((col) => ({
                  label: col.label.slice(0, 3),
                  value: col.list.length,
                  max: Math.max(1, ...weekColumns.map((c) => c.list.length)),
                  displayValue: `${col.list.length}`,
                  tone: 'indigo',
                }))}
              />
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {weekColumns.map((col) => (
              <Card key={col.label}>
                <CardHeader title={col.label} subtitle={`${col.list.length} classes`} />
                <div className="space-y-2.5 p-4">
                  {col.list.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-400">No classes</p>
                  ) : (
                    col.list.map((slot, i) => (
                      <div
                        key={`${slot.id ?? 'slot'}-${slot.startTime ?? ''}-${i}`}
                        className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/50"
                      >
                        <div className="flex items-center justify-between font-mono text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                          <span>
                            {slot.startTime} – {slot.endTime}
                          </span>
                          {slot.roomNumber && (
                            <span className="text-slate-500 dark:text-slate-400">{slot.roomNumber}</span>
                          )}
                        </div>
                        <div className="mt-1 font-semibold text-slate-900 dark:text-white">
                          {slot.courseName || slot.courseShortName}
                        </div>
                        <div className="mt-0.5 text-slate-500 dark:text-slate-400">
                          {slot.faculties?.[0]?.facultyName || slot.courseCode}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface QpStatusInfo {
  courseName?: string;
  courseCode?: string;
  date?: string;
  iaMaxScore?: number;
  completionStatus?: string;
  evaluationStatus?: string;
  fileName?: string;
  faculties?: Array<{ facultyName?: string }>;
}

const AssessmentSchedulesView: React.FC = () => {
  const { user, activeContext } = useAuth();
  const [assessmentType, setAssessmentType] = useState<'INTERNAL_ASSESSMENT' | 'OTHER_ASSESSMENT'>(
    'INTERNAL_ASSESSMENT'
  );
  const [selectedQpId, setSelectedQpId] = useState<string | null>(null);

  const subTypesQuery = useQuery({
    queryKey: ['sched-subtypes', activeContext?.academicYear, activeContext?.termNumber, assessmentType],
    queryFn: () =>
      apiRequest<string[]>(
        `/internal-assessment/score/student/getSubAssessmentTypes?degreeid=${encodeURIComponent(activeContext!.degreeId)}&deptid=${encodeURIComponent(activeContext!.deptId)}&termno=${encodeURIComponent(activeContext!.termNumber)}&academicyear=${encodeURIComponent(activeContext!.academicYear)}&section=${encodeURIComponent(activeContext!.section)}&scheme=${encodeURIComponent(activeContext!.scheme)}&degreebatch=${encodeURIComponent(activeContext!.degreeBatch)}&assessmentType=${assessmentType}`
      ),
    enabled: !!activeContext,
  });

  const subType =
    subTypesQuery.data?.[0] ||
    (assessmentType === 'INTERNAL_ASSESSMENT' ? 'INTERNAL_ASSESSMENT' : '');

  const numbersQuery = useQuery({
    queryKey: ['sched-numbers', activeContext?.academicYear, activeContext?.termNumber, assessmentType, subType],
    queryFn: () =>
      apiRequest<Record<string, string>>(
        `/internal-assessment/score/student/assessmentNumbers?degreeid=${encodeURIComponent(activeContext!.degreeId)}&termno=${encodeURIComponent(activeContext!.termNumber)}&academicyear=${encodeURIComponent(activeContext!.academicYear)}&deptid=${encodeURIComponent(activeContext!.deptId)}&scheme=${encodeURIComponent(activeContext!.scheme)}&degreebatch=${encodeURIComponent(activeContext!.degreeBatch)}&section=${encodeURIComponent(activeContext!.section)}&assessment-type=${assessmentType}&oa-type=${encodeURIComponent(subType)}`
      ),
    enabled: !!activeContext && !!subType,
  });

  const numberKeys = Object.keys(numbersQuery.data ?? {});

  const scheduleQuery = useQuery({
    queryKey: [
      'ia-schedule',
      user?.id,
      activeContext?.academicYear,
      activeContext?.termNumber,
      assessmentType,
      subType,
      numberKeys.join(','),
    ],
    queryFn: () =>
      apiRequest<AssessmentScheduleGroup[]>(
        `/internal-assessment/score/student/schedule?studentid=${encodeURIComponent(user!.id)}&degreeid=${encodeURIComponent(activeContext!.degreeId)}&termno=${encodeURIComponent(activeContext!.termNumber)}&academicyear=${encodeURIComponent(activeContext!.academicYear)}&section=${encodeURIComponent(activeContext!.section)}&assessmentSubType=${encodeURIComponent(subType)}&assessmentType=${assessmentType}&deptid=${encodeURIComponent(activeContext!.deptId)}&scheme=${encodeURIComponent(activeContext!.scheme)}&degreebatch=${encodeURIComponent(activeContext!.degreeBatch)}`,
        { method: 'POST', body: numberKeys }
      ),
    enabled: !!user && !!activeContext && !!subType && numberKeys.length > 0,
  });

  const qpQuery = useQuery({
    queryKey: ['qp-detail', selectedQpId, user?.id],
    queryFn: () =>
      apiRequest<QpStatusInfo>(
        `/internal/getqpandstudentevalstatus?id=${encodeURIComponent(selectedQpId!)}&studentid=${encodeURIComponent(user!.id)}`
      ),
    enabled: !!selectedQpId && !!user,
  });

  return (
    <div className="space-y-5">
      <Card className="p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
          <div className="grid w-full grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-semibold dark:bg-slate-800 sm:inline-flex sm:w-auto">
            <button
              onClick={() => setAssessmentType('INTERNAL_ASSESSMENT')}
              className={`min-h-9 rounded-lg px-3 py-1.5 transition-colors ${
                assessmentType === 'INTERNAL_ASSESSMENT'
                  ? 'bg-white text-indigo-700 shadow-2xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Internal (IA)
            </button>
            <button
              onClick={() => setAssessmentType('OTHER_ASSESSMENT')}
              className={`min-h-9 rounded-lg px-3 py-1.5 transition-colors ${
                assessmentType === 'OTHER_ASSESSMENT'
                  ? 'bg-white text-indigo-700 shadow-2xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Other (OA)
            </button>
          </div>
          <div className="flex justify-end">
            <SyncButton isFetching={scheduleQuery.isFetching} onRefresh={() => scheduleQuery.refetch()} />
          </div>
        </div>
      </Card>

      {scheduleQuery.isLoading ? (
        <LoadingState label="Loading exam schedule..." />
      ) : !(scheduleQuery.data?.length) ? (
        <EmptyState title="No exam schedules announced for this term" />
      ) : (
        <div className="space-y-4">
          {scheduleQuery.data.map((group, idx) => (
            <Card key={idx}>
              <CardHeader
                title={group.assessmentName || `Assessment ${group.assessmentNumber}`}
                subtitle={`${group.assessmentDetails?.length ?? 0} papers`}
              />
              <div className="grid grid-cols-1 gap-3 p-5 md:grid-cols-2">
                {(group.assessmentDetails ?? []).map((det, j) => (
                  <div
                    key={det.id ?? j}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone="indigo">{det.courseCode}</Badge>
                        <span className="font-mono text-slate-500 dark:text-slate-400">
                          {det.date} • {det.startTime}–{det.endTime}
                        </span>
                      </div>
                      <h4 className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                        {det.courseName}
                      </h4>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2.5 dark:border-slate-700">
                      <span className="text-slate-500 dark:text-slate-400">
                        Max Marks: <strong className="text-slate-800 dark:text-slate-200">{det.maxMarks ?? '—'}</strong>
                      </span>
                      {(det.assessmentId || det.id) && (
                        <button
                          onClick={() => setSelectedQpId(det.assessmentId || det.id || null)}
                          className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                        >
                          <FileText className="h-3.5 w-3.5" /> Paper Info
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      {selectedQpId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#131926]">
            <div className="mb-4 flex items-center justify-between">
              <h4 className="text-base font-bold text-slate-900 dark:text-white">Exam Paper Info</h4>
              <button
                onClick={() => setSelectedQpId(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {qpQuery.isLoading ? (
              <p className="text-xs text-slate-500">Loading details...</p>
            ) : qpQuery.data ? (
              <div className="space-y-2.5 text-xs">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {qpQuery.data.courseName} ({qpQuery.data.courseCode})
                  </div>
                  <div className="mt-1 text-slate-500 dark:text-slate-400">
                    Date: {qpQuery.data.date || '—'} • Max Marks: {qpQuery.data.iaMaxScore ?? '—'}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge tone="indigo">Exam: {qpQuery.data.completionStatus || 'Scheduled'}</Badge>
                  <Badge tone="emerald">Eval: {qpQuery.data.evaluationStatus || 'Pending'}</Badge>
                </div>
                {qpQuery.data.fileName && (
                  <div className="text-slate-600 dark:text-slate-300">
                    Question Paper File: <strong>{qpQuery.data.fileName}</strong>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No paper metadata available yet.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const EventsAndHolidaysView: React.FC = () => {
  const { user, activeContext } = useAuth();
  const [category, setCategory] = useState('ALL');

  const eventsQuery = useQuery({
    queryKey: ['events', activeContext?.deptId, activeContext?.degreeId, category],
    queryFn: () =>
      apiRequest<CalendarEvent[]>(
        `/calendarevents/calendareventsbycategory?deptid=${encodeURIComponent(activeContext!.deptId)}&category=${encodeURIComponent(category)}&degreeid=${encodeURIComponent(activeContext!.degreeId)}&id=${encodeURIComponent(user!.id)}`
      ),
    enabled: !!user && !!activeContext,
  });

  const holidaysQuery = useQuery({
    queryKey: ['holidays', activeContext?.degreeId],
    queryFn: () =>
      apiRequest<HolidayItem[]>(
        `/holidays/getholidaybydegree?degreeid=${encodeURIComponent(activeContext!.degreeId)}`
      ),
    enabled: !!activeContext,
  });

  const calendarEvents = [
    ...(eventsQuery.data ?? []).map((ev) => ({
      date: ev.startDate || '',
      title: ev.eventName || 'Campus Event',
      tone: 'indigo' as const,
      subtitle: ev.eventCategory || 'Event',
    })),
    ...(holidaysQuery.data ?? []).map((h) => ({
      date: h.date || '',
      title: h.reasonForHoliday || 'Holiday',
      tone: 'amber' as const,
      subtitle: h.holidayCategory || 'Holiday',
    })),
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Interactive Academic Calendar"
          subtitle="Blue = Events • Amber = Holidays • Click any date to view details"
          icon={<Calendar className="h-4 w-4" />}
        />
        <div className="p-5">
          <MonthlyCalendarGrid events={calendarEvents} emptyText="No events or holidays on this day" />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader
          title="Campus Events"
          icon={<Sparkles className="h-4 w-4" />}
          action={
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="ALL">All Events</option>
              <option value="COLLEGE">College</option>
              <option value="DEPARTMENT">Department</option>
              <option value="UNIVERSITY">University</option>
            </select>
          }
        />
        <div className="space-y-3 p-5">
          {eventsQuery.isLoading ? (
            <LoadingState label="Loading events..." />
          ) : !(eventsQuery.data?.length) ? (
            <EmptyState title="No events scheduled" />
          ) : (
            eventsQuery.data.map((ev, i) => (
              <div
                key={`${ev.id ?? 'ev'}-${ev.startDate ?? ''}-${i}`}
                className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {ev.eventName}
                  </span>
                  <Badge tone="indigo">{ev.eventCategory || 'Event'}</Badge>
                </div>
                {ev.eventDescription && (
                  <p className="mt-1 text-slate-600 dark:text-slate-300">{ev.eventDescription}</p>
                )}
                <p className="mt-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {ev.startDate}
                  {ev.endDate && ev.endDate !== ev.startDate ? ` → ${ev.endDate}` : ''}
                </p>
              </div>
            ))
          )}
        </div>
      </Card>

      <Card>
        <CardHeader title="Academic Holidays" icon={<Calendar className="h-4 w-4" />} />
        <div className="p-4 sm:p-5">
          {holidaysQuery.isLoading ? (
            <LoadingState label="Loading holidays..." />
          ) : !(holidaysQuery.data?.length) ? (
            <EmptyState title="No holidays listed" />
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="space-y-2.5 md:hidden">
                {holidaysQuery.data.map((h, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {h.reasonForHoliday}
                      </div>
                      <div className="mt-0.5 font-mono text-slate-500 dark:text-slate-400">{h.date}</div>
                    </div>
                    <Badge tone="amber">{h.holidayCategory || 'Holiday'}</Badge>
                  </div>
                ))}
              </div>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 uppercase text-slate-400 dark:border-slate-800">
                      <th className="pb-2.5 font-semibold">Date</th>
                      <th className="pb-2.5 font-semibold">Holiday</th>
                      <th className="pb-2.5 font-semibold">Type</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {holidaysQuery.data.map((h, i) => (
                      <tr key={i}>
                        <td className="py-2.5 font-mono text-slate-700 dark:text-slate-300">{h.date}</td>
                        <td className="py-2.5 font-medium text-slate-900 dark:text-white">
                          {h.reasonForHoliday}
                        </td>
                        <td className="py-2.5">
                          <Badge tone="amber">{h.holidayCategory || 'Holiday'}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </Card>
    </div>
    </div>
  );
};
