import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, CreditCard, Printer, Receipt, Wallet, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import { GroupedBarChart } from '../components/Charts';
import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  ErrorBanner,
  formatCurrency,
  getCurrentSemesterFee,
  LoadingState,
  PageHeader,
  StatCard,
  SyncButton,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import type { FeeDetailsSummary, FeeReceipt, FeeTransaction } from '../types/dhi';

export const FeesPage: React.FC = () => {
  const { user, activeContext } = useAuth();
  const [tab, setTab] = useState<'details' | 'transactions' | 'receipts'>('details');
  const [expandedTerm, setExpandedTerm] = useState<string | null>(null);
  const [previewReceipt, setPreviewReceipt] = useState<FeeReceipt | null>(null);

  const summaryQuery = useQuery({
    queryKey: ['fees-summary', user?.id],
    queryFn: () =>
      apiRequest<FeeDetailsSummary>(
        `/studentprofile/get-student-fee-details?id=${encodeURIComponent(user!.id)}&role=STUDENT`
      ),
    enabled: !!user,
  });

  const configWiseQuery = useQuery({
    queryKey: ['fees-configwise', user?.id],
    queryFn: () =>
      apiRequest<FeeDetailsSummary>(
        `/reports/get-fee-details-data-config-wise?id=${encodeURIComponent(user!.id)}&role=STUDENT`
      ),
    enabled: !!user && tab === 'details',
  });

  const transactionsQuery = useQuery({
    queryKey: ['fees-transactions', user?.candidateId],
    queryFn: () =>
      apiRequest<FeeTransaction[]>(
        `/reports/getalltransactionsinascendingorderbycandidateig?candidateId=${encodeURIComponent(user!.candidateId)}`
      ),
    enabled: !!user?.candidateId && tab === 'transactions',
  });

  const receiptsQuery = useQuery({
    queryKey: ['fees-receipts', user?.candidateId],
    queryFn: () =>
      apiRequest<FeeReceipt[]>(`/studentreceipts?id=${encodeURIComponent(user!.candidateId)}`),
    enabled: !!user?.candidateId && tab === 'receipts',
  });

  const feeSummary = summaryQuery.data;
  const currency = feeSummary?.currencyType || 'INR';
  const termsList =
    configWiseQuery.data?.termwiseFeeDetailsList ?? feeSummary?.termwiseFeeDetailsList ?? [];
  const mergedForSem: FeeDetailsSummary | undefined = feeSummary
    ? { ...feeSummary, termwiseFeeDetailsList: termsList }
    : undefined;
  const semFee = getCurrentSemesterFee(mergedForSem, activeContext?.termNumber);

  return (
    <div className="space-y-4 animate-fade-up">
      <PageHeader
        title="Fees & Receipts"
        description={`${semFee.label} balance, payment history & receipts`}
        actions={
          <SyncButton
            isFetching={summaryQuery.isFetching || transactionsQuery.isFetching || receiptsQuery.isFetching}
            onRefresh={() => {
              summaryQuery.refetch();
              if (tab === 'details') configWiseQuery.refetch();
              if (tab === 'transactions') transactionsQuery.refetch();
              if (tab === 'receipts') receiptsQuery.refetch();
            }}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label={`${semFee.label} Payable`}
          value={formatCurrency(semFee.payable, currency)}
          sublabel="Semester total"
          icon={<CreditCard className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          label={`${semFee.label} Paid`}
          value={formatCurrency(semFee.paid, currency)}
          sublabel={`of ${formatCurrency(semFee.payable, currency)}`}
          icon={<Wallet className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label={`${semFee.label} Pending`}
          value={formatCurrency(semFee.balance, currency)}
          sublabel={semFee.balance > 0 ? 'Amount due' : 'No pending dues'}
          icon={<CreditCard className="h-5 w-5" />}
          tone={semFee.balance > 0 ? 'amber' : 'emerald'}
        />
        <StatCard
          label="Total Paid (All Sems)"
          value={formatCurrency(feeSummary?.totalPaidAmount, currency)}
          sublabel={`Overall due: ${formatCurrency(feeSummary?.totalBalance ?? 0, currency)}`}
          icon={<Receipt className="h-5 w-5" />}
          tone="slate"
        />
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto whitespace-nowrap rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xs dark:border-slate-800 dark:bg-[#131926]">
        {[
          { id: 'details', label: 'Semester Breakdown' },
          { id: 'transactions', label: 'Payment History' },
          { id: 'receipts', label: 'Receipts' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id as typeof tab)}
            className={`min-h-10 shrink-0 rounded-xl px-4 py-2 text-xs font-semibold transition-all active:scale-95 ${
              tab === item.id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'details' && (
        <div className="space-y-5">
          {termsList.length > 0 && (
            <Card>
              <CardHeader title="Semester-wise Fee Overview" subtitle="Paid vs Total Payable" />
              <div className="p-5">
                <GroupedBarChart
                  items={termsList.map((t) => ({
                    label: `Sem ${t.termNumber ?? ''}`,
                    primary: t.paidAmount ?? 0,
                    secondary: t.payableAmount ?? 0,
                    primaryLabel: formatCurrency(t.paidAmount, currency),
                    secondaryLabel: formatCurrency(t.payableAmount, currency),
                  }))}
                  primaryName="Paid"
                  secondaryName="Payable"
                />
              </div>
            </Card>
          )}
          <Card>
            <CardHeader title="Semester Fee Details" subtitle="Tap any semester to view component details" />
          <div className="divide-y divide-slate-100 p-5 dark:divide-slate-800/80">
            {summaryQuery.isLoading || configWiseQuery.isLoading ? (
              <LoadingState label="Loading fee ledger..." />
            ) : termsList.length === 0 ? (
              <EmptyState title="No fee breakdown available" />
            ) : (
              termsList.map((term, idx) => {
                const key = `${term.termNumber}-${idx}`;
                const isOpen = expandedTerm === key;
                return (
                  <div key={key} className="py-3.5">
                    <button
                      onClick={() => setExpandedTerm(isOpen ? null : key)}
                      className="flex w-full flex-wrap items-center justify-between gap-4 text-left"
                    >
                      <div className="flex items-center gap-2.5">
                        {isOpen ? (
                          <ChevronDown className="h-4 w-4 text-slate-400" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-slate-400" />
                        )}
                        <div>
                          <div className="text-sm font-semibold text-slate-900 dark:text-white">
                            Semester {term.termNumber} {term.degreeYearName ? `(${term.degreeYearName})` : ''}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            Payable: {formatCurrency(term.payableAmount, currency)} • Paid:{' '}
                            {formatCurrency(term.paidAmount, currency)}
                          </div>
                        </div>
                      </div>
                      <Badge tone={(term.balance ?? 0) > 0 ? 'amber' : 'emerald'}>
                        {(term.balance ?? 0) > 0
                          ? `Due: ${formatCurrency(term.balance, currency)}`
                          : 'Paid'}
                      </Badge>
                    </button>

                    {isOpen && term.studentFeeComponents && term.studentFeeComponents.length > 0 && (
                      <div className="mt-3 ml-6 overflow-x-auto rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400">
                              <th className="pb-2 font-semibold">Fee Item</th>
                              <th className="pb-2 font-semibold">Amount</th>
                              <th className="pb-2 font-semibold">Concession</th>
                              <th className="pb-2 font-semibold">Paid</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200/70 dark:divide-slate-700/70">
                            {term.studentFeeComponents.map((comp, cIdx) => (
                              <tr key={comp.id ?? cIdx}>
                                <td className="py-2 font-medium text-slate-800 dark:text-slate-200">
                                  {comp.componentName}
                                </td>
                                <td className="py-2 text-slate-600 dark:text-slate-300">
                                  {formatCurrency(comp.actualAmount, currency)}
                                </td>
                                <td className="py-2 text-slate-600 dark:text-slate-300">
                                  {formatCurrency(comp.concessionAmount, currency)}
                                </td>
                                <td className="py-2 font-semibold text-emerald-700 dark:text-emerald-400">
                                  {formatCurrency(comp.paidAmount, currency)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
          </Card>
        </div>
      )}

      {tab === 'transactions' && (
        <Card>
          <CardHeader title="Payment History" />
          <div className="p-4 sm:p-5">
            {transactionsQuery.isLoading ? (
              <LoadingState label="Loading payment history..." />
            ) : transactionsQuery.error ? (
              <ErrorBanner message={transactionsQuery.error.message} />
            ) : !(transactionsQuery.data?.length) ? (
              <EmptyState title="No payments recorded yet" />
            ) : (
              <>
                <div className="space-y-3 md:hidden">
                  {transactionsQuery.data.map((tx, i) => (
                    <div
                      key={tx.id ?? i}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {formatCurrency(tx.paidAmount, currency)}
                        </span>
                        <Badge tone={tx.isValid !== false ? 'emerald' : 'rose'}>
                          {tx.isValid !== false ? 'Paid' : 'Failed'}
                        </Badge>
                      </div>
                      <div className="mt-1.5 text-slate-600 dark:text-slate-300">
                        {tx.academicYear} • Sem {tx.termNumber} •{' '}
                        {tx.modesOfPayment?.[0]?.paymentType || tx.feeType || 'Online'}
                      </div>
                      <div className="mt-1 font-mono text-[11px] text-slate-400">
                        {tx.dateOfPayment || tx.transactionDateTime || '—'}
                        {tx.receiptNumbers?.length ? ` • #${tx.receiptNumbers.join(', ')}` : ''}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 uppercase text-slate-400 dark:border-slate-800">
                        <th className="pb-3 font-semibold">Date</th>
                        <th className="pb-3 font-semibold">Term</th>
                        <th className="pb-3 font-semibold">Mode</th>
                        <th className="pb-3 font-semibold">Receipt #</th>
                        <th className="pb-3 font-semibold">Amount</th>
                        <th className="pb-3 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {transactionsQuery.data.map((tx, i) => (
                        <tr key={tx.id ?? i}>
                          <td className="py-3 font-mono text-slate-600 dark:text-slate-300">
                            {tx.dateOfPayment || tx.transactionDateTime || '—'}
                          </td>
                          <td className="py-3 text-slate-800 dark:text-slate-200">
                            {tx.academicYear} • Sem {tx.termNumber}
                          </td>
                          <td className="py-3">
                            <Badge tone="slate">
                              {tx.modesOfPayment?.[0]?.paymentType || tx.feeType || 'Online'}
                            </Badge>
                          </td>
                          <td className="py-3 font-mono text-slate-600 dark:text-slate-400">
                            {tx.receiptNumbers?.join(', ') || '—'}
                          </td>
                          <td className="py-3 font-semibold text-slate-900 dark:text-white">
                            {formatCurrency(tx.paidAmount, currency)}
                          </td>
                          <td className="py-3">
                            <Badge tone={tx.isValid !== false ? 'emerald' : 'rose'}>
                              {tx.isValid !== false ? 'Paid' : 'Failed'}
                            </Badge>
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
      )}

      {tab === 'receipts' && (
        <Card>
          <CardHeader title="Fee Receipts" />
          <div className="p-4 sm:p-5">
            {receiptsQuery.isLoading ? (
              <LoadingState label="Loading receipts..." />
            ) : receiptsQuery.error ? (
              <ErrorBanner message={receiptsQuery.error.message} />
            ) : !(receiptsQuery.data?.length) ? (
              <EmptyState title="No receipts found" />
            ) : (
              <>
                <div className="space-y-3 md:hidden">
                  {receiptsQuery.data.map((r, i) => (
                    <div
                      key={r.id ?? i}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {r.receiptName || 'Fee Receipt'}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-indigo-600 dark:text-indigo-400">
                          #{r.receiptNumber} • {r.academicYear}
                        </div>
                        <div className="mt-1 font-bold text-slate-800 dark:text-slate-100">
                          {formatCurrency(r.totalAmount, currency)}
                        </div>
                      </div>
                      <button
                        onClick={() => setPreviewReceipt(r)}
                        className="min-h-9 shrink-0 rounded-xl bg-indigo-50 px-3 py-1.5 font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300"
                      >
                        View
                      </button>
                    </div>
                  ))}
                </div>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 uppercase text-slate-400 dark:border-slate-800">
                        <th className="pb-3 font-semibold">Receipt #</th>
                        <th className="pb-3 font-semibold">Title</th>
                        <th className="pb-3 font-semibold">Year</th>
                        <th className="pb-3 font-semibold">Amount</th>
                        <th className="pb-3 font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {receiptsQuery.data.map((r, i) => (
                        <tr key={r.id ?? i}>
                          <td className="py-3 font-mono font-semibold text-indigo-700 dark:text-indigo-400">
                            {r.receiptNumber}
                          </td>
                          <td className="py-3 font-medium text-slate-900 dark:text-white">
                            {r.receiptName || 'Fee Receipt'}
                          </td>
                          <td className="py-3 text-slate-600 dark:text-slate-400">{r.academicYear}</td>
                          <td className="py-3 font-semibold text-slate-900 dark:text-white">
                            {formatCurrency(r.totalAmount, currency)}
                          </td>
                          <td className="py-3">
                            <button
                              onClick={() => setPreviewReceipt(r)}
                              className="rounded-lg bg-indigo-50 px-3 py-1.5 font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300"
                            >
                              View / Print
                            </button>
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
      )}

      {previewReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs animate-fade-in sm:p-4">
          <div className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 text-slate-900 shadow-2xl sm:p-6">
            <div className="no-print mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Receipt #{previewReceipt.receiptNumber}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Printer className="h-3.5 w-3.5" /> Print
                </button>
                <button
                  onClick={() => setPreviewReceipt(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div className="text-center">
                <h4 className="text-base font-bold text-slate-900">
                  {previewReceipt.heading?.join(' ') || 'S-VYASA Deemed to be University'}
                </h4>
                <p className="text-slate-500">{previewReceipt.receiptName}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3.5">
                <div>
                  <span className="text-slate-400">Student:</span>{' '}
                  <strong>{previewReceipt.studentName}</strong>
                </div>
                <div>
                  <span className="text-slate-400">Academic Year:</span>{' '}
                  <strong>{previewReceipt.academicYear}</strong>
                </div>
                <div>
                  <span className="text-slate-400">Term:</span>{' '}
                  <strong>{previewReceipt.termName || previewReceipt.feesForTheTerm}</strong>
                </div>
                <div>
                  <span className="text-slate-400">Receipt #:</span>{' '}
                  <strong className="font-mono">{previewReceipt.receiptNumber}</strong>
                </div>
              </div>

              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="pb-2 font-semibold">Fee Item</th>
                    <th className="pb-2 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(previewReceipt.feeRecieptComponents ?? []).map((c, idx) => (
                    <tr key={idx}>
                      <td className="py-2 text-slate-800">{c.componentName}</td>
                      <td className="py-2 text-right font-medium text-slate-900">
                        {formatCurrency(c.componentAmount, currency)}
                      </td>
                    </tr>
                  ))}
                  <tr className="border-t-2 border-slate-200 font-bold text-slate-900">
                    <td className="py-2.5">Total Paid</td>
                    <td className="py-2.5 text-right">
                      {formatCurrency(previewReceipt.totalAmount, currency)}
                    </td>
                  </tr>
                </tbody>
              </table>

              {previewReceipt.amountInWords && (
                <p className="text-slate-600">
                  <strong>In words:</strong> {previewReceipt.amountInWords}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
