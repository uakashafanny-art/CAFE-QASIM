import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Info, ShieldCheck } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { EmptyState, ErrorState } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { staffService } from '../../services/staffService';
import type { Profile, StaffRole } from '../../types/db';

export default function StaffPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data: staff, isLoading, error, refetch } = useQuery({
    queryKey: ['staff-list'],
    queryFn: () => staffService.list(),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: { is_active?: boolean; role?: StaffRole } }) =>
      staffService.update(id, patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-list'] });
      showToast('Staff record update ho gaya', 'success');
    },
    onError: (err) => showToast(err instanceof Error ? err.message : 'Update fail ho gaya', 'error'),
  });

  const handleToggleActive = (p: Profile) => {
    if (p.id === user?.id) {
      showToast('Aap apna khud ka account deactivate nahi kar sakte.', 'error');
      return;
    }
    updateMutation.mutate({ id: p.id, patch: { is_active: !p.is_active } });
  };

  return (
    <AdminLayout title="Staff Management">
      <div className="space-y-4 max-w-3xl">
        <div className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-4 flex items-start gap-3 text-xs sm:text-sm text-[#d7f0e8]">
          <Info className="w-5 h-5 text-[#fb923c] shrink-0 mt-0.5" />
          <p>
            Naye staff ke accounts Supabase Auth dashboard se bante hain; phir yahan unka role
            (Owner / Cashier) aur Active status set kiya ja sakta hai.
          </p>
        </div>

        {isLoading ? (
          <div className="h-40 bg-[#08302a] rounded-2xl animate-pulse" />
        ) : error ? (
          <ErrorState message="Staff list load nahi hui" onRetry={() => refetch()} />
        ) : !staff || staff.length === 0 ? (
          <EmptyState title="Koi staff profile nahi mila" />
        ) : (
          <div className="space-y-3">
            {staff.map((p) => {
              const isSelf = p.id === user?.id;
              return (
                <div
                  key={p.id}
                  className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-white text-base">{p.full_name}</span>
                      {p.role === 'owner' && <ShieldCheck className="w-4 h-4 text-[#fb923c]" />}
                    </div>
                    {p.email && <div className="text-xs text-[#a7d8cb]">{p.email}</div>}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <select
                      value={p.role}
                      disabled={isSelf || updateMutation.isPending}
                      onChange={(e) =>
                        updateMutation.mutate({
                          id: p.id,
                          patch: { role: e.target.value as StaffRole },
                        })
                      }
                      aria-label={`Role for ${p.full_name}`}
                      className="px-3 py-1.5 rounded-xl bg-[#06231f] border border-[#0e5a4d] text-white text-xs font-bold outline-none disabled:opacity-60"
                    >
                      <option value="owner">Owner</option>
                      <option value="cashier">Cashier</option>
                    </select>

                    <button
                      type="button"
                      disabled={isSelf || updateMutation.isPending}
                      onClick={() => handleToggleActive(p)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-black cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        p.is_active
                          ? 'bg-[#22c55e]/20 text-[#86efac]'
                          : 'bg-[#ef4444]/20 text-[#fca5a5]'
                      }`}
                    >
                      {p.is_active ? 'Active' : 'Inactive'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
