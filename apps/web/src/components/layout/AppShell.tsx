'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  LayoutDashboard, Target, Users, Building2, Handshake, CheckSquare, BarChart3, Sparkles, Mail, Plug, UsersRound, ShieldCheck,
  Settings, Search, Bell, HelpCircle, ChevronLeft, ChevronRight, Menu, X, Plus, LogIn, LogOut,
  UploadCloud, Megaphone,
} from 'lucide-react';
import { NAV_ITEMS } from '@/lib/config';
import { ApiError, apiFetch, AUTH_REQUIRED_EVENT } from '@/lib/api';

type User = { id: string; name: string; email: string; role: string };
type AuthMode = 'signin' | 'signup';
const ICONS: Record<string, any> = {
  overview: LayoutDashboard, leads: Target, contacts: Users, companies: Building2, deals: Handshake,
  tasks: CheckSquare, reports: BarChart3,
  ai: Sparkles, email: Mail, integrations: Plug, team: UsersRound, audit: ShieldCheck, settings: Settings,
  notifications: Bell, help: HelpCircle, import: UploadCloud, campaign: Megaphone,
};
function NavIcon({ name, className }: { name: string; className?: string }) { const I = ICONS[name] || LayoutDashboard; return <I className={className || 'h-4 w-4'} aria-hidden />; }

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => { const saved = typeof window !== 'undefined' ? localStorage.getItem('nexora.sidebar') : null; if (saved === 'collapsed') setCollapsed(true); }, []);
  useEffect(() => { if (typeof window !== 'undefined') localStorage.setItem('nexora.sidebar', collapsed ? 'collapsed' : 'expanded'); }, [collapsed]);
  useEffect(() => { setMobileOpen(false); }, [pathname]);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
    const a = sp.get('auth');
    if (a === 'signin' || a === 'signup') setAuthMode(a);
  }, [pathname]);
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const me = await apiFetch<any>('/auth/me');
        const u = me?.data?.user || me?.data;
        if (mounted && u?.id) setUser(u as User);
      } catch (err) {
        if (mounted && err instanceof ApiError && err.status === 401) {
          setUser(null);
        }
      } finally { if (mounted) setAuthChecked(true); }
    })();
    return () => { mounted = false; };
  }, []);
  useEffect(() => {
    const onAuthRequired = () => {
      setUser(null);
      setAuthChecked(true);
    };
    window.addEventListener(AUTH_REQUIRED_EVENT, onAuthRequired);
    return () => window.removeEventListener(AUTH_REQUIRED_EVENT, onAuthRequired);
  }, []);

  const sections = useMemo(() => {
    const out: { name: string; items: typeof NAV_ITEMS }[] = [];
    for (const item of NAV_ITEMS) {
      const sec = item.section || 'Other';
      let bucket = out.find(s => s.name === sec);
      if (!bucket) { bucket = { name: sec, items: [] }; out.push(bucket); }
      bucket.items.push(item);
    }
    return out;
  }, []);

  async function logout() { try { await apiFetch('/auth/logout', { method: 'POST' }); } catch {} setUser(null); router.push('/dashboard'); router.refresh(); }
  function onSearch(e: React.FormEvent) { e.preventDefault(); if (query.trim()) router.push('/search?q=' + encodeURIComponent(query.trim())); }

  const SidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center justify-between border-b border-white/10 px-3">
        <Link href="/dashboard" className="flex items-center gap-2 overflow-hidden">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan/15 text-cyan ring-1 ring-cyan/30 shadow-glow"><span className="text-[13px] font-bold">N</span></div>
          {!collapsed && (<div className="min-w-0"><div className="truncate text-[14px] font-semibold tracking-tight text-white">Nexora</div><div className="-mt-0.5 truncate text-[10px] tracking-[0.16em] text-slate-500 uppercase">CRM</div></div>)}
        </Link>
        <button className="btn-ghost hidden h-8 w-8 rounded-md p-0 md:inline-flex" onClick={() => setCollapsed(v => !v)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto px-2 py-2" aria-label="Main navigation">
        {sections.map((sec) => (
          <div key={sec.name} className="mb-1">
            {!collapsed && <div className="nav-section">{sec.name}</div>}
            {sec.items.map((item) => {
              const active = pathname === item.href || (item.href !== '/dashboard' && pathname?.startsWith(item.href + '/')) || (item.href === '/dashboard' && pathname === '/');
              return (
                <Link key={item.href} href={item.href} title={collapsed ? item.label : undefined} className={`nav-item ${active ? 'nav-item-active' : ''} ${collapsed ? 'justify-center px-0' : ''}`}>
                  <NavIcon name={item.icon} className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        {!collapsed ? (
          <div className="rounded-lg bg-white/[0.03] px-3 py-2 ring-1 ring-white/5">
            <div className="text-[11px] text-slate-400">Nexora CRM</div>
            <div className="mt-1 text-[10px] text-slate-500">Version 0.1</div>
          </div>
        ) : (<div className="flex justify-center"><span className="text-[10px] font-semibold text-slate-400" title="Nexora CRM">N</span></div>)}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-bg text-ink">
      {mobileOpen && (<div className="fixed inset-0 z-50 md:hidden"><div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} /><div className="absolute inset-y-0 left-0 w-72 border-r border-white/10 bg-[#101722]/95 backdrop-blur-xl">{SidebarContent}</div></div>)}
      <div className="flex min-h-screen">
        <aside className={`hidden shrink-0 border-r border-white/10 bg-[#101722]/80 backdrop-blur-xl md:block ${collapsed ? 'w-[68px]' : 'w-60'} transition-[width] duration-200`}><div className="sticky top-0 h-screen">{SidebarContent}</div></aside>
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-white/10 bg-[#07090D]/85 px-3 backdrop-blur-xl md:px-5">
            <button className="btn-ghost h-9 w-9 p-0 md:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu className="h-4 w-4" /></button>
            <form onSubmit={onSearch} className="relative hidden max-w-md flex-1 md:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input className="input h-9 pl-9 pr-16" placeholder="Search leads, contacts, deals..." value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Global search" />
              <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-slate-500">/</kbd>
            </form>
            <div className="ml-auto flex items-center gap-2">
              <button className="btn-secondary hidden sm:inline-flex" onClick={() => router.push('/leads?new=1')}><Plus className="h-4 w-4 text-cyan" />Quick create</button>
              <button className="btn-ghost h-9 w-9 p-0" onClick={() => router.push('/notifications')} aria-label="Notifications"><Bell className="h-4 w-4" /></button>
              <button className="btn-ghost hidden h-9 w-9 p-0 sm:inline-flex" onClick={() => router.push('/settings')} aria-label="Help and settings"><HelpCircle className="h-4 w-4" /></button>
              {authChecked && !user ? (
                <button className="btn-primary" onClick={() => setAuthMode('signin')} title="Sign in to load live CRM data"><LogIn className="h-4 w-4" />Sign in</button>
              ) : user ? (
                <div className="ml-1 flex items-center gap-2">
                  <button onClick={() => router.push('/profile')} className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1.5 hover:bg-white/[0.06]">
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-cyan/40 to-violet/40 text-[10px] font-semibold text-white ring-1 ring-white/10">{user.name.split(' ').map(p=>p[0]).slice(0,2).join('')}</div>
                    <span className="hidden max-w-[120px] truncate text-[12px] text-slate-200 lg:block">{user.name}</span>
                  </button>
                  <button className="btn-ghost h-9 w-9 p-0" onClick={logout} aria-label="Sign out" title="Sign out"><LogOut className="h-4 w-4" /></button>
                </div>
              ) : (
                <span className="text-[12px] text-slate-500" aria-live="polite">Checking session...</span>
              )}
            </div>
          </header>
          <main className="min-w-0 p-4 md:p-6">{children}</main>
        </div>
      </div>
      {authMode && <AuthModal mode={authMode} onModeChange={setAuthMode} onClose={() => setAuthMode(null)} onSuccess={(u) => { setUser(u); setAuthMode(null); window.location.reload(); }} />}
    </div>
  );
}

function AuthModal({ mode, onModeChange, onClose, onSuccess }: {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onClose: () => void;
  onSuccess: (u: User) => void;
}) {
  const isSignup = mode === 'signup';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showDemoHint, setShowDemoHint] = useState(false);

  useEffect(() => {
    setShowDemoHint(['localhost', '127.0.0.1'].includes(window.location.hostname));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const payload = isSignup ? { name, email, password } : { email, password };
      const res = await apiFetch<any>(isSignup ? '/auth/register' : '/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const u = res?.data?.user || res?.data;
      onSuccess(u as User);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError('Invalid email or password.');
      } else {
        setError(err instanceof Error ? err.message : 'Authentication failed');
      }
    } finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-[#101722]/95 p-6 shadow-2xl shadow-black/50">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2"><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan/15 text-cyan ring-1 ring-cyan/30"><span className="text-[13px] font-bold">N</span></div><span className="text-[14px] font-semibold text-white">Nexora CRM</span></div>
            <h2 className="mt-4 text-[20px] font-semibold text-white">{isSignup ? 'Create your account' : 'Sign in to your workspace'}</h2>
            <p className="mt-1 text-[13px] text-slate-400">{isSignup ? 'Create an account to start managing your CRM.' : 'Access your live pipeline, customers, and tasks.'}</p>
          </div>
          <button className="btn-ghost h-8 w-8 p-0" onClick={onClose} aria-label="Close"><X className="h-4 w-4" /></button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          {isSignup && <div><label className="label" htmlFor="auth-name">Name</label><input id="auth-name" className="input" type="text" value={name} onChange={e => setName(e.target.value)} required minLength={2} maxLength={100} autoFocus /></div>}
          <div><label className="label" htmlFor="auth-email">Email</label><input id="auth-email" className="input" type="email" value={email} onChange={e => setEmail(e.target.value)} required autoFocus={!isSignup} /></div>
          <div><label className="label" htmlFor="auth-password">Password</label><input id="auth-password" className="input" type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={isSignup ? 12 : 8} maxLength={72} /></div>
          {error && <p className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200" role="alert">{error}</p>}
          <button className="btn-primary w-full" disabled={loading} type="submit">{loading ? 'Please wait...' : isSignup ? 'Create account' : 'Sign in'}</button>
        </form>
        {showDemoHint && !isSignup ? <p className="mt-3 text-center text-[11px] text-slate-500">Local demo: admin@nexora.local / Admin@12345</p> : null}
        {isSignup ? (
          <p className="mt-3 text-center text-[12px] text-slate-400">New accounts start with Sales Representative access.</p>
        ) : null}
        <p className="mt-3 text-center text-[12px] text-slate-400">
          {isSignup ? 'Already have an account?' : 'New to Nexora CRM?'}{' '}
          <button
            type="button"
            className="font-medium text-cyan-200 hover:text-cyan-100"
            onClick={() => {
              setError('');
              onModeChange(isSignup ? 'signin' : 'signup');
            }}
          >
            {isSignup ? 'Sign in' : 'Sign up'}
          </button>
        </p>
      </div>
    </div>
  );
}
