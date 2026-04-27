'use client';

import { useState, useEffect } from 'react';
import Navigation from '@/components/Navigation';
import { Clock, LogIn, LogOut, Loader2 } from 'lucide-react';
import { format, formatDistanceToNow, differenceInMinutes } from 'date-fns';
import toast from 'react-hot-toast';
import { CheckIn } from '@/types';

export default function CheckinPage() {
  const [open, setOpen] = useState<CheckIn | null>(null);
  const [history, setHistory] = useState<CheckIn[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [elapsed, setElapsed] = useState('');
  const [notes, setNotes] = useState('');

  async function load() {
    try {
      const res = await fetch('/api/checkin');
      const data = await res.json();
      setOpen(data.open);
      setHistory(data.history);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!open) return;
    const tick = () => setElapsed(formatDistanceToNow(new Date(open.checked_in_at), { includeSeconds: true }));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [open]);

  async function toggle() {
    setActing(true);
    try {
      const res = await fetch('/api/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: open ? 'checkout' : 'checkin', notes: notes || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      if (open) {
        toast.success('Clocked out! Great work session.');
        setNotes('');
      } else {
        toast.success("Clocked in! Let's work.");
      }
      await load();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Error');
    } finally {
      setActing(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-dark-900">
      <Navigation />
      <main className="flex-1 md:ml-60 px-4 md:px-8 py-6 pb-24 md:pb-8">
        <div className="mb-8">
          <h1 className="text-2xl font-black text-white">Check In</h1>
          <p className="text-gray-500 text-sm mt-1">Treat it like a job. Clock in. Get to work. Clock out.</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-40">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
          </div>
        ) : (
          <div className="max-w-md mx-auto space-y-6">
            {/* Clock display */}
            <div className={`rounded-2xl border p-8 text-center transition-all ${
              open
                ? 'bg-green-950/40 border-green-500/20'
                : 'bg-dark-700 border-white/5'
            }`}>
              <Clock className={`w-12 h-12 mx-auto mb-4 ${open ? 'text-green-400' : 'text-gray-600'}`} />

              {open ? (
                <>
                  <p className="text-green-400 text-xs uppercase tracking-widest mb-1">Currently Working</p>
                  <p className="text-3xl font-black text-white mb-1">{elapsed}</p>
                  <p className="text-gray-500 text-sm">
                    Started {format(new Date(open.checked_in_at), 'h:mm a')}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-gray-500 text-xs uppercase tracking-widest mb-1">Not clocked in</p>
                  <p className="text-3xl font-black text-white">{format(new Date(), 'h:mm a')}</p>
                </>
              )}
            </div>

            {/* Notes for checkout */}
            {open && (
              <div>
                <label className="block text-sm text-gray-400 mb-2">Session notes (optional)</label>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="What did you work on?"
                  rows={2}
                  className="w-full bg-dark-700 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-indigo-500/50 transition-colors resize-none"
                />
              </div>
            )}

            {/* Toggle button */}
            <button
              onClick={toggle}
              disabled={acting}
              className={`w-full flex items-center justify-center gap-3 py-4 rounded-xl font-bold text-base transition-all border ${
                open
                  ? 'bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20'
                  : 'bg-green-500/10 border-green-500/30 text-green-400 hover:bg-green-500/20'
              } disabled:opacity-50`}
            >
              {acting ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : open ? (
                <LogOut className="w-5 h-5" />
              ) : (
                <LogIn className="w-5 h-5" />
              )}
              {open ? 'Clock Out' : 'Clock In'}
            </button>

            {/* History */}
            {history.length > 0 && (
              <div>
                <h2 className="text-white font-bold mb-3 text-sm">Recent Sessions</h2>
                <div className="flex flex-col gap-2">
                  {history.map(h => (
                    <div key={h.id} className="bg-dark-700 border border-white/5 rounded-xl px-4 py-3 flex items-center justify-between text-sm">
                      <div>
                        <p className="text-white font-medium">
                          {format(new Date(h.checked_in_at), 'EEE, MMM d')}
                        </p>
                        <p className="text-gray-500 text-xs">
                          {format(new Date(h.checked_in_at), 'h:mm a')} →{' '}
                          {h.checked_out_at ? format(new Date(h.checked_out_at), 'h:mm a') : '?'}
                        </p>
                        {h.notes && <p className="text-gray-600 text-xs mt-0.5 italic">{h.notes}</p>}
                      </div>
                      <span className="text-indigo-400 font-semibold">
                        {h.checked_out_at
                          ? `${differenceInMinutes(new Date(h.checked_out_at), new Date(h.checked_in_at))}m`
                          : '—'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
