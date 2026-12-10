import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import {
  AdminConsole,
  type AdminAuditRow,
  type AdminReportRow,
} from '@/components/admin/AdminConsole';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Admin Moderation',
};

async function AdminLoader() {
  const supabase = await createClient();
  if (!supabase) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-muted">
        Connect Supabase in <code className="rounded bg-slate-100 px-1">.env.local</code> to use
        the server-verified admin console.
      </div>
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center">
        <p className="font-bold text-navy">Admin authentication required</p>
        <Link
          href="/login"
          className="mt-4 inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white"
        >
          Log in
        </Link>
      </div>
    );
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, is_suspended')
    .eq('id', user.id)
    .single();

  if (!profile || profile.role !== 'admin' || profile.is_suspended) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
        <p className="font-bold text-red-900">Access Denied</p>
        <p className="mt-1 text-xs text-red-700">
          This area is restricted to server-verified BooksNearbyMe moderators.
        </p>
      </div>
    );
  }

  const [
    { count: userCount },
    { count: activeListingsCount },
    { count: activeRentalsCount },
    { data: reports },
    { data: auditLogs },
  ] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase
      .from('listings')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'active'),
    supabase
      .from('rentals')
      .select('id', { count: 'exact', head: true })
      .in('status', ['active', 'overdue']),
    supabase
      .from('reports')
      .select('id, target_type, target_id, reason, details, status, created_at')
      .order('created_at', { ascending: false })
      .limit(30),
    supabase
      .from('audit_logs')
      .select('id, action, entity_type, entity_id, created_at')
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-xs font-medium text-muted">Total Readers</p>
          <p className="mt-1 text-2xl font-bold text-navy">{userCount ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-xs font-medium text-muted">Active Listings</p>
          <p className="mt-1 text-2xl font-bold text-primary">{activeListingsCount ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-xs font-medium text-muted">Active / Overdue Rentals</p>
          <p className="mt-1 text-2xl font-bold text-navy">{activeRentalsCount ?? 0}</p>
        </div>
      </div>

      <AdminConsole
        reports={(reports ?? []) as AdminReportRow[]}
        auditLogs={(auditLogs ?? []) as AdminAuditRow[]}
      />
    </div>
  );
}

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-navy sm:text-3xl">Moderation &amp; Admin</h1>
        <p className="mt-1 text-sm text-muted">
          Review flagged listings, manage categories, and inspect audit logs.
        </p>
      </div>

      <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-surface" />}>
        <AdminLoader />
      </Suspense>
    </div>
  );
}
