'use client';

import { useState, useEffect } from 'react';
import { Category, Subtopic, AIValuationResponse } from '@/types';
import { cn } from '@/lib/utils';
import { Sparkles, ChevronRight, Loader2, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';

interface Props {
  categories: Category[];
  profile: { goal: string | null };
  preselectedCategoryId?: string;
}

const DURATIONS = [15, 30, 45, 60, 90, 120, 180];

export default function TaskLogForm({ categories, profile, preselectedCategoryId }: Props) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [categoryId, setCategoryId] = useState(preselectedCategoryId ?? '');
  const [subtopicId, setSubtopicId] = useState('');
  const [subtopics, setSubtopics] = useState<Subtopic[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState(60);
  const [valuation, setValuation] = useState<AIValuationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const selectedCategory = categories.find(c => c.id === categoryId);

  useEffect(() => {
    if (!categoryId) return;
    fetch(`/api/subtopics?category_id=${categoryId}`)
      .then(r => r.json())
      .then(setSubtopics);
  }, [categoryId]);

  async function evaluateTask() {
    if (!selectedCategory || !title || duration < 1) return;
    setLoading(true);
    setValuation(null);
    try {
      const selectedSubtopic = subtopics.find(s => s.id === subtopicId);
      const res = await fetch('/api/ai-value', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categoryName: selectedCategory.name,
          categoryScore: selectedCategory.score,
          subtopicName: selectedSubtopic?.name ?? 'General',
          lastAttendedAt: selectedSubtopic?.last_attended_at ?? null,
          durationMinutes: duration,
          taskTitle: title,
          taskDescription: description,
          userGoal: profile.goal ?? '',
        }),
      });
      const data: AIValuationResponse = await res.json();
      setValuation(data);
      setStep(3);
    } catch {
      toast.error('AI valuation failed — using default points');
      setValuation({ points: 1.0, reasoning: 'Default calculation applied.' });
      setStep(3);
    } finally {
      setLoading(false);
    }
  }

  async function submitTask() {
    if (!valuation || !categoryId) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category_id: categoryId,
          subtopic_id: subtopicId || null,
          title,
          description,
          duration_minutes: duration,
          points_earned: valuation.points,
          ai_reasoning: valuation.reasoning,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      if (data.capped) {
        toast.success(`Task logged! ${data.points_earned.toFixed(1)} pts (daily cap reached)`);
      } else {
        toast.success(`+${data.points_earned.toFixed(1)} pts earned!`);
      }
      router.push('/dashboard');
      router.refresh();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to log task');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto">
      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-8">
        {[1, 2, 3].map(s => (
          <div key={s} className="flex items-center gap-2">
            <div className={cn(
              'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border transition-all',
              step >= s ? 'bg-indigo-600 border-indigo-500 text-white' : 'border-white/10 text-gray-500'
            )}>
              {step > s ? <Check className="w-3.5 h-3.5" /> : s}
            </div>
            {s < 3 && <div className={cn('h-px w-8 transition-colors', step > s ? 'bg-indigo-600' : 'bg-white/10')} />}
          </div>
        ))}
        <span className="ml-2 text-sm text-gray-400">
          {step === 1 ? 'Category & Subtopic' : step === 2 ? 'Task Details' : 'AI Evaluation'}
        </span>
      </div>

      {/* Step 1: Category & Subtopic */}
      {step === 1 && (
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-2">Category</label>
            <div className="grid grid-cols-2 gap-2">
              {categories.map(c => (
                <button
                  key={c.id}
                  onClick={() => { setCategoryId(c.id); setSubtopicId(''); }}
                  className={cn(
                    'flex items-center gap-2 p-3 rounded-lg border text-sm font-medium transition-all',
                    categoryId === c.id
                      ? 'border-indigo-500/50 bg-indigo-600/10 text-white'
                      : 'border-white/5 bg-dark-700 text-gray-400 hover:border-white/10 hover:text-white'
                  )}
                >
                  <span>{c.icon}</span>
                  <span>{c.name}</span>
                  <span className="ml-auto text-xs" style={{ color: c.color }}>{c.score.toFixed(0)}%</span>
                </button>
              ))}
            </div>
          </div>

          {categoryId && subtopics.length > 0 && (
            <div>
              <label className="block text-sm text-gray-400 mb-2">Subtopic <span className="text-gray-600">(optional)</span></label>
              <div className="flex flex-col gap-1.5">
                {subtopics.map(s => (
                  <button
                    key={s.id}
                    onClick={() => setSubtopicId(s.id === subtopicId ? '' : s.id)}
                    className={cn(
                      'flex items-center justify-between p-3 rounded-lg border text-sm transition-all',
                      subtopicId === s.id
                        ? 'border-indigo-500/50 bg-indigo-600/10 text-white'
                        : 'border-white/5 bg-dark-700 text-gray-400 hover:border-white/10'
                    )}
                  >
                    <span>{s.name}</span>
                    {s.last_attended_at && (
                      <span className="text-xs text-gray-600">
                        {Math.floor((Date.now() - new Date(s.last_attended_at).getTime()) / 86_400_000)}d ago
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={() => setStep(2)}
            disabled={!categoryId}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-600 text-white font-semibold disabled:opacity-40 hover:bg-indigo-500 transition-colors"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Step 2: Task Details */}
      {step === 2 && (
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-2">What did you do?</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Revised financial statements chapter"
              className="w-full bg-dark-700 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-indigo-500/50 transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">Description <span className="text-gray-600">(optional)</span></label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Any extra context for the AI to score this accurately..."
              rows={3}
              className="w-full bg-dark-700 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-indigo-500/50 transition-colors resize-none"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">Duration</label>
            <div className="flex flex-wrap gap-2">
              {DURATIONS.map(d => (
                <button
                  key={d}
                  onClick={() => setDuration(d)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-sm font-medium border transition-all',
                    duration === d
                      ? 'bg-indigo-600 border-indigo-500 text-white'
                      : 'border-white/10 text-gray-400 hover:border-white/20 bg-dark-700'
                  )}
                >
                  {d < 60 ? `${d}m` : `${d / 60}h`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setStep(1)}
              className="flex-1 py-3 rounded-xl border border-white/10 text-gray-400 hover:text-white transition-colors text-sm"
            >
              Back
            </button>
            <button
              onClick={evaluateTask}
              disabled={!title || loading}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-600 text-white font-semibold disabled:opacity-40 hover:bg-indigo-500 transition-colors text-sm"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {loading ? 'AI Evaluating...' : 'Get AI Score'}
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Confirmation */}
      {step === 3 && valuation && (
        <div className="space-y-5">
          <div className="bg-indigo-950/50 border border-indigo-500/20 rounded-xl p-5 text-center">
            <p className="text-gray-400 text-sm mb-2">AI calculated your points</p>
            <p className="text-5xl font-black text-indigo-400 mb-3">+{valuation.points.toFixed(1)}</p>
            <p className="text-sm text-gray-300 leading-relaxed">{valuation.reasoning}</p>
          </div>

          <div className="bg-dark-700 border border-white/5 rounded-xl p-4 space-y-2 text-sm">
            <div className="flex justify-between text-gray-400">
              <span>Category</span>
              <span className="text-white">{selectedCategory?.icon} {selectedCategory?.name}</span>
            </div>
            <div className="flex justify-between text-gray-400">
              <span>Task</span>
              <span className="text-white">{title}</span>
            </div>
            <div className="flex justify-between text-gray-400">
              <span>Duration</span>
              <span className="text-white">{duration < 60 ? `${duration}m` : `${duration / 60}h`}</span>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setStep(2)}
              className="flex-1 py-3 rounded-xl border border-white/10 text-gray-400 hover:text-white transition-colors text-sm"
            >
              Back
            </button>
            <button
              onClick={submitTask}
              disabled={submitting}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-green-600 text-white font-semibold disabled:opacity-40 hover:bg-green-500 transition-colors text-sm"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              {submitting ? 'Logging...' : 'Confirm & Log'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
