import { useMemo, useState } from 'react';
import { PhoneCall, Search, Send, Sparkles } from 'lucide-react';
import { formatDateTime, formatRelative } from '../Formatters';
import type { ChatThread } from '../../types';

interface AIChatInboxViewProps {
  chats: ChatThread[];
  adminFetch: (url: string, init?: RequestInit) => Promise<Response>;
  onRefresh: () => void;
  onJumpToCall: (phone: string) => void;
}

export function AIChatInboxView({
  chats,
  adminFetch,
  onRefresh,
  onJumpToCall,
}: AIChatInboxViewProps) {
  const [filter, setFilter] = useState<'all' | 'unread' | 'staff' | 'online'>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(chats[0]?.id || '');
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return chats.filter((c) => {
      if (filter === 'unread' && c.unreadCount === 0) return false;
      if (filter === 'staff' && !c.handledByStaff) return false;
      if (filter === 'online' && !c.online) return false;
      if (!q) return true;
      return c.customerName.toLowerCase().includes(q) || c.phone.includes(q);
    });
  }, [chats, filter, search]);

  const active = chats.find((c) => c.id === selectedId) || filtered[0] || null;

  const handleToggleAI = async (thread: ChatThread) => {
    const res = await adminFetch(`/api/admin/chats/${thread.id}/toggle-ai`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ aiEnabled: !thread.aiEnabled }),
    });
    if (res.ok) onRefresh();
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !replyText.trim()) return;
    setSending(true);
    try {
      const res = await adminFetch(`/api/admin/chats/${active.id}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: replyText.trim() }),
      });
      if (res.ok) {
        setReplyText('');
        onRefresh();
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[620px]">
      {/* Left Chats List matching IMG_6139 */}
      <div className="lg:col-span-4 border-r border-slate-200 flex flex-col">
        <div className="p-4 border-b border-slate-100 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900">Chats</h3>
            <span className="text-xs text-slate-500 tabular-nums">{chats.length} total</span>
          </div>
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs focus:outline-none focus:bg-white focus:border-[#E87A14]"
            />
          </div>
          <div className="flex items-center gap-1.5">
            {(
              [
                ['all', 'All'],
                ['unread', 'Unread'],
                ['staff', 'By staff'],
                ['online', 'Online'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === id
                    ? 'bg-[#FFF4E8] text-[#C96509] font-semibold'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 thin-scroll">
          {filtered.map((chat) => {
            const isSelected = active?.id === chat.id;
            const lastMsg = chat.messages[chat.messages.length - 1];
            return (
              <button
                key={chat.id}
                type="button"
                onClick={() => setSelectedId(chat.id)}
                className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition-colors cursor-pointer ${
                  isSelected ? 'bg-[#FFF8F1]' : 'hover:bg-slate-50'
                }`}
              >
                <span
                  className="h-10 w-10 rounded-full flex items-center justify-center text-xs font-bold text-slate-800 shrink-0"
                  style={{ backgroundColor: chat.avatarColor }}
                >
                  {chat.initials}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 truncate">{chat.customerName}</span>
                    <span className="text-[11px] text-slate-400 shrink-0">{formatRelative(chat.lastActiveAt)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <p
                      className="text-xs text-slate-500 truncate"
                      style={{ fontFamily: 'var(--font-bangla)' }}
                    >
                      {lastMsg
                        ? `${lastMsg.sender === 'ai' ? 'AI: ' : lastMsg.sender === 'staff' ? 'You: ' : ''}${lastMsg.text}`
                        : 'No messages yet'}
                    </p>
                    {chat.handledByStaff && (
                      <span className="text-[10px] font-semibold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded shrink-0">
                        Staff
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <p className="p-6 text-xs text-slate-500 text-center">No matching chats.</p>
          )}
        </div>
      </div>

      {/* Right Active Thread */}
      <div className="lg:col-span-8 flex flex-col bg-[#F8F9FA]">
        {active ? (
          <>
            <div className="bg-white border-b border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="h-10 w-10 rounded-full flex items-center justify-center text-xs font-bold text-slate-800 shrink-0"
                  style={{ backgroundColor: active.avatarColor }}
                >
                  {active.initials}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{active.customerName}</p>
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    {active.phone} · Active {formatRelative(active.lastActiveAt)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleAI(active)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    active.aiEnabled
                      ? 'bg-[#E87A14] border-[#E87A14] text-white'
                      : 'bg-white border-slate-300 text-slate-700'
                  }`}
                >
                  <span>AI reply: {active.aiEnabled ? 'On' : 'Off'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToCall(active.phone)}
                  title="Jump to AI Calling Agent"
                  className="h-9 w-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700 cursor-pointer"
                >
                  <PhoneCall className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3 thin-scroll">
              {active.messages.length === 0 ? (
                <div className="h-full flex items-center justify-center">
                  <div className="max-w-sm text-center bg-white border border-dashed border-slate-300 rounded-2xl p-6 text-xs text-slate-600 leading-relaxed">
                    {active.customerName} filled in the chat form (<span className="font-mono">{active.phone}</span>) but has not written yet. Say hello — they will see it live in the storefront chat widget.
                  </div>
                </div>
              ) : (
                active.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.sender === 'customer' ? 'justify-start' : 'justify-end'}`}
                  >
                    <div
                      className={`max-w-[76%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed border ${
                        m.sender === 'customer'
                          ? 'bg-white border-slate-200 text-slate-900'
                          : m.sender === 'ai'
                            ? 'bg-[#FFF4E8] border-[#F6D7B7] text-slate-900'
                            : 'bg-[#0E2424] border-[#0E2424] text-white'
                      }`}
                    >
                      <span className={`block text-[10px] font-semibold mb-1 ${m.sender === 'staff' ? 'text-white/70' : 'text-slate-400'}`}>
                        {m.sender === 'customer' ? active.customerName : m.sender === 'ai' ? 'AI Assistant' : 'You (Staff)'}
                        {' · '}
                        {formatDateTime(m.timestamp)}
                      </span>
                      <p style={{ fontFamily: 'var(--font-bangla)' }}>{m.text}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="bg-[#FFF8F1] border-t border-[#F6D7B7] px-5 py-2 text-[11px] text-[#B45309] flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>
                {active.aiEnabled
                  ? `The AI assistant is answering ${active.customerName}. Your manual reply pauses it for this chat.`
                  : 'AI auto-reply is paused for this conversation. Toggle "AI reply" above to re-enable.'}
              </span>
            </div>

            <form onSubmit={handleReply} className="bg-white border-t border-slate-200 p-3.5 flex items-center gap-2.5">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Type a reply to the customer..."
                className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#E87A14]"
              />
              <button
                type="submit"
                disabled={sending || !replyText.trim()}
                className="h-10 w-10 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white flex items-center justify-center shrink-0 disabled:opacity-50 cursor-pointer"
                aria-label="Send staff reply"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center p-8 text-sm text-slate-500">
            Select a conversation to view messages.
          </div>
        )}
      </div>
    </div>
  );
}
