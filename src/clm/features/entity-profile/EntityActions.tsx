// Entity Profile "⋯" actions (BRD UC001 Actions): Flag entity, Password reset, Block entity.

import { useState } from 'react';
import { Ban, Flag, KeyRound, MoreHorizontal, ShieldCheck } from 'lucide-react';
import type { Entity } from '@/domain/types';
import { useClm } from '@/store/caseStore';
import { Popover, MenuList } from '@/clm/components/ui/Popover';
import { Dialog } from '@/clm/components/ui/Dialog';
import { Button } from '@/clm/components/ui/Button';
import { Select } from '@/clm/components/ui/Select';
import { FormField, TextArea } from '@/clm/components/ui/misc';

/** Flag types as listed in the Sandbox Flag Entity dialog. */
export const FLAG_TYPES = ['User blocked from withdrawal', 'Company early profit distribution', 'Company suspicious business activities', 'Suspicious User', 'Forbidden User', 'Conflict Of Interest'];

function FlagDialog({ entity, onClose }: { entity: Entity; onClose: () => void }) {
  const flag = useClm((s) => s.flagEntity);
  const [type, setType] = useState('');
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const errs = { type: touched && !type, reason: touched && !reason.trim() };
  return (
    <Dialog
      open
      onClose={onClose}
      tour="flag-entity-dialog"
      title="Flag Entity"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          {/* The Sandbox labels the submit button "Close"; kept so the screens match (see ANALYSIS.md). */}
          <Button
            variant="primary"
            data-tour="flag-entity-submit"
            onClick={() => {
              setTouched(true);
              if (!type || !reason.trim()) return;
              flag(entity.id, type, reason.trim());
              onClose();
            }}
          >
            Close
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <FormField label="Flag Type" required error={errs.type ? 'Flag type is required' : undefined}>
          <div data-tour="flag-type">
            <Select value={type} onChange={setType} invalid={errs.type} placeholder="Select a reason" options={FLAG_TYPES.map((t) => ({ value: t, label: t }))} />
          </div>
        </FormField>
        <FormField label="Reason of Flag" error={errs.reason ? 'Reason is required' : undefined} htmlFor="flag-reason">
          <TextArea id="flag-reason" rows={4} value={reason} invalid={errs.reason} onChange={(e) => setReason(e.target.value)} placeholder="Enter reason" />
        </FormField>
      </div>
    </Dialog>
  );
}

function ConfirmDialog({ title, body, confirm, danger, onConfirm, onClose, tour }: { title: string; body: string; confirm: string; danger?: boolean; onConfirm: () => void; onClose: () => void; tour: string }) {
  return (
    <Dialog
      open
      onClose={onClose}
      tour={tour}
      title={title}
      description={body}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirm}
          </Button>
        </>
      }
    />
  );
}

export function EntityActionsMenu({ entity }: { entity: Entity }) {
  const { resetEntityPassword, setEntityBlocked } = useClm();
  const [open, setOpen] = useState<'flag' | 'password' | 'block' | null>(null);
  return (
    <>
      <Popover
        align="end"
        trigger={({ toggle, ref }) => (
          <button ref={ref} type="button" onClick={toggle} aria-label="Entity actions" data-tour="entity-actions" className="flex h-9 w-9 items-center justify-center rounded-md border border-line bg-white hover:bg-surface-sunken">
            <MoreHorizontal className="h-4 w-4" />
          </button>
        )}
      >
        {(close) => (
          <MenuList
            close={close}
            items={[
              { key: 'flag', icon: <Flag className="h-4 w-4" />, label: 'Flag entity', onSelect: () => setOpen('flag') },
              { key: 'password', icon: <KeyRound className="h-4 w-4" />, label: 'Password reset', onSelect: () => setOpen('password') },
              entity.blocked
                ? { key: 'unblock', icon: <ShieldCheck className="h-4 w-4" />, label: 'Unblock entity', onSelect: () => setOpen('block') }
                : { key: 'block', icon: <Ban className="h-4 w-4" />, label: 'Block entity', danger: true, onSelect: () => setOpen('block') },
            ]}
          />
        )}
      </Popover>
      {open === 'flag' && <FlagDialog entity={entity} onClose={() => setOpen(null)} />}
      {open === 'password' && (
        <ConfirmDialog
          tour="password-reset-dialog"
          title="Reset password?"
          body="The entity's users receive a link to set a new password. Their current password stops working."
          confirm="Reset password"
          onConfirm={() => resetEntityPassword(entity.id)}
          onClose={() => setOpen(null)}
        />
      )}
      {open === 'block' && (
        <ConfirmDialog
          tour="block-entity-dialog"
          title={entity.blocked ? 'Unblock entity?' : 'Block entity?'}
          body={entity.blocked ? 'The entity and its users can access the platform again.' : 'The entity loses access to the platform, and all of its users are blocked automatically.'}
          confirm={entity.blocked ? 'Unblock entity' : 'Block entity'}
          danger={!entity.blocked}
          onConfirm={() => setEntityBlocked(entity.id, !entity.blocked)}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}
