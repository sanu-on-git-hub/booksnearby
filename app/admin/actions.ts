'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

async function requireAdmin() {
  const supabase = await createClient();
  if (!supabase) return { error: 'Supabase is not configured.' as const, supabase: null, adminId: null };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' as const, supabase: null, adminId: null };

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, is_suspended')
    .eq('id', user.id)
    .single();

  if (!profile || profile.role !== 'admin' || profile.is_suspended) {
    return { error: 'Admin privileges required.' as const, supabase: null, adminId: null };
  }

  return { error: null, supabase, adminId: user.id };
}

export async function moderateReportAction(
  reportId: string,
  decision: 'dismissed' | 'remove_listing' | 'suspend_user' | 'resolved',
) {
  const { error: authErr, supabase, adminId } = await requireAdmin();
  if (authErr || !supabase || !adminId) return { ok: false, error: authErr ?? 'Unauthorized' };

  const { data: report } = await supabase
    .from('reports')
    .select('id, target_type, target_id')
    .eq('id', reportId)
    .single();

  if (!report) return { ok: false, error: 'Report not found.' };

  if (decision === 'remove_listing' && report.target_type === 'listing') {
    await supabase
      .from('listings')
      .update({ status: 'removed' })
      .eq('id', report.target_id);
  }

  if (decision === 'suspend_user' && report.target_type === 'user') {
    await supabase
      .from('profiles')
      .update({ is_suspended: true })
      .eq('id', report.target_id);
  }

  const nextStatus = decision === 'dismissed' ? 'dismissed' : 'resolved';
  const { error } = await supabase
    .from('reports')
    .update({ status: nextStatus, resolved_by: adminId })
    .eq('id', reportId);

  if (error) return { ok: false, error: error.message };

  await supabase.from('audit_logs').insert({
    actor_id: adminId,
    action: `report_${decision}`,
    entity_type: report.target_type,
    entity_id: report.target_id,
    metadata: { report_id: reportId },
  });

  revalidatePath('/admin');
  revalidatePath('/marketplace');
  return { ok: true };
}

export async function addCategoryAction(
  kind: 'education_level' | 'board' | 'subject',
  name: string,
) {
  const { error: authErr, supabase, adminId } = await requireAdmin();
  if (authErr || !supabase || !adminId) return { ok: false, error: authErr ?? 'Unauthorized' };

  const clean = name.trim();
  if (clean.length < 2) return { ok: false, error: 'Category name is too short.' };

  const slug = `${kind}-${clean.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
  const { error } = await supabase.from('categories').insert({ kind, name: clean, slug });
  if (error) return { ok: false, error: error.message };

  await supabase.from('audit_logs').insert({
    actor_id: adminId,
    action: 'category_created',
    entity_type: 'category',
    metadata: { kind, name: clean, slug },
  });

  revalidatePath('/admin');
  return { ok: true };
}
