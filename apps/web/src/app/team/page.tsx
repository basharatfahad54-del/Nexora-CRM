'use client';
import { useEffect, useState } from 'react';
import { UsersRound, Shield } from 'lucide-react';
import { apiFetch } from '@/lib/api';
type U = { id:string; name:string; email:string; role:string; isActive:boolean };
export default function TeamPage(){
  const [users,setUsers]=useState<U[]>([]);
  useEffect(()=>{ (async()=>{ try{ const r=await apiFetch<any>('/users'); setUsers(r.data||[]);} catch{ setUsers([]);} })(); },[]);
  return (<div className="space-y-5"><div className="page-header"><div><p className="text-[12px] font-medium uppercase tracking-[0.16em] text-cyan-300/80">Admin</p><h1 className="page-title mt-1">Team Management</h1><p className="page-sub">Manage users and access.</p></div></div>
    <div className="card overflow-hidden"><div className="table-wrap"><table className="table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th></tr></thead><tbody>{users.map(u=>(<tr key={u.id}><td><div className="flex items-center gap-3"><div className="flex h-7 w-7 items-center justify-center rounded-full bg-cyan-400/10 text-[10px] font-semibold text-cyan-200 ring-1 ring-cyan-400/20">{u.name.split(' ').map(p=>p[0]).slice(0,2).join('')}</div><span className="font-medium text-white">{u.name}</span></div></td><td className="text-slate-400">{u.email}</td><td><span className="badge badge-blue"><Shield className="h-3 w-3" />{u.role.replace('_',' ')}</span></td><td><span className={u.isActive?'badge badge-green':'badge badge-gray'}>{u.isActive?'Active':'Inactive'}</span></td></tr>))}</tbody></table></div></div>
  </div>);
}
