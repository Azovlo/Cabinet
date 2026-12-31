'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { updateDocumentStatusAction } from '@/lib/actions/documents';
import { DOC_STATUS_LABELS, DOC_STATUS_ORDER } from '@/lib/format';
import type { DocStatus } from '@/lib/types';

export function DocumentStatusSelect({ documentId, status }: { documentId: string; status: DocStatus }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  return (
    <Select
      value={status}
      disabled={pending}
      onValueChange={(value) => {
        startTransition(async () => {
          const result = await updateDocumentStatusAction(documentId, value as DocStatus);
          if (!result.ok) {
            toast({ title: 'Ошибка', description: result.error ?? 'Не удалось обновить статус', variant: 'destructive' });
            return;
          }
          toast({ title: 'Статус обновлён', description: `Документ: ${DOC_STATUS_LABELS[value as DocStatus]}` });
          router.refresh();
        });
      }}
    >
      <SelectTrigger className="h-8 w-[140px]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {DOC_STATUS_ORDER.map((option) => (
          <SelectItem key={option} value={option}>
            {DOC_STATUS_LABELS[option]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
