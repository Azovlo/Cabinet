'use client';

import { useState, useTransition } from 'react';
import { Save, Settings2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { updateWhatsAppSettingsAction } from '@/lib/actions/broadcasts';
import type { WhatsAppSettings } from '@/lib/types';

interface Props {
  settings: WhatsAppSettings;
  config: { mode: string; label: string; automatic: boolean; ready: boolean; reason: string };
}

const ENV_HINTS: Record<string, string[]> = {
  link: ['WHATSAPP_PROVIDER=green', 'WHATSAPP_GREEN_ID=...', 'WHATSAPP_GREEN_TOKEN=...'],
  green: ['WHATSAPP_PROVIDER=green', 'WHATSAPP_GREEN_ID=...', 'WHATSAPP_GREEN_TOKEN=...'],
  cloud: ['WHATSAPP_PROVIDER=cloud', 'WHATSAPP_CLOUD_TOKEN=...', 'WHATSAPP_PHONE_NUMBER_ID=...'],
  twilio: ['WHATSAPP_PROVIDER=twilio', 'WHATSAPP_TWILIO_SID=...', 'WHATSAPP_TWILIO_TOKEN=...', 'WHATSAPP_TWILIO_FROM=whatsapp:+1...'],
  mock: ['WHATSAPP_PROVIDER=mock'],
};

export function WhatsAppSettingsForm({ settings, config }: Props) {
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState({
    signature: settings.signature,
    quietFrom: String(settings.quietFrom),
    quietTo: String(settings.quietTo),
    throttleMs: String(settings.throttleMs),
  });

  const save = () => {
    startTransition(async () => {
      const result = await updateWhatsAppSettingsAction({
        signature: form.signature,
        quietFrom: Number(form.quietFrom) || 0,
        quietTo: Number(form.quietTo) || 0,
        throttleMs: Number(form.throttleMs) || 1500,
      });
      if (!result.ok) {
        toast({ title: 'Не сохранилось', description: result.error, variant: 'destructive' });
        return;
      }
      toast({ title: 'Настройки WhatsApp сохранены' });
    });
  };

  return (
    <section className="glass fade-up rounded-2xl p-6" style={{ animationDelay: '260ms' }}>
      <div className="flex items-center gap-2">
        <Settings2 className="h-4 w-4 text-muted-foreground" />
        <h2 className="font-headline text-lg font-semibold">Настройки WhatsApp</h2>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        Подпись добавляется к каждому сообщению, тихие часы показывают предупреждение, задержка задаёт паузу
        между отправками в автоматическом режиме.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="grid gap-2 sm:col-span-2">
          <Label htmlFor="signature">Подпись в сообщении</Label>
          <Input
            id="signature"
            value={form.signature}
            onChange={(event) => setForm((prev) => ({ ...prev, signature: event.target.value }))}
            placeholder="Анна Соколова · persona"
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="quietFrom">Тихие часы с</Label>
          <Input
            id="quietFrom"
            type="number"
            min={0}
            max={23}
            value={form.quietFrom}
            onChange={(event) => setForm((prev) => ({ ...prev, quietFrom: event.target.value }))}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="quietTo">Тихие часы до</Label>
          <Input
            id="quietTo"
            type="number"
            min={0}
            max={23}
            value={form.quietTo}
            onChange={(event) => setForm((prev) => ({ ...prev, quietTo: event.target.value }))}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="throttle">Пауза между отправками, мс</Label>
          <Input
            id="throttle"
            type="number"
            min={300}
            max={10000}
            step={100}
            value={form.throttleMs}
            onChange={(event) => setForm((prev) => ({ ...prev, throttleMs: event.target.value }))}
          />
        </div>
        <div className="flex items-end">
          <Button onClick={save} disabled={pending}>
            <Save className="mr-2 h-4 w-4" /> Сохранить
          </Button>
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-white/5 bg-black/20 p-4">
        <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Подключение провайдера</p>
        <p className="mt-2 text-sm">
          Сейчас: <span className="font-medium">{config.label}</span> · {config.automatic ? 'автоотправка' : 'ссылки WhatsApp Web'}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{config.reason}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {(ENV_HINTS[config.mode] ?? []).map((hint) => (
            <code key={hint} className="rounded-md bg-black/40 px-2 py-1 text-[11px] text-muted-foreground">
              {hint}
            </code>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Переменные задаются в <code className="text-foreground/80">.env.local</code> и требуют перезапуска.
          В режиме <code className="text-foreground/80">link</code> панель не отправляет сообщения сама — вы
          открываете WhatsApp в один клик, а панель ведёт учёт.
        </p>
      </div>
    </section>
  );
}
