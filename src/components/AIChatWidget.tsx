import { useEffect, useRef, useState } from 'react';
import { ChevronDown, MessageCircle, Send, X } from 'lucide-react';
import type { ChatThread } from '../types';

export function AIChatWidget() {
  const [open, setOpen] = useState(false);
  const [thread, setThread] = useState<ChatThread | null>(null);
  const [step, setStep] = useState<'welcome' | 'intake' | 'chat'>('welcome');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [messageInput, setMessageInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || step !== 'chat' || !thread) return;
    const interval = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/chat/thread/${encodeURIComponent(thread.id)}`);
        if (res.ok) {
          const data = (await res.json()) as { thread: ChatThread };
          setThread(data.thread);
        }
      } catch {
        // Ignore transient polling hiccups
      }
    }, 5000);
    return () => window.clearInterval(interval);
  }, [open, step, thread?.id]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [thread?.messages.length, loading]);

  const handleStartSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/chat/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerName: name.trim(), phone: phone.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not start chat.');
        return;
      }
      setThread(data.thread);
      setStep('chat');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async (e: React.FormEvent, preset?: string) => {
    e.preventDefault();
    if (!thread) return;
    const text = (preset ?? messageInput).trim();
    if (!text) return;
    setMessageInput('');
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/chat/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ threadId: thread.id, text }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to send message.');
        return;
      }
      setThread(data.thread);
      if (data.aiReplyError) {
        setError(`AI auto-reply unavailable: ${data.aiReplyError}`);
      }
    } catch {
      setError('Network error while sending message.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {open && (
        <div
          className="w-[340px] max-w-[calc(100vw-2.5rem)] rounded-2xl shadow-2xl border border-slate-200 overflow-hidden bg-white animate-soft-in"
          role="dialog"
          aria-label="ShoppeeBD AI Chat Support"
        >
          {step === 'welcome' ? (
            <div className="bg-gradient-to-b from-[#E87A14] via-[#E87A14] to-[#D4670B] p-6 text-white min-h-[390px] flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div className="h-11 w-11 rounded-xl bg-white/15 flex items-center justify-center">
                  <svg width="24" height="24" viewBox="0 0 36 36" fill="none" aria-hidden="true">
                    <path d="M18 3L31 10.5V25.5L18 33L5 25.5V10.5L18 3Z" stroke="#FFFFFF" strokeWidth="2.5" />
                    <path d="M18 22V14M18 17C18 15 15.5 13.8 13.8 14.5C13.8 16.8 15.5 18 18 18M18 16.5C18 14.5 20.5 13.3 22.2 14C22.2 16.3 20.5 17.5 18 17.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close chat"
                  className="h-8 w-8 rounded-lg hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="my-8 space-y-2">
                <h3 className="text-[24px] font-bold leading-snug tracking-tight" style={{ fontFamily: 'var(--font-bangla)' }}>
                  আসসালামু আলাইকুম,
                  <br />
                  শপিবিডিতে স্বাগতম।
                </h3>
                <p className="text-sm text-white/90" style={{ fontFamily: 'var(--font-bangla)' }}>
                  সব ধরনের ব্যবসার বিশ্বস্ত ঠিকানা। আপনাকে কিভাবে সহযোগিতা করতে পারি?
                </p>
                <p className="text-xs text-white/80">
                  Instant bilingual auto-replies in Bangla &amp; English.
                </p>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setStep('intake')}
                  className="w-full bg-white text-slate-900 rounded-xl p-3.5 flex items-center gap-3 text-left shadow-sm hover:bg-amber-50 transition-colors cursor-pointer"
                >
                  <span className="h-9 w-9 rounded-full bg-[#E87A14]/15 text-[#E87A14] flex items-center justify-center shrink-0">
                    <MessageCircle className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold leading-tight" style={{ fontFamily: 'var(--font-bangla)' }}>
                      মেসেজ করুন।
                    </span>
                    <span className="block text-[11px] text-slate-500 mt-0.5">
                      Typically replies in under 10 seconds
                    </span>
                  </span>
                </button>
                <div className="flex items-center justify-between text-[11px] text-white/85 px-1">
                  <span>Powered by ShoppeeBD AI</span>
                  <span>Live Sync</span>
                </div>
              </div>
            </div>
          ) : step === 'intake' ? (
            <div className="flex flex-col">
              <div className="bg-[#E87A14] text-white px-4 py-3.5 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold">Start Conversation</h3>
                  <p className="text-[11px] text-white/85">Connected directly with our support desk</p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close chat"
                  className="h-8 w-8 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleStartSession} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Your Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ashikul Islam"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#E87A14]/30 focus:border-[#E87A14]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#E87A14]/30 focus:border-[#E87A14]"
                  />
                </div>
                {error && <p className="text-xs text-rose-600">{error}</p>}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {loading ? 'Connecting...' : 'Start Chat'}
                </button>
              </form>
            </div>
          ) : (
            <div className="flex flex-col h-[430px]">
              <div className="bg-[#E87A14] text-white px-4 py-3 flex items-center justify-between shrink-0">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold truncate">ShoppeeBD Support</h3>
                  <p className="text-[11px] text-white/85 truncate">
                    {thread?.aiEnabled ? 'AI Assistant active' : 'Human staff active'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close chat"
                  className="h-8 w-8 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8F9FA] thin-scroll">
                {thread?.messages.length === 0 && (
                  <div className="space-y-2.5">
                    <div className="bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-700 leading-relaxed">
                      Hello {thread.customerName}! Ask about any business category — Grocery, Electronics, Fashion, Beauty, delivery charges, or Cash on Delivery in English or Bangla.
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        'VoltPeak earbuds price?',
                        'Sundarban honey 1kg price?',
                        'ঢাকায় ডেলিভারি চার্জ কত?',
                      ].map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={(e) => handleSend(e, q)}
                          className="text-[11px] px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#E87A14] hover:text-[#C96509] transition-colors cursor-pointer"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {thread?.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.sender === 'customer' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[82%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        m.sender === 'customer'
                          ? 'bg-[#E87A14] text-white'
                          : 'bg-white border border-slate-200 text-slate-800'
                      }`}
                    >
                      {m.sender !== 'customer' && (
                        <span className="block text-[10px] font-semibold text-slate-400 mb-0.5">
                          {m.sender === 'ai' ? 'AI Assistant' : 'Store Staff'}
                        </span>
                      )}
                      {m.text}
                    </div>
                  </div>
                ))}

                {loading && (
                  <div className="flex justify-start">
                    <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-500">
                      Typing reply...
                    </div>
                  </div>
                )}
              </div>

              {error && (
                <div className="px-3 py-1.5 bg-rose-50 border-t border-rose-200 text-[11px] text-rose-700">
                  {error}
                </div>
              )}

              <form onSubmit={handleSend} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0">
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#E87A14]/30 focus:border-[#E87A14]"
                />
                <button
                  type="submit"
                  disabled={loading || !messageInput.trim()}
                  aria-label="Send message"
                  className="h-9 w-9 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white flex items-center justify-center shrink-0 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Minimize AI chat' : 'Open AI chat'}
        className="h-13 w-13 rounded-full bg-[#E87A14] hover:bg-[#C96509] text-white shadow-lg flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
      >
        {open ? <ChevronDown className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>
    </div>
  );
}
