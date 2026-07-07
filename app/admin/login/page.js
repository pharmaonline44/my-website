'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Loader2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function AdminLoginPage() {
  const [pw, setPw] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetch('/api/admin/me').then(r => r.json()).then(d => { if (d.authed) router.replace('/admin'); }).catch(() => {});
  }, [router]);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Login failed');
      toast.success('Welcome, admin');
      router.push('/admin');
    } catch (e) { toast.error(e.message); } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen hero-gradient flex items-center justify-center px-4">
      <div className="medical-pattern absolute inset-0 opacity-40 pointer-events-none" />
      <div className="relative w-full max-w-md">
        <div className="text-center mb-6">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white font-bold text-2xl shadow-lg">P</div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Admin Login</h1>
          <p className="text-sm text-slate-500 mt-1">PRAKASH MEDS internal dashboard</p>
        </div>
        <form onSubmit={submit} className="bg-white rounded-2xl border border-slate-200 card-shadow p-6">
          <label className="block text-sm">
            <div className="text-xs font-medium text-slate-600 mb-1">Password</div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input type="password" value={pw} onChange={e => setPw(e.target.value)} placeholder="Enter admin password" className="pl-9 h-11" autoFocus />
            </div>
          </label>
          <Button disabled={loading || !pw} className="w-full mt-4 h-11 bg-teal-600 hover:bg-teal-700">
            {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Signing in…</> : <><ShieldCheck className="w-4 h-4 mr-2" /> Sign in</>}
          </Button>
          <p className="text-[11px] text-slate-500 text-center mt-3">Secured session · 7-day auto logout</p>
        </form>
      </div>
    </div>
  );
}
