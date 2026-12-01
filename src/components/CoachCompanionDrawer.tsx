import { useState } from 'react';
import { MessageSquare, Send, X, Sparkles, Loader2, RefreshCw } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { sendCoachChat, type CoachChatResponse } from '@/lib/api';
import { computeBmiScreening } from '@/lib/personalization';
import { voiceCoach } from '@/lib/voiceCoach';
import type { Exercise } from '@/types';

interface ChatMsg {
  role: 'user' | 'coach';
  text: string;
  action?: CoachChatResponse['action'];
  substituteExercise?: Exercise;
}

const QUICK_PROMPTS = [
  'I have only 15 minutes today.',
  'My legs are sore from yesterday.',
  'I cannot do push-ups.',
  'I have exams this week.',
];

export function CoachCompanionDrawer({
  currentExerciseName,
  onSubstituteExercise,
  onQuickAdaptWorkout,
}: {
  currentExerciseName?: string;
  onSubstituteExercise?: (ex: Exercise) => void;
  onQuickAdaptWorkout?: (params: { minutes?: number; energy?: string; soreness?: string }) => void;
}) {
  const { onboarding, progress, activeLifeMode, coachLanguage } = useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'coach',
      text: 'Hey! Ask me to adapt your workout, swap an exercise, or explain your progress.',
    },
  ]);

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || loading) return;

    const nextHistory: ChatMsg[] = [...messages, { role: 'user', text: clean }];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    const bmi = onboarding
      ? computeBmiScreening(onboarding.height, onboarding.weight, onboarding.age)
      : { note: '' };

    const res = await sendCoachChat({
      message: clean,
      history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
      context: {
        goal: onboarding?.goal ?? 'General fitness',
        level: onboarding?.level ?? 'Beginner',
        age: onboarding?.age ?? '',
        bmiNote: bmi.note,
        equipment: onboarding?.equipment ?? ['No equipment'],
        limitations: onboarding?.limitations ?? '',
        personality: onboarding?.coachPersonality ?? 'Supportive bestie',
        language: coachLanguage,
        lifeMode: activeLifeMode.mode,
        currentExercise: currentExerciseName ?? null,
        recentWorkouts: progress.completedWorkouts.slice(-5),
      },
    });

    setLoading(false);

    const coachMsg: ChatMsg = {
      role: 'coach',
      text: res.reply,
      action: res.action,
      substituteExercise: res.substituteExercise,
    };

    setMessages((prev) => [...prev, coachMsg]);
    voiceCoach.speak(res.reply, 'movement', 1000);

    if (res.action === 'generate_workout' && res.suggestedWorkoutParams && onQuickAdaptWorkout) {
      onQuickAdaptWorkout(res.suggestedWorkoutParams);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-20 right-4 z-40 flex items-center gap-2 rounded-full bg-lime-400 px-4 py-3 text-xs font-semibold text-ink-950 shadow-glow transition hover:bg-lime-300 lg:bottom-6 lg:right-6"
      >
        <MessageSquare className="h-4 w-4" />
        AI Coach Chat
      </button>
    );
  }

  return (
    <div className="fixed bottom-20 right-4 z-40 flex h-[440px] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-3xl border border-white/15 bg-ink-900/95 shadow-2xl backdrop-blur-xl lg:bottom-6 lg:right-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-lime-300" />
          <div>
            <p className="text-xs font-semibold text-white">FITADAPT Companion</p>
            <p className="text-[10px] text-white/45">
              {onboarding?.coachPersonality ?? 'Supportive bestie'} · {coachLanguage}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg p-1 text-white/40 hover:bg-white/5 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                m.role === 'user'
                  ? 'bg-lime-400 text-ink-950 font-medium'
                  : 'border border-white/10 bg-white/5 text-white/85'
              }`}
            >
              {m.text}
            </div>
            {m.substituteExercise && onSubstituteExercise && (
              <button
                type="button"
                onClick={() => onSubstituteExercise(m.substituteExercise!)}
                className="mt-1.5 flex items-center gap-1 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-400/20"
              >
                <RefreshCw className="h-3 w-3" />
                Swap to {m.substituteExercise.name}
              </button>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-white/40">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Thinking...
          </div>
        )}
      </div>

      {/* Quick prompts */}
      <div className="flex gap-1.5 overflow-x-auto border-t border-white/5 px-3 py-2 no-scrollbar">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendMessage(q)}
            className="shrink-0 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] text-white/70 hover:bg-white/10"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="flex items-center gap-2 border-t border-white/10 p-2.5"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask your AI coach..."
          className="flex-1 rounded-xl border border-white/10 bg-ink-950 px-3 py-2 text-xs text-white outline-none focus:border-lime-400/50"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="flex h-8 w-8 items-center justify-center rounded-xl bg-lime-400 text-ink-950 disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
}
