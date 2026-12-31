'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  CalendarDays,
  FileText,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Settings2,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Logo } from '@/components/logo';
import { logoutAction } from '@/lib/actions/auth';
import { avatarGradient, initials } from '@/lib/format';
import { cn } from '@/lib/utils';

const navItems: { href: string; icon: LucideIcon; label: string; hint: string }[] = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Сегодня', hint: 'Расписание и фокус дня' },
  { href: '/schedule', icon: CalendarDays, label: 'Записи', hint: 'Календарь встреч' },
  { href: '/clients', icon: Users, label: 'Клиенты', hint: 'Карточки и история' },
  { href: '/documents', icon: FileText, label: 'Документы', hint: 'Договоры и счета' },
  { href: '/broadcasts', icon: Megaphone, label: 'Рассылки', hint: 'WhatsApp клиентам' },
  { href: '/analytics', icon: BarChart3, label: 'Аналитика', hint: 'Доход и удержание' },
];

const ROLE_LABELS: Record<string, string> = { admin: 'Владелец', manager: 'Помощник' };

export interface ShellUser {
  name: string;
  email: string;
  role: string;
}

function isActivePath(pathname: string, href: string) {
  return href === '/dashboard' ? pathname === href : pathname.startsWith(href);
}

function NavList({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1.5">
      {navItems.map((item) => {
        const active = isActivePath(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-300',
              active
                ? 'bg-white/[0.07] text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                : 'text-muted-foreground hover:bg-white/[0.04] hover:text-foreground'
            )}
          >
            <span
              className={cn(
                'absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-full bg-gradient-to-b from-violet-400 to-cyan-300 transition-all duration-300',
                active ? 'opacity-100' : 'opacity-0'
              )}
            />
            <span
              className={cn(
                'grid h-8 w-8 place-items-center rounded-lg transition-all duration-300',
                active
                  ? 'bg-gradient-to-br from-violet-500/30 to-cyan-400/20 text-violet-200'
                  : 'bg-white/[0.03] text-muted-foreground group-hover:text-foreground'
              )}
            >
              <item.icon className="h-4 w-4" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="font-medium">{item.label}</span>
              <span className="text-[11px] text-muted-foreground/70">{item.hint}</span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ user, children }: { user: ShellUser; children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="relative min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-white/[0.06] bg-[hsl(260_34%_6%_/_0.85)] px-4 py-6 backdrop-blur-xl lg:flex">
        <Link href="/dashboard" className="group flex items-center gap-3 px-2 pb-8">
          <span className="relative grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 text-white shadow-lg shadow-violet-500/30 transition-transform duration-500 group-hover:rotate-6">
            <Logo className="h-5 w-5" />
          </span>
          <span className="flex flex-col">
            <span className="font-headline text-lg font-semibold tracking-tight">persona</span>
            <span className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">частная практика</span>
          </span>
        </Link>

        <NavList pathname={pathname} />

        <div className="mt-auto space-y-3">
          <Link
            href="/schedule?new=1"
            className="group relative flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-violet-500/25 transition-all hover:shadow-violet-500/40"
          >
            <CalendarDays className="h-4 w-4" />
            Новая запись
            <span className="absolute inset-0 -translate-x-full bg-white/20 transition-transform duration-700 group-hover:translate-x-0" />
          </Link>

          <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3">
            <div className="flex items-center gap-3">
              <Avatar className="h-9 w-9">
                <AvatarFallback
                  className="text-xs font-semibold text-white"
                  style={{ backgroundImage: avatarGradient(user.email) }}
                >
                  {initials(user.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{user.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">{ROLE_LABELS[user.role] ?? user.role}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1">
              <Link
                href="/profile"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] text-muted-foreground transition-colors hover:bg-white/[0.05] hover:text-foreground"
              >
                <Settings2 className="h-3.5 w-3.5" /> Реквизиты
              </Link>
              <form action={logoutAction} className="flex-1">
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] text-muted-foreground transition-colors hover:bg-white/[0.05] hover:text-rose-300"
                >
                  <LogOut className="h-3.5 w-3.5" /> Выйти
                </button>
              </form>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-white/[0.06] bg-[hsl(258_42%_5%_/_0.7)] px-4 backdrop-blur-xl lg:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button size="icon" variant="outline" className="rounded-xl border-white/10 bg-white/[0.04]">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Меню</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 border-white/10 bg-[hsl(260_34%_6%)] p-5">
              <SheetTitle className="sr-only">Навигация</SheetTitle>
              <Link href="/dashboard" className="mb-8 flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 text-white">
                  <Logo className="h-4 w-4" />
                </span>
                <span className="font-headline text-base font-semibold">persona</span>
              </Link>
              <SheetCloseNav pathname={pathname} />
            </SheetContent>
          </Sheet>
          <span className="font-headline text-base font-semibold">persona</span>
          <Avatar className="ml-auto h-9 w-9">
            <AvatarFallback
              className="text-xs font-semibold text-white"
              style={{ backgroundImage: avatarGradient(user.email) }}
            >
              {initials(user.name)}
            </AvatarFallback>
          </Avatar>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</main>
      </div>
    </div>
  );
}

function SheetCloseNav({ pathname }: { pathname: string }) {
  return (
    <div className="space-y-6">
      <NavList pathname={pathname} />
      <div className="space-y-2 border-t border-white/5 pt-4">
        <Link href="/schedule?new=1" className="flex items-center gap-3 rounded-xl bg-white/[0.05] px-3 py-2.5 text-sm">
          <CalendarDays className="h-4 w-4" /> Новая запись
        </Link>
        <Link href="/profile" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground">
          <Settings2 className="h-4 w-4" /> Реквизиты и профиль
        </Link>
        <form action={logoutAction}>
          <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground">
            <LogOut className="h-4 w-4" /> Выйти
          </button>
        </form>
      </div>
    </div>
  );
}
