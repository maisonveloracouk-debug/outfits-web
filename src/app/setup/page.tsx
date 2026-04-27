'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Zap, Loader2, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { DEFAULT_CATEGORIES } from '@/lib/categories';

export default function SetupPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [goal, setGoal] = useState('');
  const [dailyCap, setDailyCap] = useState(15);
  const [loading, setLoading] = useState(false);

  async function completeSetup() {
    setLoading(true);
    try {
      // Create default categories
      const catRes = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!catRes.ok && catRes.status !== 409) {
        throw new Error('Failed to create categories');
      }

      // Update profile
      await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal, cooldown_daily_cap: dailyCap, onboarding_complete: true }),
      });

      toast.success('Your character is ready!');
      router.push('/dashboard');
      router.refresh();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Setup failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-dark-900 px-4">
      <div className="w-full max-w-lg">
        <div className="flex flex-col items-center mb-10">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mb-4 shadow-lg shadow-indigo-500/30">
            <Zap className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">Set up your character</h1>
          <p className="text-gray-500 text-sm mt-1">Takes 2 minutes. Cannot be skipped.</p>
        </div>

        <div className="bg-dark-700 border border-white/5 rounded-2xl p-6 space-y-6">
          {/* Step 1 */}
          {step === 1 && (
            <>
              <div>
                <h2 className="text-white font-bold text-lg mb-1">What&apos;s your main goal?</h2>
                <p className="text-gray-500 text-sm">This helps the AI decide how to score your tasks.</p>
              </div>
              <textarea
                value={goal}
                onChange={e => setGoal(e.target.value)}
                placeholder="e.g. Become a financial analyst at a top firm within 2 years. I want to build my network, pass my exams, and get fit."
                rows={4}
                className="w-full bg-dark-800 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-indigo-500/50 transition-colors resize-none"
              />
              <button
                onClick={() => setStep(2)}
                disabled={!goal.trim()}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-500 disabled:opacity-40 transition-colors"
              >
                Continue <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}

          {/* Step 2 */}
          {step === 2 && (
            <>
              <div>
                <h2 className="text-white font-bold text-lg mb-1">Daily point cap per category</h2>
                <p className="text-gray-500 text-sm">Limits how many points you can earn per category per day. Prevents burnout and forces you to spread your effort.</p>
              </div>
              <div className="flex flex-col gap-3">
                {[5, 10, 15, 20, 30].map(cap => (
                  <button
                    key={cap}
                    onClick={() => setDailyCap(cap)}
                    className={`flex items-center justify-between p-4 rounded-xl border text-sm transition-all ${
                      dailyCap === cap
                        ? 'border-indigo-500/50 bg-indigo-600/10 text-white'
                        : 'border-white/5 bg-dark-800 text-gray-400 hover:border-white/10'
                    }`}
                  >
                    <span className="font-semibold">{cap} pts / day</span>
                    <span className="text-gray-600 text-xs">
                      {cap <= 5 ? 'Very disciplined' : cap <= 10 ? 'Focused' : cap <= 15 ? 'Balanced (recommended)' : cap <= 20 ? 'Ambitious' : 'No limits'}
                    </span>
                  </button>
                ))}
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setStep(1)}
                  className="flex-1 py-3 rounded-xl border border-white/10 text-gray-400 hover:text-white transition-colors text-sm"
                >
                  Back
                </button>
                <button
                  onClick={() => setStep(3)}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-500 transition-colors text-sm"
                >
                  Continue <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </>
          )}

          {/* Step 3 — Preview categories */}
          {step === 3 && (
            <>
              <div>
                <h2 className="text-white font-bold text-lg mb-1">Your 10 life categories</h2>
                <p className="text-gray-500 text-sm">These are set up automatically. You can add subtopics later.</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {DEFAULT_CATEGORIES.map(c => (
                  <div key={c.name} className="flex items-center gap-2 p-3 bg-dark-800 rounded-lg border border-white/5">
                    <span>{c.icon}</span>
                    <span className="text-sm text-gray-300">{c.name}</span>
                    <span className="ml-auto text-xs text-gray-600">0%</span>
                  </div>
                ))}
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setStep(2)}
                  className="flex-1 py-3 rounded-xl border border-white/10 text-gray-400 hover:text-white transition-colors text-sm"
                >
                  Back
                </button>
                <button
                  onClick={completeSetup}
                  disabled={loading}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-green-600 text-white font-semibold hover:bg-green-500 disabled:opacity-50 transition-colors text-sm"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                  {loading ? 'Setting up...' : "Let's go!"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
