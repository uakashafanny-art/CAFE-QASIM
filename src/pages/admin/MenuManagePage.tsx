import React, { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Edit2, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { FoodImage } from '../../components/site/FoodImage';
import { ConfirmDialog, EmptyState, ErrorState } from '../../components/ui/Primitives';
import { useToast } from '../../context/ToastContext';
import { resolveMenuItemImage } from '../../data/seedData';
import { useMenu } from '../../hooks/useMenu';
import { formatRs } from '../../lib/format';
import { menuService } from '../../services/menuService';
import { storageService } from '../../services/storageService';
import type { MenuItem } from '../../types/db';

export default function MenuManagePage() {
  const { data, isLoading, error, refetch } = useMenu(true);
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<number | 'all'>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MenuItem | null>(null);

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState<number>(1);
  const [rate, setRate] = useState('');
  const [badge, setBadge] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [uploading, setUploading] = useState(false);

  const categories = data?.categories ?? [];
  const items = data?.items ?? [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (catFilter !== 'all' && it.category_id !== catFilter) return false;
      if (!q) return true;
      return it.name.toLowerCase().includes(q);
    });
  }, [items, catFilter, search]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setCategoryId(categories[0]?.id ?? 1);
    setRate('');
    setBadge('');
    setDescription('');
    setImageUrl('');
    setIsAvailable(true);
    setIsActive(true);
    setFormOpen(true);
  };

  const openEdit = (item: MenuItem) => {
    setEditing(item);
    setName(item.name);
    setCategoryId(item.category_id);
    setRate(String(item.rate));
    setBadge(item.badge ?? '');
    setDescription(item.description ?? '');
    setImageUrl(item.image_url ?? '');
    setIsAvailable(item.is_available);
    setIsActive(item.is_active);
    setFormOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const numRate = Math.round(Number(rate));
      if (!name.trim()) throw new Error('Item ka naam likhein.');
      if (Number.isNaN(numRate) || numRate < 0) throw new Error('Sahi rate likhein.');

      if (editing) {
        const patch: Partial<MenuItem> = {
          name: name.trim(),
          rate: numRate,
          badge: badge.trim() || null,
          description: description.trim() || null,
          image_url: imageUrl.trim() || null,
          is_available: isAvailable,
          is_active: isActive,
        };
        if (categoryId !== editing.category_id) {
          patch.category_id = categoryId;
        }
        await menuService.updateItem(editing.id, patch);
      } else {
        await menuService.createItem({
          name: name.trim(),
          category_id: categoryId,
          rate: numRate,
          badge: badge.trim() || null,
          description: description.trim() || null,
          image_url: imageUrl.trim() || null,
          is_available: isAvailable,
          is_active: isActive,
          sort_order: items.length + 1,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu'] });
      setFormOpen(false);
      showToast(editing ? 'Item update ho gaya' : 'Naya item add ho gaya', 'success');
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Save fail ho gaya', 'error');
    },
  });

  const toggleAvailableMutation = useMutation({
    mutationFn: (item: MenuItem) =>
      menuService.updateItem(item.id, { is_available: !item.is_available }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu'] });
      showToast('Availability update ho gayi', 'success');
    },
    onError: (err) => showToast(err instanceof Error ? err.message : 'Update fail ho gaya', 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => menuService.deleteOrDeactivateItem(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['menu'] });
      setDeleteTarget(null);
      showToast(
        res.action === 'deactivated'
          ? 'Ye item purane orders mein use hua hai — delete ki jagah inactive kiya gaya.'
          : 'Item delete ho gaya.',
        'info'
      );
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Delete fail ho gaya', 'error');
    },
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await storageService.uploadMenuImage(file, 'items', editing?.id ?? 'new');
      setImageUrl(url);
      showToast('Tasveer upload ho gayi', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload fail ho gaya', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <AdminLayout title="Menu Management">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Menu item search..."
                aria-label="Search menu management"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--placeholder)] text-sm outline-none focus:border-[var(--accent-strong)]"
              />
            </div>

            <select
              value={catFilter}
              onChange={(e) =>
                setCatFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
              }
              aria-label="Filter category"
              className="px-3 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] text-sm font-bold outline-none"
            >
              <option value="all">Sab Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-sm px-5 py-2.5 rounded-full cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Naya Item</span>
          </button>
        </div>

        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-32 bg-[var(--skeleton-bg)] rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <ErrorState
            message={error instanceof Error ? error.message : 'Menu load nahi ho saka'}
            onRetry={() => refetch()}
          />
        ) : filtered.length === 0 ? (
          <EmptyState title="Koi item nahi mila" />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filtered.map((item) => (
              <div
                key={item.id}
                className={`bg-[var(--surface)] border shadow-[var(--card-shadow)] rounded-2xl p-3.5 flex gap-3 items-start ${
                  !item.is_active ? 'border-[var(--danger-border)] opacity-65' : 'border-[var(--border)]'
                }`}
              >
                <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0">
                  <FoodImage src={resolveMenuItemImage(item)} alt={item.name} className="w-full h-full object-cover" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-black text-[var(--text)] leading-snug truncate">{item.name}</h3>
                  </div>
                  <div className="text-xs text-[var(--muted)] mt-0.5">
                    {item.category_name} · <span className="text-[var(--price)] font-black tabular-nums">{formatRs(item.rate)}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 mt-3">
                    <button
                      type="button"
                      onClick={() => toggleAvailableMutation.mutate(item)}
                      className={`text-xs font-bold px-2.5 py-1 rounded-full cursor-pointer ${
                        item.is_available
                          ? 'bg-[var(--success-soft)] text-[var(--success-text)]'
                          : 'bg-[var(--danger-soft)] text-[var(--danger-text)]'
                      }`}
                    >
                      {item.is_available ? 'Available' : 'Khatam'}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      aria-label={`Edit ${item.name}`}
                      className="p-1.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] hover:opacity-90 cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Delete ${item.name}`}
                      className="p-1.5 rounded-lg bg-[var(--danger-soft)] border border-[var(--danger-border)] text-[var(--danger-text)] hover:opacity-90 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Item Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-[90] bg-[var(--overlay-bg)] flex items-center justify-center p-4 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFormOpen(false);
          }}
        >
          <div className="w-full max-w-lg bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-5 my-auto shadow-2xl animate-sheet-up">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-black text-[var(--text)]">
                {editing ? `Edit: ${editing.name}` : 'Naya Menu Item'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveMutation.mutate();
              }}
              className="space-y-3.5"
            >
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[var(--soft)] mb-1">Item Naam *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent-strong)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--soft)] mb-1">Category *</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm font-bold outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[var(--soft)] mb-1">Rate (Rs) *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={rate}
                    onChange={(e) => setRate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none tabular-nums focus:border-[var(--accent-strong)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--soft)] mb-1">Badge (Optional)</label>
                  <select
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm font-bold outline-none"
                  >
                    <option value="">Koi nahi</option>
                    <option value="Bestseller">Bestseller</option>
                    <option value="Special">Special</option>
                    <option value="Family">Family</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--soft)] mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent-strong)]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--soft)] mb-1.5">Item Photo</label>
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex items-center gap-1.5 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer hover:opacity-90">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
                    <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                  </label>
                </div>
                {imageUrl && (
                  <div className="mt-2.5 flex items-center gap-3">
                    <img
                      src={imageUrl}
                      alt="Preview"
                      className="w-16 h-12 rounded-lg object-cover border border-[var(--border)]"
                    />
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="text-xs text-[var(--danger-text)] hover:underline cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[var(--soft)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                    className="accent-[#f97316] w-4 h-4"
                  />
                  Available (uncheck = Khatam)
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[var(--soft)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="accent-[#f97316] w-4 h-4"
                  />
                  Active on Website
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2.5 rounded-full text-sm font-bold bg-[var(--surface-2)] border border-[var(--border)] text-[var(--soft)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="px-6 py-2.5 rounded-full text-sm font-black bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white cursor-pointer disabled:opacity-50"
                >
                  {saveMutation.isPending ? 'Saving...' : 'Save Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Item Delete Karein?"
        message={`Kya aap "${deleteTarget?.name}" ko hatana chahte hain? Agar ye item purane bills mein shamil hai to ye sirf inactive hoga.`}
        confirmLabel="Haan, Hatayein"
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </AdminLayout>
  );
}
