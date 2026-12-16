'use client';
import { useState } from 'react';
import { Sparkles, Send, Bot, User } from 'lucide-react';
import { apiFetch } from '@/lib/api';

type Msg = { role:'user'|'assistant'; content:string };
const starters = ['Summarize my pipeline health', 'Draft a follow-up email for a qualified lead', 'What deals need attention this week?', 'Suggest next steps for stale leads'];

export default function AIPage(){
  const [messages,setMessages]=useState<Msg[]>([{role:'assistant', content:'Hi ? I?m Nexora AI. I can help summarize leads, draft emails, and suggest next actions. Sign in and configure an AI provider to enable live responses.'}]);
  const [input,setInput]=useState(''); const [loading,setLoading]=useState(false);

  async function send(e:React.FormEvent){ e.preventDefault(); const text=input.trim(); if(!text) return; setInput(''); const next=[...messages,{role:'user' as const, content:text}]; setMessages(next); setLoading(true);
    try {
      const r = await apiFetch<any>('/ai/email-draft', { method:'POST', body: JSON.stringify({ prompt:text, context:text }) });
      const reply = r?.data?.draft || r?.data?.content || r?.data?.message || 'AI response received.';
      setMessages([...next,{role:'assistant', content:String(reply)}]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI unavailable';
      setMessages([...next,{role:'assistant', content: msg.includes('(404)') || msg.includes('(401)') ? 'AI endpoint is not available for this request. Make sure you are signed in and an AI provider is configured on the server (OPENAI_API_KEY). This UI is ready for live AI responses.' : 'AI request failed: '+msg}]);
    } finally { setLoading(false); }
  }

  return (<div className="space-y-5">
    <div className="page-header"><div><p className="text-[12px] font-medium uppercase tracking-[0.16em] text-cyan-300/80">Insights</p><h1 className="page-title mt-1">AI Assistant</h1><p className="page-sub">Grounded CRM assistance for summaries, drafts, and next steps.</p></div><span className="badge badge-cyan"><Sparkles className="h-3 w-3" />Nexora AI</span></div>
    <div className="grid gap-4 xl:grid-cols-[1fr_280px]">
      <div className="card flex min-h-[520px] flex-col overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((m,i)=>(<div key={i} className={m.role==='user'?'flex justify-end':'flex justify-start'}>
            <div className={m.role==='user'?'max-w-[80%] rounded-2xl rounded-br-md bg-cyan-500/15 px-4 py-3 text-[13px] text-slate-100 ring-1 ring-cyan-400/20':'max-w-[80%] rounded-2xl rounded-bl-md bg-white/[0.05] px-4 py-3 text-[13px] text-slate-200 ring-1 ring-white/10'}>
              <div className="mb-1 flex items-center gap-2 text-[10px] uppercase tracking-wider text-slate-500">{m.role==='user'?<><User className="h-3 w-3"/>You</>:<><Bot className="h-3 w-3 text-cyan-300"/>Nexora AI</>}</div>
              <p className="whitespace-pre-wrap leading-6">{m.content}</p>
            </div>
          </div>))}
          {loading && <div className="text-[12px] text-slate-500">Nexora AI is thinking?</div>}
        </div>
        <form onSubmit={send} className="border-t border-white/10 p-4">
          <div className="flex gap-2"><input className="input flex-1" placeholder="Ask Nexora AI..." value={input} onChange={e=>setInput(e.target.value)} /><button className="btn-primary" type="submit" disabled={loading}><Send className="h-4 w-4" /></button></div>
          <p className="mt-2 text-[11px] text-slate-500">AI responses depend on server configuration and permissions. Never auto-sends messages.</p>
        </form>
      </div>
      <div className="space-y-4">
        <div className="card p-4"><h3 className="text-[13px] font-semibold text-white">Suggested prompts</h3><div className="mt-3 space-y-2">{starters.map(s=>(<button key={s} onClick={()=>setInput(s)} className="w-full rounded-lg border border-white/[0.08] bg-white/[0.02] px-3 py-2 text-left text-[12px] text-slate-300 hover:border-cyan-400/25 hover:bg-cyan-400/[0.05]">{s}</button>))}</div></div>
        <div className="card p-4"><h3 className="text-[13px] font-semibold text-white">Capabilities</h3><ul className="mt-3 space-y-2 text-[12px] text-slate-400"><li>? Lead & deal summaries</li><li>? Follow-up email drafts</li><li>? Pipeline risk signals</li><li>? Next-step recommendations</li></ul></div>
      </div>
    </div>
  </div>);
}
