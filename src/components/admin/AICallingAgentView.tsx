import { useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  LayoutGrid,
  PhoneCall,
  PhoneMissed,
  PhoneOff,
  Play,
  RefreshCw,
  Settings,
  Square,
  TrendingUp,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import { callStatusStyle, formatBDT, formatDateTime, orderStatusStyle } from '../Formatters';
import type { CallRecord, CallingSettings, Order } from '../../types';

interface AICallingAgentViewProps {
  calls: CallRecord[];
  orders: Order[];
  settings: CallingSettings;
  prefillOrderNo?: string;
  adminFetch: (url: string, init?: RequestInit) => Promise<Response>;
  onRefresh: () => void;
}

export function AICallingAgentView({
  calls,
  orders,
  settings,
  prefillOrderNo,
  adminFetch,
  onRefresh,
}: AICallingAgentViewProps) {
  const [tab, setTab] = useState<'dashboard' | 'calls' | 'settings' | 'logs'>('dashboard');
  const [range, setRange] = useState<'Today' | '7 Days' | '30 Days' | 'All'>('All');
  const [manualQuery, setManualQuery] = useState(prefillOrderNo || orders[0]?.orderNo || '');
  const [callLanguage, setCallLanguage] = useState<'Bangla' | 'English'>(settings.defaultLanguage);
  const [intentHint, setIntentHint] = useState<'auto' | 'confirm' | 'cancel' | 'reschedule'>('auto');
  const [placing, setPlacing] = useState(false);
  const [callError, setCallError] = useState<string | null>(null);
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(null);
  const [ttsLoadingId, setTtsLoadingId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [draftSettings, setDraftSettings] = useState<CallingSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);

  const filteredCalls = useMemo(() => {
    if (range === 'All') return calls;
    const days = range === 'Today' ? 1 : range === '7 Days' ? 7 : 30;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return calls.filter((c) => new Date(c.lastAttemptAt).getTime() >= cutoff);
  }, [calls, range]);

  const metrics = useMemo(() => {
    const total = filteredCalls.length;
    const confirmed = filteredCalls.filter((c) => c.callStatus === 'Confirmed').length;
    const cancelled = filteredCalls.filter((c) => c.callStatus === 'Cancelled').length;
    const waiting = filteredCalls.filter((c) => c.callStatus === 'Waiting').length;
    const calling = filteredCalls.filter((c) => c.callStatus === 'Calling').length;
    const notAnswered = filteredCalls.filter((c) => c.callStatus === 'Not Answered').length;
    const failed = filteredCalls.filter((c) => c.callStatus === 'Failed' || c.callStatus === 'No Result').length;
    const decided = confirmed + cancelled;
    const confirmRate = decided > 0 ? Math.round((confirmed / decided) * 100) : 0;
    return { total, confirmed, cancelled, waiting, calling, notAnswered, failed, confirmRate };
  }, [filteredCalls]);

  // 14-day bar chart buckets
  const chartDays = useMemo(() => {
    const days: { label: string; confirmed: number; cancelled: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400_000);
      const key = d.toISOString().slice(0, 10);
      const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
      const confirmed = calls.filter((c) => c.lastAttemptAt.slice(0, 10) === key && c.callStatus === 'Confirmed').length;
      const cancelled = calls.filter((c) => c.lastAttemptAt.slice(0, 10) === key && c.callStatus === 'Cancelled').length;
      days.push({ label, confirmed, cancelled });
    }
    return days;
  }, [calls]);

  const maxBar = Math.max(1, ...chartDays.map((d) => d.confirmed + d.cancelled));

  const placeCall = async (orderQuery: string) => {
    if (!orderQuery.trim()) return;
    setPlacing(true);
    setCallError(null);
    try {
      const res = await adminFetch('/api/admin/calls/place', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderQuery: orderQuery.trim(), language: callLanguage, intentHint }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCallError(data.error || 'Failed to place AI call.');
        return;
      }
      setSelectedCall(data.call);
      onRefresh();
    } catch {
      setCallError('Network error while placing call.');
    } finally {
      setPlacing(false);
    }
  };

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlayingId(null);
  };

  const playCallAudio = async (call: CallRecord) => {
    if (playingId === call.id) {
      stopAudio();
      return;
    }
    stopAudio();
    const spokenText =
      call.transcript.find((t) => t.speaker === 'agent')?.text || call.summary;
    setTtsLoadingId(call.id);
    setCallError(null);
    try {
      const res = await adminFetch('/api/admin/calls/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: spokenText, language: call.language, voice: settings.voiceName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCallError(data.error || 'Voice playback unavailable.');
        return;
      }
      const audio = new Audio(`data:${data.mimeType};base64,${data.audioBase64}`);
      audioRef.current = audio;
      setPlayingId(call.id);
      audio.onended = () => setPlayingId(null);
      await audio.play();
    } catch {
      setCallError('Could not play audio clip.');
      setPlayingId(null);
    } finally {
      setTtsLoadingId(null);
    }
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsMsg(null);
    try {
      const res = await adminFetch('/api/admin/calling-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draftSettings),
      });
      if (!res.ok) {
        setSettingsMsg('Could not save calling settings.');
        return;
      }
      setSettingsMsg('AI Calling Agent settings saved.');
      onRefresh();
    } catch {
      setSettingsMsg('Network error saving settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const statCards = [
    { label: 'Total Calls', value: metrics.total, icon: <PhoneCall className="h-4 w-4 text-[#E87A14]" />, bg: 'bg-[#FFF4E8]' },
    { label: 'Confirmed', value: metrics.confirmed, icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" />, bg: 'bg-emerald-50' },
    { label: 'Cancelled', value: metrics.cancelled, icon: <XCircle className="h-4 w-4 text-rose-600" />, bg: 'bg-rose-50' },
    { label: 'Confirm Rate', value: `${metrics.confirmRate}%`, icon: <TrendingUp className="h-4 w-4 text-violet-600" />, bg: 'bg-violet-50' },
    { label: 'Waiting / Retry', value: metrics.waiting, icon: <Clock className="h-4 w-4 text-amber-600" />, bg: 'bg-amber-50' },
    { label: 'Calling Now', value: metrics.calling, icon: <Activity className="h-4 w-4 text-sky-600" />, bg: 'bg-sky-50' },
    { label: 'Not Answered', value: metrics.notAnswered, icon: <PhoneMissed className="h-4 w-4 text-pink-600" />, bg: 'bg-pink-50' },
    { label: 'Failed / No Result', value: metrics.failed, icon: <PhoneOff className="h-4 w-4 text-slate-600" />, bg: 'bg-slate-100' },
  ];

  return (
    <div className="space-y-6">
      {/* Sub-navigation tabs matching IMG_6136 */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-0">
        <div className="flex items-center gap-6 overflow-x-auto">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: <LayoutGrid className="h-4 w-4" /> },
            { id: 'calls', label: 'Calls', icon: <PhoneCall className="h-4 w-4" /> },
            { id: 'settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
            { id: 'logs', label: 'Logs', icon: <FileText className="h-4 w-4" /> },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-2 pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === t.id
                  ? 'border-[#E87A14] text-[#E87A14]'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="mb-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {callError && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-700 flex items-center justify-between">
          <span>{callError}</span>
          <button type="button" onClick={() => setCallError(null)} className="cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {tab === 'dashboard' && (
        <>
          {/* Date Range Filter */}
          <div className="flex items-center gap-1.5">
            {(['Today', '7 Days', '30 Days', 'All'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  range === r
                    ? 'bg-[#E87A14] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {/* 8 KPI Cards Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {statCards.map((card) => (
              <div key={card.label} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3.5">
                <span className={`h-10 w-10 rounded-xl ${card.bg} flex items-center justify-center shrink-0`}>
                  {card.icon}
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 truncate">{card.label}</p>
                  <p className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">{card.value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Chart + Setup Checklist / Manual Call */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-900">Confirmed vs Cancelled (14 Days)</h3>
                <div className="flex items-center gap-4 text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" /> Confirmed
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-rose-600" /> Cancelled
                  </span>
                </div>
              </div>

              <div className="flex-1 grid grid-cols-14 gap-2 items-end min-h-[190px] pt-4">
                {chartDays.map((day) => {
                  const total = day.confirmed + day.cancelled;
                  const cPct = total > 0 ? Math.round((day.confirmed / maxBar) * 100) : 0;
                  const xPct = total > 0 ? Math.round((day.cancelled / maxBar) * 100) : 0;
                  return (
                    <div key={day.label} className="flex flex-col items-center gap-2 h-full justify-end">
                      <div className="w-full flex-1 bg-slate-100 rounded-md overflow-hidden flex flex-col justify-end min-h-[140px]">
                        {day.cancelled > 0 && (
                          <div
                            title={`${day.label}: ${day.cancelled} cancelled`}
                            style={{ height: `${Math.max(12, xPct)}%` }}
                            className="w-full bg-rose-600"
                          />
                        )}
                        {day.confirmed > 0 && (
                          <div
                            title={`${day.label}: ${day.confirmed} confirmed`}
                            style={{ height: `${Math.max(12, cPct)}%` }}
                            className="w-full bg-emerald-600"
                          />
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono tabular-nums whitespace-nowrap">
                        {day.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-5">
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3">Setup Checklist</h3>
                <ul className="space-y-2.5 text-xs text-slate-700">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Calling service ready ({settings.agentName})</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Live sync active · Auto-queue {settings.autoQueueActive ? 'enabled' : 'paused'}</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Clock className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>
                      Window {settings.callingWindowStart}–{settings.callingWindowEnd} ({settings.timezone}) —{' '}
                      <strong>Calling hours open</strong>
                    </span>
                  </li>
                </ul>
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-3">
                <h4 className="text-xs font-bold text-slate-900">Test / Manual AI Call</h4>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={callLanguage}
                    onChange={(e) => setCallLanguage(e.target.value as 'Bangla' | 'English')}
                    className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs bg-white focus:outline-none focus:border-[#E87A14]"
                  >
                    <option value="Bangla">Language: Bangla</option>
                    <option value="English">Language: English</option>
                  </select>
                  <select
                    value={intentHint}
                    onChange={(e) => setIntentHint(e.target.value as typeof intentHint)}
                    className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs bg-white focus:outline-none focus:border-[#E87A14]"
                  >
                    <option value="auto">Outcome: Auto (Fraud Score)</option>
                    <option value="confirm">Outcome: Confirm Order</option>
                    <option value="cancel">Outcome: Cancel Order</option>
                    <option value="reschedule">Outcome: Call Later</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={manualQuery}
                    onChange={(e) => setManualQuery(e.target.value)}
                    placeholder="Order ID or Order No"
                    list="order-no-suggestions"
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono focus:outline-none focus:border-[#E87A14]"
                  />
                  <datalist id="order-no-suggestions">
                    {orders.map((o) => (
                      <option key={o.id} value={o.orderNo}>
                        {o.customerName}
                      </option>
                    ))}
                  </datalist>
                  <button
                    type="button"
                    disabled={placing}
                    onClick={() => placeCall(manualQuery)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    {placing ? 'Calling...' : 'Place Call'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Calls Table */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Recent Calls</h3>
              <button
                type="button"
                onClick={() => setTab('calls')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#E87A14] hover:text-[#C96509] cursor-pointer"
              >
                All calls <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <CallsTable
              calls={filteredCalls.slice(0, 6)}
              placing={placing}
              ttsLoadingId={ttsLoadingId}
              playingId={playingId}
              onCallAgain={(no) => placeCall(no)}
              onPlayAudio={playCallAudio}
              onInspect={setSelectedCall}
            />
          </div>
        </>
      )}

      {tab === 'calls' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Complete AI Call Queue & History</h3>
              <p className="text-xs text-slate-500 tabular-nums">{calls.length} recorded calls</p>
            </div>
          </div>
          <CallsTable
            calls={calls}
            placing={placing}
            ttsLoadingId={ttsLoadingId}
            playingId={playingId}
            onCallAgain={(no) => placeCall(no)}
            onPlayAudio={playCallAudio}
            onInspect={setSelectedCall}
          />
        </div>
      )}

      {tab === 'settings' && (
        <form onSubmit={saveSettings} className="bg-white rounded-xl border border-slate-200 p-6 max-w-2xl space-y-5">
          <div>
            <h3 className="text-base font-bold text-slate-900">AI Calling Agent Settings</h3>
            <p className="text-xs text-slate-500 mt-0.5">Configure voice persona, retry rules, and calling window.</p>
          </div>
          <div className="flex items-center justify-between py-3 border-y border-slate-100">
            <div>
              <p className="text-sm font-semibold text-slate-900">Auto-Call New Orders</p>
              <p className="text-xs text-slate-500">Automatically queue COD orders for AI confirmation call.</p>
            </div>
            <input
              type="checkbox"
              checked={draftSettings.autoCallEnabled}
              onChange={(e) => setDraftSettings({ ...draftSettings, autoCallEnabled: e.target.checked })}
              className="h-4 w-4 accent-[#E87A14] cursor-pointer"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Agent Name</label>
              <input
                type="text"
                value={draftSettings.agentName}
                onChange={(e) => setDraftSettings({ ...draftSettings, agentName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-[#E87A14]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Default Language</label>
              <select
                value={draftSettings.defaultLanguage}
                onChange={(e) => setDraftSettings({ ...draftSettings, defaultLanguage: e.target.value as 'Bangla' | 'English' })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#E87A14]"
              >
                <option value="Bangla">Bangla (Bangladesh)</option>
                <option value="English">English</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Voice Persona</label>
              <select
                value={draftSettings.voiceName}
                onChange={(e) => setDraftSettings({ ...draftSettings, voiceName: e.target.value as CallingSettings['voiceName'] })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#E87A14]"
              >
                <option value="Kore">Kore (Warm & Clear)</option>
                <option value="Puck">Puck (Friendly)</option>
                <option value="Zephyr">Zephyr (Calm)</option>
                <option value="Charon">Charon (Deep)</option>
                <option value="Fenrir">Fenrir (Confident)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Max Retry Attempts</label>
              <input
                type="number"
                min={1}
                max={5}
                value={draftSettings.maxRetries}
                onChange={(e) => setDraftSettings({ ...draftSettings, maxRetries: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-[#E87A14]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Opening Script</label>
            <textarea
              rows={3}
              value={draftSettings.openingScript}
              onChange={(e) => setDraftSettings({ ...draftSettings, openingScript: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-[#E87A14]"
              style={{ fontFamily: 'var(--font-bangla)' }}
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={savingSettings}
              className="px-5 py-2.5 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white text-xs font-semibold cursor-pointer"
            >
              {savingSettings ? 'Saving...' : 'Save Settings'}
            </button>
            {settingsMsg && <span className="text-xs text-emerald-700 font-medium">{settingsMsg}</span>}
          </div>
        </form>
      )}

      {tab === 'logs' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Calling Event Log</h3>
          {calls.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 text-xs py-2.5 border-b border-slate-100 last:border-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <AlertCircle className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span className="font-mono font-semibold text-slate-800">{c.orderNo}</span>
                <span className="text-slate-600 truncate">
                  {c.callStatus} · {c.language} · {c.durationSec}s
                </span>
              </div>
              <span className="text-slate-400 tabular-nums font-mono">{formatDateTime(c.lastAttemptAt)}</span>
            </div>
          ))}
        </div>
      )}

      {/* Transcript Inspection Modal */}
      {selectedCall && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/45" onClick={() => setSelectedCall(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-4 animate-soft-in max-h-[85vh] overflow-y-auto thin-scroll">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs font-bold text-[#E87A14]">{selectedCall.orderNo}</p>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">{selectedCall.customerName}</h3>
                <p className="text-xs text-slate-500 font-mono tabular-nums">
                  {selectedCall.phone} · {formatBDT(selectedCall.orderTotal)} · {selectedCall.durationSec}s
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCall(null)}
                className="h-8 w-8 rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700 leading-relaxed" style={{ fontFamily: 'var(--font-bangla)' }}>
              <strong className="text-slate-900">Summary:</strong> {selectedCall.summary}
            </div>

            <div className="space-y-2.5">
              {selectedCall.transcript.length === 0 ? (
                <p className="text-xs text-slate-500">No transcript lines yet.</p>
              ) : (
                selectedCall.transcript.map((line, i) => (
                  <div
                    key={i}
                    className={`rounded-xl p-3 text-xs leading-relaxed border ${
                      line.speaker === 'agent'
                        ? 'bg-[#FFF8F1] border-[#F6D7B7] text-slate-900'
                        : 'bg-white border-slate-200 text-slate-800'
                    }`}
                  >
                    <span className="block text-[10px] font-semibold text-slate-500 mb-1">
                      {line.speaker === 'agent' ? 'AI Agent' : selectedCall.customerName}
                    </span>
                    <p style={{ fontFamily: 'var(--font-bangla)' }}>{line.text}</p>
                    {line.translation && (
                      <p className="text-[11px] text-slate-500 mt-1 italic">{line.translation}</p>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => playCallAudio(selectedCall)}
                disabled={ttsLoadingId === selectedCall.id}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0E2424] hover:bg-[#163636] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {playingId === selectedCall.id ? (
                  <>
                    <Square className="h-3.5 w-3.5" /> Stop Audio
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5" />
                    {ttsLoadingId === selectedCall.id ? 'Synthesizing...' : 'Play AI Voice'}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setSelectedCall(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CallsTable({
  calls,
  placing,
  ttsLoadingId,
  playingId,
  onCallAgain,
  onPlayAudio,
  onInspect,
}: {
  calls: CallRecord[];
  placing: boolean;
  ttsLoadingId: string | null;
  playingId: string | null;
  onCallAgain: (orderNo: string) => void;
  onPlayAudio: (call: CallRecord) => void;
  onInspect: (call: CallRecord) => void;
}) {
  return (
    <div className="overflow-x-auto thin-scroll">
      <table className="w-full text-left border-collapse min-w-[820px]">
        <thead>
          <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500 bg-slate-50/60">
            <th className="py-3 px-4">Order</th>
            <th className="py-3 px-4">Customer</th>
            <th className="py-3 px-4">Order Status</th>
            <th className="py-3 px-4">Call Status &amp; Actions</th>
            <th className="py-3 px-4">Last Attempt</th>
            <th className="py-3 px-4">Result</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-xs">
          {calls.map((c) => (
            <tr key={c.id} className="hover:bg-slate-50/70 align-top">
              <td className="py-3.5 px-4 whitespace-nowrap">
                <span className="block font-mono font-bold text-[#E87A14]">{c.orderNo}</span>
                <span className="block text-slate-500 tabular-nums mt-0.5">{formatBDT(c.orderTotal)}</span>
              </td>
              <td className="py-3.5 px-4 whitespace-nowrap">
                <span className="block font-semibold text-slate-900">{c.customerName}</span>
                <span className="block font-mono text-slate-500 tabular-nums mt-0.5">{c.phone}</span>
              </td>
              <td className="py-3.5 px-4 whitespace-nowrap">
                <span className={`inline-block px-2 py-0.5 rounded border font-semibold ${orderStatusStyle(c.orderStatus)}`}>
                  {c.orderStatus}
                </span>
              </td>
              <td className="py-3.5 px-4 whitespace-nowrap space-y-2">
                <div className="flex items-center gap-2">
                  <span className={`inline-block px-2 py-0.5 rounded border font-semibold ${callStatusStyle(c.callStatus)}`}>
                    {c.callStatus}
                  </span>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    Attempt {c.attempts}/{c.maxAttempts}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={placing}
                    onClick={() => onCallAgain(c.orderNo)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                  >
                    <PhoneCall className="h-3 w-3" /> Call Again
                  </button>
                  <button
                    type="button"
                    onClick={() => onPlayAudio(c)}
                    disabled={ttsLoadingId === c.id}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                  >
                    {playingId === c.id ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    {ttsLoadingId === c.id ? '...' : playingId === c.id ? 'Stop' : 'Listen'}
                  </button>
                </div>
              </td>
              <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 tabular-nums font-mono">
                {formatDateTime(c.lastAttemptAt)}
              </td>
              <td className="py-3.5 px-4 max-w-xs">
                <button
                  type="button"
                  onClick={() => onInspect(c)}
                  className="text-left text-slate-700 hover:text-slate-900 leading-relaxed line-clamp-2 cursor-pointer"
                  style={{ fontFamily: 'var(--font-bangla)' }}
                >
                  {c.summary}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
