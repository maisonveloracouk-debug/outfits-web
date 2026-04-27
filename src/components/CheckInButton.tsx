'use client';

import { useState, useEffect } from 'react';
import { Clock, LogIn, LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';

interface Props {
  initialOpen: { id: string; checked_in_at: string } | null;
  onUpdate?: () => void;
}

export default function CheckInButton({ initialOpen, onUpdate }: Props) {
  const [open, setOpen] = useState(initialOpen);
  const [loading, setLoading] = useState(false);
  const [elapsed, setElapsed] = useState('');

  useEffect(() => {
    if (!open) return;
    const tick = () => setElapsed(formatDistanceToNow(new Date(open.checked_in_at)));
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, [open]);

  async function toggle() {
    setLoading(true);
    try {
      const res = await fetch('/api/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: open ? 'checkout' : 'checkin' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      if (open) {
        setOpen(null);
        toast.success('Clocked out! Great session.');
      } else {
        setOpen(data);
        toast.success('Clocked in! Let\'s get to work.');
      }
      onUpdate?.();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={toggle}
      disabled={loading}
      className={cn(
        'flex items-center gap-3 px-5 py-3 rounded-xl font-semibold text-sm transition-all duration-200 border',
        open
          ? 'bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20'
          : 'bg-green-500/10 border-green-500/30 text-green-400 hover:bg-green-500/20',
        loading && 'opacity-60 cursor-not-allowed'
      )}
    >
      {open ? <LogOut className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
      <span>
        {open ? `Clock Out` : 'Clock In'}
      </span>
      {open && elapsed && (
        <span className="flex items-center gap-1 text-xs text-gray-400">
          <Clock className="w-3 h-3" />
          {elapsed}
        </span>
      )}
    </button>
  );
}
