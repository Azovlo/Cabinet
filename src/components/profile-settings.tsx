'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { changePasswordAction, updateCompanyAction, updateProfileAction } from '@/lib/actions/profile';
import type { Company } from '@/lib/types';

interface Props {
  user: { name: string; email: string; role: 'admin' | 'manager' };
  company: Company;
}

function initials(name: string) {
  return name
    .split(' ')
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function ProfileSettings({ user, company }: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [form, setForm] = useState<Company>(company);

  const isAdmin = user.role === 'admin';
  const setField = (field: keyof Company) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const saveProfile = () => {
    startTransition(async () => {
      const result = await updateProfileAction(name, email);
      toast({
        title: result.ok ? 'Профиль сохранён' : 'Ошибка',
        description: result.ok ? 'Данные обновлены.' : result.error,
        variant: result.ok ? undefined : 'destructive',
      });
      if (result.ok) router.refresh();
    });
  };

  const savePassword = () => {
    startTransition(async () => {
      const result = await changePasswordAction(currentPassword, newPassword);
      toast({
        title: result.ok ? 'Пароль изменён' : 'Ошибка',
        description: result.ok ? 'Используйте новый пароль при следующем входе.' : result.error,
        variant: result.ok ? undefined : 'destructive',
      });
      if (result.ok) {
        setCurrentPassword('');
        setNewPassword('');
      }
    });
  };

  const saveCompany = () => {
    startTransition(async () => {
      const result = await updateCompanyAction(form);
      toast({
        title: result.ok ? 'Реквизиты обновлены' : 'Ошибка',
        description: result.ok ? 'Новые документы будут созданы с этими реквизитами.' : result.error,
        variant: result.ok ? undefined : 'destructive',
      });
      if (result.ok) router.refresh();
    });
  };

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Профиль</CardTitle>
          <CardDescription>Имя и email сотрудника.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20">
              <AvatarImage src="https://placehold.co/100x100.png" />
              <AvatarFallback>{initials(name)}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium">{name}</span>
              <Badge variant="secondary" className="w-fit">
                {isAdmin ? 'Администратор' : 'Менеджер'}
              </Badge>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="name">Имя и фамилия</Label>
              <Input id="name" value={name} onChange={(event) => setName(event.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
            </div>
          </div>
          <div>
            <Button onClick={saveProfile} disabled={pending}>
              Сохранить профиль
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Пароль</CardTitle>
          <CardDescription>Пароль хранится в виде scrypt-хэша, минимум 8 символов.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="current-password">Текущий пароль</Label>
            <Input
              id="current-password"
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="new-password">Новый пароль</Label>
            <Input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <Button onClick={savePassword} disabled={pending || !currentPassword || !newPassword}>
              Обновить пароль
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Мои реквизиты</CardTitle>
          <CardDescription>
            Подставляются в счета, договоры и акты. {isAdmin ? 'Банковские поля можно оставить пустыми — тогда в документе будет «реквизиты по запросу».' : 'Изменять может только администратор.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="company-name">Короткое название</Label>
              <Input id="company-name" value={form.name} onChange={setField('name')} disabled={!isAdmin} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="legalName">Как подписываться в документах</Label>
              <Input id="legalName" value={form.legalName} onChange={setField('legalName')} disabled={!isAdmin} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="inn">ИНН</Label>
              <Input id="inn" value={form.inn} onChange={setField('inn')} disabled={!isAdmin} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="kpp">КПП (если есть)</Label>
              <Input id="kpp" value={form.kpp} onChange={setField('kpp')} disabled={!isAdmin} />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="address">Адрес</Label>
              <Input id="address" value={form.address} onChange={setField('address')} disabled={!isAdmin} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="bankName">Банк (необязательно)</Label>
              <Input id="bankName" value={form.bankName} onChange={setField('bankName')} disabled={!isAdmin} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="bik">БИК (необязательно)</Label>
              <Input id="bik" value={form.bik} onChange={setField('bik')} disabled={!isAdmin} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="account">Расчётный счёт (необязательно)</Label>
              <Input id="account" value={form.account} onChange={setField('account')} disabled={!isAdmin} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="corrAccount">Корр. счёт (необязательно)</Label>
              <Input id="corrAccount" value={form.corrAccount} onChange={setField('corrAccount')} disabled={!isAdmin} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="phone">Телефон</Label>
              <Input id="phone" value={form.phone} onChange={setField('phone')} disabled={!isAdmin} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="companyEmail">Email</Label>
              <Input id="companyEmail" value={form.email} onChange={setField('email')} disabled={!isAdmin} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="site">Сайт</Label>
              <Input id="site" value={form.site} onChange={setField('site')} disabled={!isAdmin} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="signer">Подписант</Label>
              <Input id="signer" value={form.signer} onChange={setField('signer')} disabled={!isAdmin} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="signerTitle">Должность подписанта</Label>
              <Input id="signerTitle" value={form.signerTitle} onChange={setField('signerTitle')} disabled={!isAdmin} />
            </div>
          </div>
          {isAdmin && (
            <div>
              <Button onClick={saveCompany} disabled={pending}>
                Сохранить реквизиты
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
