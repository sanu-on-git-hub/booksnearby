'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AlertCircle, CheckCircle2, Download, Loader2, Trash2 } from 'lucide-react';
import { deleteAccountAction, updateProfileAction } from '@/app/profile/actions';

interface ProfileFormProps {
  initialProfile: {
    display_name: string;
    city: string;
    neighborhood: string;
    bio: string;
    phone: string;
    show_phone: boolean;
  };
}

export function ProfileForm({ initialProfile }: ProfileFormProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initialProfile.display_name);
  const [city, setCity] = useState(initialProfile.city);
  const [neighborhood, setNeighborhood] = useState(initialProfile.neighborhood);
  const [bio, setBio] = useState(initialProfile.bio);
  const [phone, setPhone] = useState(initialProfile.phone);
  const [showPhone, setShowPhone] = useState(initialProfile.show_phone);

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);

    const res = await updateProfileAction({
      display_name: displayName,
      city,
      neighborhood,
      bio,
      phone,
      show_phone: showPhone,
    });
    setSaving(false);

    if (!res.ok) {
      setError(res.error ?? 'Could not save profile.');
      return;
    }
    setNotice('Profile saved successfully.');
    router.refresh();
  }

  async function handleDelete(e: React.FormEvent) {
    e.preventDefault();
    setDeleting(true);
    setError(null);
    const res = await deleteAccountAction(deleteConfirm);
    setDeleting(false);

    if (!res.ok) {
      setError(res.error ?? 'Could not delete account.');
      return;
    }
    router.push('/');
    router.refresh();
  }

  return (
    <div className="space-y-8">
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-primary-soft/60 p-3.5 text-sm text-navy">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
          <span>{notice}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-border bg-surface p-6">
        <h2 className="text-lg font-bold text-navy">Student Profile</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="p-name" className="block text-sm font-medium text-navy">
              Display Name *
            </label>
            <input
              id="p-name"
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-navy"
            />
          </div>

          <div>
            <label htmlFor="p-city" className="block text-sm font-medium text-navy">
              City
            </label>
            <input
              id="p-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-navy"
            />
          </div>

          <div>
            <label htmlFor="p-area" className="block text-sm font-medium text-navy">
              Neighborhood / Campus
            </label>
            <input
              id="p-area"
              type="text"
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-navy"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="p-bio" className="block text-sm font-medium text-navy">
              Short Bio
            </label>
            <textarea
              id="p-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="e.g. Final year B.Tech student, happy to meet near library."
              className="mt-1.5 w-full rounded-xl border border-border bg-background p-3.5 text-sm text-navy"
            />
          </div>

          <div>
            <label htmlFor="p-phone" className="block text-sm font-medium text-navy">
              Phone (optional)
            </label>
            <input
              id="p-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-navy"
            />
          </div>

          <div className="flex items-center pt-6">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-navy-soft">
              <input
                type="checkbox"
                checked={showPhone}
                onChange={(e) => setShowPhone(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-primary"
              />
              Allow buyers/renters to see phone on profile
            </label>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Save Changes
        </button>
      </form>

      {/* Data Export */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-6">
        <div>
          <h2 className="text-base font-bold text-navy">Export Your Data</h2>
          <p className="mt-1 text-xs text-muted">
            Download a JSON copy of your profile, listings, favorites, wanted requests, and sent
            messages.
          </p>
        </div>
        <a
          href="/api/profile/export"
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-navy hover:border-primary"
        >
          <Download className="h-3.5 w-3.5 text-primary" />
          Export JSON
        </a>
      </div>

      {/* Danger Zone */}
      <form
        onSubmit={handleDelete}
        className="space-y-3 rounded-2xl border border-red-200 bg-red-50/40 p-6"
      >
        <h2 className="text-base font-bold text-red-800">Delete Account</h2>
        <p className="text-xs text-red-700">
          Permanently removes your profile, listings, and uploaded book photos. Type{' '}
          <strong>DELETE</strong> below to confirm.
        </p>
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={deleteConfirm}
            onChange={(e) => setDeleteConfirm(e.target.value)}
            placeholder="Type DELETE"
            className="h-10 rounded-xl border border-red-200 bg-white px-3.5 text-sm text-navy"
          />
          <button
            type="submit"
            disabled={deleting || deleteConfirm.trim() !== 'DELETE'}
            className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
            Delete My Account
          </button>
        </div>
      </form>
    </div>
  );
}
