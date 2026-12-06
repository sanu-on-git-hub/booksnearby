'use client';

import { useState } from 'react';
import { CheckCircle2, ShieldAlert, Trash2, UserX } from 'lucide-react';
import { addCategoryAction, moderateReportAction } from '@/app/admin/actions';

export interface AdminReportRow {
  id: string;
  target_type: string;
  target_id: string;
  reason: string;
  details: string | null;
  status: string;
  created_at: string;
}

export interface AdminAuditRow {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  created_at: string;
}

interface AdminConsoleProps {
  reports: AdminReportRow[];
  auditLogs: AdminAuditRow[];
}

export function AdminConsole({ reports: initialReports, auditLogs }: AdminConsoleProps) {
  const [reports, setReports] = useState(initialReports);
  const [notice, setNotice] = useState<string | null>(null);
  const [catKind, setCatKind] = useState<'education_level' | 'board' | 'subject'>('subject');
  const [catName, setCatName] = useState('');

  async function handleModeration(
    reportId: string,
    decision: 'dismissed' | 'remove_listing' | 'suspend_user' | 'resolved',
  ) {
    setNotice(null);
    const res = await moderateReportAction(reportId, decision);
    if (!res.ok) {
      setNotice(res.error ?? 'Action failed.');
      return;
    }
    setReports((prev) =>
      prev.map((r) =>
        r.id === reportId
          ? { ...r, status: decision === 'dismissed' ? 'dismissed' : 'resolved' }
          : r,
      ),
    );
    setNotice(`Moderation action "${decision}" completed and logged.`);
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const res = await addCategoryAction(catKind, catName);
    if (!res.ok) {
      setNotice(res.error ?? 'Could not create category.');
      return;
    }
    setCatName('');
    setNotice('Category added.');
  }

  return (
    <div className="space-y-8">
      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-primary-soft/60 px-4 py-3 text-xs font-medium text-navy">
          <CheckCircle2 className="h-4 w-4 text-primary" />
          <span>{notice}</span>
        </div>
      )}

      {/* Reports Queue */}
      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="inline-flex items-center gap-2 text-lg font-bold text-navy">
          <ShieldAlert className="h-5 w-5 text-amber-600" />
          Reports Queue ({reports.filter((r) => r.status === 'open').length} open)
        </h2>

        {reports.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No abuse reports submitted.</p>
        ) : (
          <div className="mt-4 divide-y divide-border">
            {reports.map((r) => (
              <div key={r.id} className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold uppercase text-navy">
                      {r.target_type}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-semibold capitalize ${
                        r.status === 'open'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-navy">{r.reason}</p>
                  {r.details && <p className="text-xs text-muted">{r.details}</p>}
                  <p className="mt-1 font-mono text-[11px] text-muted">Target ID: {r.target_id}</p>
                </div>

                {r.status === 'open' && (
                  <div className="flex flex-wrap gap-2">
                    {r.target_type === 'listing' && (
                      <button
                        type="button"
                        onClick={() => handleModeration(r.id, 'remove_listing')}
                        className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove Listing
                      </button>
                    )}
                    {r.target_type === 'user' && (
                      <button
                        type="button"
                        onClick={() => handleModeration(r.id, 'suspend_user')}
                        className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                      >
                        <UserX className="h-3.5 w-3.5" />
                        Suspend User
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleModeration(r.id, 'dismissed')}
                      className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted hover:text-navy"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Category Manager */}
      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="text-lg font-bold text-navy">Add Category / Board / Subject</h2>
        <form onSubmit={handleAddCategory} className="mt-4 flex flex-wrap gap-3">
          <select
            value={catKind}
            onChange={(e) =>
              setCatKind(e.target.value as 'education_level' | 'board' | 'subject')
            }
            className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-navy"
          >
            <option value="education_level">Education Level</option>
            <option value="board">Board / Exam</option>
            <option value="subject">Subject</option>
          </select>
          <input
            type="text"
            required
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="e.g. Data Structures"
            className="h-10 flex-1 rounded-xl border border-border bg-background px-3.5 text-sm text-navy"
          />
          <button
            type="submit"
            className="h-10 rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Add Category
          </button>
        </form>
      </section>

      {/* Audit Logs */}
      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="text-lg font-bold text-navy">Recent Audit Logs</h2>
        {auditLogs.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No administrative actions recorded yet.</p>
        ) : (
          <div className="mt-3 divide-y divide-border text-xs">
            {auditLogs.map((log) => (
              <div key={log.id} className="flex items-center justify-between py-2.5">
                <div>
                  <span className="font-semibold text-navy">{log.action}</span>{' '}
                  <span className="text-muted">({log.entity_type})</span>
                </div>
                <span className="text-muted">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
