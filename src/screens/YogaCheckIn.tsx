
import { useState } from 'react';
import { ArrowLeft, Flower2, Clock, Sparkles, Moon, HeartHandshake, Move } from 'lucide-react';
import { Card } from '@/components/ui';
import {
  buildYogaSession,
  type YogaAnswers,
} from '@/lib/yogaSafety';
import { YogaPlayer } from '@/screens/YogaPlayer';
import type { Tab } from '@/types';

interface YogaCheckInProps {
  onNavigate: (tab: Tab) => void;
}

export function YogaCheckIn({ onNavigate }: YogaCheckInProps) {
  const [minutes, setMinutes] = useState<YogaAnswers['minutes']>(10);
  const [goal, setGoal] = useState<YogaAnswers['goal']>('relax');
  const [feeling, setFeeling] = useState<YogaAnswers['feeling']>('okay');

  const [session, setSession] = useState<
    ReturnType<typeof buildYogaSession>['session']
  >(null);

  const [answers, setAnswers] = useState<YogaAnswers | null>(null);

  if (session && answers) {
    return (
      <YogaPlayer
        session={session}
        answers={answers}
        onBack={() => {
          setSession(null);
          setAnswers(null);
        }}
      />
    );
  }

  const startSession = () => {
    const selectedAnswers: YogaAnswers = {
      feeling,
      flexibility: null,
      painAreas: [],
      painDetails: {},
      conditions: [],
      minutes,
      goal,
      chestPainOrNumbness: null,
    };

    const result = buildYogaSession(selectedAnswers);

    if (!result.session) {
      return;
    }

    setAnswers(selectedAnswers);
    setSession(result.session);
  };

  return (
    <div className="space-y-5">
      <button
        onClick={() => onNavigate('home')}
        className="btn-ghost"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </button>

      <div>
        <div className="flex items-center gap-2 text-lime-300">
          <Flower2 className="h-5 w-5" />
          <span className="text-xs font-semibold uppercase tracking-wider">
            FITADAPT Yoga
          </span>
        </div>

        <h1 className="mt-2 font-display text-3xl font-bold text-white">
          Your gentle yoga session
        </h1>

        <p className="mt-2 text-sm text-white/55">
          Choose a comfortable session. You can stop at any time.
        </p>
      </div>

      <Card className="space-y-4 p-5">
        <h2 className="font-semibold text-white">
          How much time do you have?
        </h2>

        <div className="grid grid-cols-2 gap-2">
          {([5, 10, 15, 20] as const).map((value) => (
            <button
              key={value}
              onClick={() => setMinutes(value)}
              className={`rounded-xl border p-3 text-sm ${
                minutes === value
                  ? 'border-lime-400 bg-lime-400/10 text-lime-300'
                  : 'border-white/10 text-white/60'
              }`}
            >
              <Clock className="mx-auto mb-1 h-4 w-4" />
              {value} min
            </button>
          ))}
        </div>
      </Card>

      <Card className="space-y-4 p-5">
        <h2 className="font-semibold text-white">
          What is your goal today?
        </h2>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {([
            {
              value: 'relax',
              title: 'Relax & Unwind',
              desc: 'Release tension and feel calmer.',
              icon: Sparkles,
            },
            {
              value: 'stretch',
              title: 'Stretch & Mobility',
              desc: 'Gentle movement and flexibility.',
              icon: Move,
            },
            {
              value: 'sleep better',
              title: 'Better Sleep',
              desc: 'Slow down and prepare for rest.',
              icon: Moon,
            },
            {
              value: 'ease pain',
              title: 'Ease Discomfort',
              desc: 'Gentle, carefully filtered movement.',
              icon: HeartHandshake,
            },
          ] as const).map((item) => {
            const Icon = item.icon;
            const selected = goal === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setGoal(item.value)}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                  selected
                    ? 'border-lime-400 bg-lime-400/10 text-lime-200'
                    : 'border-white/10 bg-white/[0.02] text-white/70 hover:bg-white/5'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    selected ? 'bg-lime-400/20 text-lime-300' : 'bg-white/5 text-white/50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold">{item.title}</p>
                  <p className="mt-0.5 text-xs text-white/50">{item.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      <Card className="space-y-4 p-5">
        <h2 className="font-semibold text-white">
          How are you feeling?
        </h2>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {([
            ['energetic', 'Energetic', '⚡'],
            ['okay', 'Okay', '🙂'],
            ['tired', 'Tired', '😴'],
            ['stressed', 'Stressed', '😮‍💨'],
          ] as const).map(([value, label, emoji]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFeeling(value)}
              className={`flex flex-col items-center gap-1 rounded-xl border p-3 text-sm transition ${
                feeling === value
                  ? 'border-lime-400 bg-lime-400/10 text-lime-300'
                  : 'border-white/10 bg-white/[0.02] text-white/60 hover:bg-white/5'
              }`}
            >
              <span className="text-xl">{emoji}</span>
              <span className="text-xs font-medium">{label}</span>
            </button>
          ))}
        </div>
      </Card>

      <Card className="border-amber-400/20 p-4">
        <p className="text-sm text-amber-200">
          If you have pain, an injury, recent surgery, or a medical
          restriction, check with a qualified healthcare professional
          before starting a session.
        </p>
      </Card>

      <button
        className="btn-primary w-full"
        onClick={startSession}
      >
        Start my yoga session
      </button>
    </div>
  );
}
