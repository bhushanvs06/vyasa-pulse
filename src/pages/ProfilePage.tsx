import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, User } from 'lucide-react';
import { apiRequest } from '../api/client';
import {
  Badge,
  Card,
  ErrorBanner,
  formatFieldLabel,
  LoadingState,
  PageHeader,
  SyncButton,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';

export const ProfilePage: React.FC = () => {
  const { user } = useAuth();
  const [openSection, setOpenSection] = useState<string | null>(null);

  const formQuery = useQuery({
    queryKey: ['student-form', user?.id],
    queryFn: () => apiRequest<Record<string, unknown>>('/student-data-approval/student-form'),
    enabled: !!user,
  });

  const photoQuery = useQuery({
    queryKey: ['student-photo', user?.id],
    queryFn: () =>
      apiRequest<{ image?: string; data?: string }>('/preAdmissionBasicConfig/image', {
        method: 'POST',
        body: { objectId: user!.id },
      }),
    enabled: !!user?.id,
    retry: false,
  });

  const formData = formQuery.data ?? {};
  const photoSrc = photoQuery.data?.image || photoQuery.data?.data;

  const sections = Object.entries(formData).filter(
    ([, val]) => val !== null && val !== undefined && typeof val === 'object' && !Array.isArray(val)
  );

  const scalarFields = Object.entries(formData).filter(
    ([, val]) => val !== null && val !== undefined && val !== '' && typeof val !== 'object'
  );

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title="My Profile"
        description="Your student ID card, contact & academic records"
        actions={<SyncButton isFetching={formQuery.isFetching} onRefresh={() => formQuery.refetch()} />}
      />

      {/* Student ID Header */}
      <Card className="p-6">
        <div className="flex flex-wrap items-center gap-5">
          {photoSrc ? (
            <img
              src={photoSrc.startsWith('data:') ? photoSrc : `data:image/jpeg;base64,${photoSrc}`}
              alt={user?.name}
              className="h-20 w-20 rounded-2xl object-cover ring-2 ring-indigo-200 dark:ring-indigo-500/40"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <User className="h-9 w-9" />
            </div>
          )}
          <div className="space-y-1.5">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">{user?.name}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {user?.email} {user?.mobile ? `• ${user.mobile}` : ''}
            </p>
            <div className="flex flex-wrap gap-2 pt-0.5">
              <Badge tone="indigo">USN: {user?.usn}</Badge>
              <Badge tone="slate">{user?.deptName || user?.deptId}</Badge>
              <Badge tone="emerald">
                Sem {user?.termNumber} • Sec {user?.section}
              </Badge>
            </div>
          </div>
        </div>
      </Card>

      {formQuery.isLoading ? (
        <LoadingState label="Loading your profile details..." />
      ) : formQuery.error ? (
        <ErrorBanner message={formQuery.error.message} />
      ) : (
        <div className="space-y-4">
          {scalarFields.length > 0 && (
            <Card className="p-5">
              <h3 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">
                Basic Information
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {scalarFields.map(([k, v]) => (
                  <div
                    key={k}
                    className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/50"
                  >
                    <div className="font-medium text-slate-400 dark:text-slate-400">
                      {formatFieldLabel(k)}
                    </div>
                    <div className="mt-1 break-words font-semibold text-slate-800 dark:text-slate-100">
                      {String(v)}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {sections.map(([sectionName, sectionObj]) => {
            const entries = Object.entries(sectionObj as Record<string, unknown>).filter(
              ([, v]) => v !== null && v !== undefined && v !== '' && typeof v !== 'object'
            );
            if (entries.length === 0) return null;
            const isOpen = openSection === sectionName;
            return (
              <Card key={sectionName}>
                <button
                  onClick={() => setOpenSection(isOpen ? null : sectionName)}
                  className="flex min-h-12 w-full items-center justify-between px-5 py-3.5 text-left active:bg-slate-50 dark:active:bg-slate-800/40"
                >
                  <div className="flex items-center gap-2.5">
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    )}
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {formatFieldLabel(sectionName)}
                    </span>
                  </div>
                  <Badge tone="slate">{entries.length} fields</Badge>
                </button>
                {isOpen && (
                  <div className="grid grid-cols-1 gap-3 border-t border-slate-100 p-5 dark:border-slate-800 sm:grid-cols-2 lg:grid-cols-3">
                    {entries.map(([k, v]) => (
                      <div
                        key={k}
                        className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/50"
                      >
                        <div className="font-medium text-slate-400">{formatFieldLabel(k)}</div>
                        <div className="mt-1 break-words font-semibold text-slate-800 dark:text-slate-100">
                          {String(v)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
