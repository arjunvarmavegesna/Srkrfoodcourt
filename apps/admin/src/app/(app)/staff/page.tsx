'use client';

import { useState } from 'react';
import { History, Plus, ShieldCheck, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { PHONE_REGEX, type CreateStaffInput, type Role, type StaffMember } from '@srkr/shared';

type StaffRole = CreateStaffInput['role'];
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Modal, Field } from '@/components/modal';
import { useActivity, useSaveStaff, useStaff, useUpdateStaff } from '@/lib/queries';
import { useRequireRole } from '@/hooks/use-require-role';
import { ROLE_LABEL } from '@/lib/nav';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';

const ASSIGNABLE: StaffRole[] = ['SUPER_ADMIN', 'ADMIN', 'KITCHEN_STAFF', 'CASHIER'];
const prettyAction = (a: string) => a.toLowerCase().replace(/_/g, ' ');

export default function StaffPage() {
  const { ready } = useRequireRole(['SUPER_ADMIN']);
  const { data: staff, isLoading } = useStaff();
  const { data: activity } = useActivity();
  const update = useUpdateStaff();
  const [adding, setAdding] = useState(false);

  if (!ready) return null;

  const changeRole = (s: StaffMember, role: Role) => update.mutate({ id: s.id, data: { role } });
  const toggleActive = (s: StaffMember) => update.mutate({ id: s.id, data: { isBlocked: !s.isBlocked } });

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-extrabold tracking-tight">Staff</h1>
        </div>
        <Button onClick={() => setAdding(true)}><UserPlus className="h-4 w-4" /> Add staff</Button>
      </div>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}</div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-soft">
          {(staff ?? []).map((s, i) => (
            <div key={s.id} className={cn('flex flex-wrap items-center gap-3 px-4 py-3', i > 0 && 'border-t border-border', s.isBlocked && 'opacity-60')}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/12 text-sm font-bold text-primary">
                {(s.name?.[0] ?? s.phone[0]).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-bold">{s.name || 'Unnamed'}</p>
                  {s.isBlocked && <Badge variant="danger">Deactivated</Badge>}
                </div>
                <p className="text-xs text-muted-foreground">+91 {s.phone}</p>
              </div>
              <select
                value={s.role}
                onChange={(e) => changeRole(s, e.target.value as Role)}
                className="h-9 rounded-lg border border-input bg-surface px-2.5 text-[13px] font-semibold outline-none focus-visible:border-primary"
              >
                {ASSIGNABLE.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
              </select>
              <Button variant={s.isBlocked ? 'secondary' : 'outline'} size="sm" onClick={() => toggleActive(s)}>
                {s.isBlocked ? 'Reactivate' : 'Deactivate'}
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* activity log */}
      <div className="mt-8">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-muted-foreground">
          <History className="h-4 w-4" /> Activity log
        </h2>
        <div className="rounded-xl border border-border bg-surface shadow-soft">
          {activity && activity.length ? (
            activity.map((a, i) => (
              <div key={a.id} className={cn('flex items-center gap-3 px-4 py-2.5 text-sm', i > 0 && 'border-t border-border')}>
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                <span className="min-w-0 flex-1">
                  <span className="font-semibold capitalize">{prettyAction(a.action)}</span>
                  {a.actorName && <span className="text-muted-foreground"> · by {a.actorName}</span>}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {new Date(a.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))
          ) : (
            <p className="px-4 py-6 text-center text-sm text-muted-foreground">No activity yet.</p>
          )}
        </div>
      </div>

      {adding && <AddStaff onClose={() => setAdding(false)} />}
    </div>
  );
}

function AddStaff({ onClose }: { onClose: () => void }) {
  const save = useSaveStaff();
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<StaffRole>('CASHIER');

  const submit = async () => {
    if (!PHONE_REGEX.test(phone)) return toast.error('Enter a valid 10-digit number');
    try {
      await save.mutateAsync({ phone, name: name.trim() || undefined, role });
      toast.success('Staff member added');
      onClose();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Could not add');
    }
  };

  return (
    <Modal open onClose={onClose} title="Add staff member">
      <div className="space-y-4">
        <Field label="Mobile number" hint="They sign in with this number + OTP">
          <Input inputMode="numeric" value={phone} maxLength={10} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="90000 00000" />
        </Field>
        <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ravi" /></Field>
        <Field label="Role">
          <select value={role} onChange={(e) => setRole(e.target.value as StaffRole)} className="h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm outline-none focus-visible:border-primary">
            {ASSIGNABLE.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </select>
        </Field>
        <div className="flex gap-3 pt-1">
          <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1" loading={save.isPending} onClick={submit}><Plus className="h-4 w-4" /> Add</Button>
        </div>
      </div>
    </Modal>
  );
}
