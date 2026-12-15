import { QueryClient } from '@tanstack/react-query';
import { apiRequest } from './client';
import type { UserProfile } from '../types/dhi';

const CACHE_PREFIX = 'vyasapulse_rq_v1_';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours persistent cache

export function createQueryClient(initialUser?: UserProfile | null) {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30 * 60 * 1000, // 30 minutes fresh — instant page switches & reloads
        gcTime: 24 * 60 * 60 * 1000, // Keep in memory 24 hours
        retry: 1,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
      },
    },
  });

  // Synchronously hydrate cached data BEFORE first render so there is zero waiting on refresh/reopen
  if (initialUser?.id) {
    hydrateQueryCache(client, initialUser.id);
  }

  return client;
}

interface PersistedEntry {
  queryKey: readonly unknown[];
  data: unknown;
  dataUpdatedAt: number;
}

export function hydrateQueryCache(queryClient: QueryClient, userId: string): number {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${userId}`);
    if (!raw) return 0;
    const entries = JSON.parse(raw) as PersistedEntry[];
    const now = Date.now();
    let count = 0;
    for (const entry of entries) {
      if (now - entry.dataUpdatedAt < CACHE_TTL_MS && entry.data !== undefined) {
        queryClient.setQueryData(entry.queryKey, entry.data, {
          updatedAt: entry.dataUpdatedAt,
        });
        count++;
      }
    }
    return count;
  } catch {
    return 0;
  }
}

export function persistQueryCache(queryClient: QueryClient, userId: string): void {
  try {
    const queries = queryClient.getQueryCache().getAll();
    const serializable: PersistedEntry[] = [];
    for (const q of queries) {
      if (q.state.status === 'success' && q.state.data !== undefined) {
        serializable.push({
          queryKey: q.queryKey,
          data: q.state.data,
          dataUpdatedAt: q.state.dataUpdatedAt,
        });
      }
    }
    localStorage.setItem(`${CACHE_PREFIX}${userId}`, JSON.stringify(serializable));
  } catch {
    // Ignore localStorage quota errors
  }
}

export function clearPersistedCache(userId?: string): void {
  if (userId) {
    localStorage.removeItem(`${CACHE_PREFIX}${userId}`);
    return;
  }
  Object.keys(localStorage)
    .filter((k) => k.startsWith(CACHE_PREFIX))
    .forEach((k) => localStorage.removeItem(k));
}

export function prefetchCoreStudentData(queryClient: QueryClient, user: UserProfile, force = false) {
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });

  const jobs: Array<{ key: readonly unknown[]; path: string }> = [
    {
      key: ['college-info'],
      path: '/backgroundimageconfig/header/collegeinfo',
    },
    {
      key: ['notifications-active', user.id],
      path: `/notifications/active/${user.id}/STUDENT`,
    },
    {
      key: ['notifications-all', user.id],
      path: `/notifications/${user.id}/STUDENT`,
    },
    {
      key: ['dash-attendance', user.id, user.academicYear],
      path: `/attendances/students/courses?studentid=${encodeURIComponent(user.id)}&academicyear=${encodeURIComponent(user.academicYear)}`,
    },
    {
      key: ['att-bargraph', user.id, user.academicYear, 'ALL'],
      path: `/attendances/students/bargraph?academicyear=${encodeURIComponent(user.academicYear)}&studentid=${encodeURIComponent(user.id)}&month=ALL`,
    },
    {
      key: ['dash-timetable', user.id, user.academicYear, user.termNumber, today],
      path: `/studentdashboard/studenttimetabllewidgetinfo?studentid=${encodeURIComponent(user.id)}&academicyear=${encodeURIComponent(user.academicYear)}&termNumber=${encodeURIComponent(user.termNumber)}&deptid=${encodeURIComponent(user.deptId)}&degreeid=${encodeURIComponent(user.degreeId)}&section=${encodeURIComponent(user.section)}&day=${encodeURIComponent(today)}&termBatch=${encodeURIComponent(user.degreeBatch)}&scheme=${encodeURIComponent(user.scheme)}`,
    },
    {
      key: ['dash-ia', user.id, user.academicYear, user.termNumber],
      path: `/studentdashboard/dashboardia?studentid=${encodeURIComponent(user.id)}&academicyear=${encodeURIComponent(user.academicYear)}&degreeid=${encodeURIComponent(user.degreeId)}&degreebatch=${encodeURIComponent(user.degreeBatch)}&deptid=${encodeURIComponent(user.deptId)}&termno=${encodeURIComponent(user.termNumber)}&scheme=${encodeURIComponent(user.scheme)}&section=${encodeURIComponent(user.section)}&assessment-type=INTERNAL_ASSESSMENT&oa-type=INTERNAL_ASSESSMENT`,
    },
    {
      key: ['dash-lessonplan', user.id, user.academicYear, user.termNumber],
      path: `/studentdashboard/getlessonplan?academicyear=${encodeURIComponent(user.academicYear)}&degreeid=${encodeURIComponent(user.degreeId)}&deptid=${encodeURIComponent(user.deptId)}&semid=${encodeURIComponent(user.termNumber)}&section=${encodeURIComponent(user.section)}&studentid=${encodeURIComponent(user.id)}&category=ALL&degreebatch=${encodeURIComponent(user.degreeBatch)}`,
    },
    {
      key: ['fees-summary', user.id],
      path: `/studentprofile/get-student-fee-details?id=${encodeURIComponent(user.id)}&role=STUDENT`,
    },
  ];

  // Skip network calls for queries that already have fresh cached data unless forced
  const pendingJobs = force
    ? jobs
    : jobs.filter((job) => {
        const state = queryClient.getQueryState(job.key);
        return !state?.data || state.isInvalidated;
      });

  if (pendingJobs.length === 0) return Promise.resolve([]);

  return Promise.allSettled(
    pendingJobs.map((job) =>
      queryClient.prefetchQuery({
        queryKey: job.key,
        queryFn: () => apiRequest(job.path),
      })
    )
  );
}
