import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Edit2, Plus, Sparkles, Trash2, Upload, X } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AiImageGeneratorModal } from '../../components/admin/AiImageGeneratorModal';
import { FoodImage } from '../../components/site/FoodImage';
import { ConfirmDialog, EmptyState, ErrorState } from '../../components/ui/Primitives';
import { useToast } from '../../context/ToastContext';
import { useDeals } from '../../hooks/useMenu';
import { formatRs } from '../../lib/format';
import { dealsService } from '../../services/dealsService';
import { storageService } from '../../services/storageService';
import type { Deal } from '../../types/db';

export default function DealsManagePage() {
  const { data: deals, isLoading, error, refetch } = useDeals(true);
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Deal | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Deal | null>(null);
  const [aiModalOpen, setAiModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [uploading, setUploading] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setPrice('');
    setDescription('');
    setImageUrl('');
    setIsAvailable(true);
    setIsActive(true);
    setFormOpen(true);
  };

  const openEdit = (d: Deal) => {
    setEditing(d);
    setName(d.name);
    setPrice(String(d.price));
    setDescription(d.description ?? '');
    setImageUrl(d.image_url ?? '');
    setIsAvailable(d.is_available);
    setIsActive(d.is_active);
    setFormOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const numPrice = Math.round(Number(price));
      if (!name.trim()) throw new Error('Deal ka naam likhein.');
      if (Number.isNaN(numPrice) || numPrice < 0) throw new Error('Sahi price likhein.');

      if (editing) {
        await dealsService.updateDeal(editing.id, {
          name: name.trim(),
          price: numPrice,
          description: description.trim() || null,
          image_url: imageUrl.trim() || null,
          is_available: isAvailable,
          is_active: isActive,
        });
      } else {
        await dealsService.createDeal({
          name: name.trim(),
          price: numPrice,
          badge: 'Deal',
          description: description.trim() || null,
          image_url: imageUrl.trim() || null,
          is_available: isAvailable,
          is_active: isActive,
          sort_order: (deals?.length ?? 0) + 1,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deals'] });
      setFormOpen(false);
      showToast(editing ? 'Deal update ho gayi' : 'Nayi deal add ho gayi', 'success');
    },
    onError: (err) => showToast(err instanceof Error ? err.message : 'Save fail ho gaya', 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => dealsService.deleteOrDeactivateDeal(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['deals'] });
      setDeleteTarget(null);
      showToast(
        res.action === 'deactivated'
          ? 'Deal purane orders mein use hui hai — inactive kar di gayi.'
          : 'Deal delete ho gayi.',
        'info'
      );
    },
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await storageService.uploadMenuImage(file, 'deals', editing?.id ?? 'new');
      setImageUrl(url);
      showToast('Tasveer upload ho gayi', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload fail ho gaya', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <AdminLayout title="Deals Management">
      <div className="space-y-4">
        <div className="flex justify-between items-center gap-3">
          <p className="text-sm text-[#a7d8cb]">Website aur POS ke liye khaas combo deals manage karein.</p>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 bg-[#f97316] hover:bg-[#fb923c] text-white font-black text-sm px-5 py-2.5 rounded-full cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Nayi Deal</span>
          </button>
        </div>

        {isLoading ? (
          <div className="h-40 bg-[#08302a] rounded-2xl animate-pulse" />
        ) : error ? (
          <ErrorState message="Deals load nahi ho sakin" onRetry={() => refetch()} />
        ) : !deals || deals.length === 0 ? (
          <EmptyState title="Abhi koi deal nahi hai" />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {deals.map((deal) => (
              <div
                key={deal.id}
                className={`bg-[#08302a] border rounded-2xl p-4 space-y-3 ${
                  !deal.is_active ? 'border-[#ef4444]/40 opacity-65' : 'border-[#0e5a4d]'
                }`}
              >
                <div className="aspect-[16/10] rounded-xl overflow-hidden">
                  <FoodImage src={deal.image_url} alt={deal.name} className="w-full h-full object-cover" />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-black text-white">{deal.name}</h3>
                    <span className="text-base font-black text-[#fb923c] tabular-nums">
                      {formatRs(deal.price)}
                    </span>
                  </div>
                  <p className="text-xs text-[#a7d8cb] mt-1">{deal.description}</p>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                      deal.is_available ? 'bg-[#22c55e]/20 text-[#86efac]' : 'bg-[#ef4444]/20 text-[#fca5a5]'
                    }`}
                  >
                    {deal.is_available ? 'Available' : 'Khatam'}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(deal)}
                      aria-label={`Edit ${deal.name}`}
                      className="p-2 rounded-lg bg-[#0b453c] hover:bg-[#0e5a4d] text-white cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(deal)}
                      aria-label={`Delete ${deal.name}`}
                      className="p-2 rounded-lg bg-[#0b453c] hover:bg-[#ef4444]/30 text-[#fca5a5] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {formOpen && (
        <div
          className="fixed inset-0 z-[90] bg-black/80 flex items-center justify-center p-4 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFormOpen(false);
          }}
        >
          <div className="w-full max-w-lg bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-5 my-auto animate-sheet-up">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-black text-white">
                {editing ? `Edit: ${editing.name}` : 'Nayi Deal'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[#a7d8cb] hover:text-white cursor-pointer"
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
                  <label className="block text-xs font-bold text-[#d7f0e8] mb-1">Deal Naam *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#06231f] border border-[#0e5a4d] text-white text-sm outline-none focus:border-[#f97316]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#d7f0e8] mb-1">Price (Rs) *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#06231f] border border-[#0e5a4d] text-white text-sm outline-none tabular-nums focus:border-[#f97316]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#d7f0e8] mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#06231f] border border-[#0e5a4d] text-white text-sm outline-none focus:border-[#f97316]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#d7f0e8] mb-1.5">Deal Photo</label>
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex items-center gap-1.5 bg-[#0b453c] hover:bg-[#0e5a4d] text-white text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
                    <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                  </label>
                  <button
                    type="button"
                    onClick={() => setAiModalOpen(true)}
                    className="inline-flex items-center gap-1.5 bg-[#f97316]/20 border border-[#f97316]/50 hover:bg-[#f97316]/30 text-[#fb923c] text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>AI Photo Generate</span>
                  </button>
                </div>
                {imageUrl && (
                  <img
                    src={imageUrl}
                    alt="Deal preview"
                    className="mt-2.5 w-20 h-14 rounded-lg object-cover border border-[#0e5a4d]"
                  />
                )}
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#d7f0e8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                    className="accent-[#f97316] w-4 h-4"
                  />
                  Available
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#d7f0e8] cursor-pointer">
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
                  className="px-4 py-2.5 rounded-full text-sm font-bold bg-[#0b453c] text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="px-6 py-2.5 rounded-full text-sm font-black bg-[#f97316] hover:bg-[#fb923c] text-white cursor-pointer disabled:opacity-50"
                >
                  {saveMutation.isPending ? 'Saving...' : 'Save Deal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AiImageGeneratorModal
        open={aiModalOpen}
        defaultPrompt={name ? `${name}: ${description || 'Pakistani restaurant combo platter'}` : 'Pakistani BBQ platter deal'}
        onClose={() => setAiModalOpen(false)}
        onSelectImage={(url) => setImageUrl(url)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Deal Delete Karein?"
        message={`Kya aap "${deleteTarget?.name}" ko hatana chahte hain?`}
        confirmLabel="Haan, Hatayein"
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </AdminLayout>
  );
}
