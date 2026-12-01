import { useCallback, useState } from 'react';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { FitadaptOpening } from '@/components/opening/FitadaptOpening';

export function Welcome() {
  const { setProfile } = useApp();
  const [introDone, setIntroDone] = useState(false);
  const finishIntro = useCallback(() => setIntroDone(true), []);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Tell us your name — your coach needs something to cheer for.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('A valid email helps us save your progress across refreshes.');
      return;
    }
    setProfile({
      name: name.trim(),
      email: email.trim(),
      createdAt: new Date().toISOString(),
    });
  };

  return (
    <div className="relative min-h-screen bg-[#050505] text-[#fff9f1]">
      {/* CINEMATIC OPENING INTRO */}
      {!introDone && (
        <div className="fixed inset-0 z-50">
          <FitadaptOpening onComplete={finishIntro} />
          <button
            type="button"
            onClick={finishIntro}
            className="absolute bottom-6 right-6 z-40 rounded-full border border-[#fff9f1]/30 bg-[#050505]/60 px-5 py-2 text-sm font-medium text-[#fff9f1] backdrop-blur-md transition-colors hover:bg-[#fff9f1] hover:text-[#050505]"
          >
            Skip intro
          </button>
        </div>
      )}

      {/* TOP NAV */}
      <header className="fixed inset-x-0 top-0 z-30 border-b border-[#fff9f1]/10 bg-[#050505]/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <span className="font-display text-xl font-bold tracking-tight text-[#fff9f1]">
            FIT<span className="text-[#f45b16]">ADAPT</span>
          </span>
          <button
            type="button"
            onClick={() => setShowJoinModal(true)}
            className="rounded-full bg-[#f45b16] px-5 py-2 text-sm font-semibold text-[#fff9f1] transition hover:bg-[#ff451f]"
          >
            Join Now
          </button>
        </div>
      </header>

      {/* HERO */}
      <section className="relative flex min-h-screen items-end overflow-hidden bg-[#050505]">
        <img
          src="/site/hero-runner.png"
          alt="Silhouette of a woman sprinting against a glowing orange sky"
          className="absolute inset-0 h-full w-full object-cover object-[70%_center]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#050505]/80 via-[#050505]/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#050505] to-transparent" />

        <div className="relative mx-auto w-full max-w-6xl px-6 pb-20 pt-32 md:pb-28">
          <p className="mb-4 font-display text-xs tracking-[0.3em] text-[#fff9f1]/70">
            UR FITNESS ERA, UR RULES.
          </p>
          <h1 className="max-w-2xl text-balance font-display text-5xl font-semibold leading-[1.02] tracking-tight text-[#fff9f1] md:text-7xl">
            Fitness that moves with you.
          </h1>
          <p className="mt-6 max-w-md text-pretty text-base leading-relaxed text-[#fff9f1]/80 md:text-lg">
            Yoga, Zumba and strength programs that adapt to your body, your schedule and your energy, every single day.
          </p>
          <button
            type="button"
            onClick={() => setShowJoinModal(true)}
            className="group mt-10 inline-flex items-center gap-3 rounded-full bg-[#f45b16] px-7 py-3.5 text-base font-semibold text-[#fff9f1] shadow-glow transition hover:bg-[#ff451f]"
          >
            Join Now
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </button>
        </div>
      </section>

      {/* PROGRAMS */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="mb-10 flex items-center gap-2 text-[#f45b16]">
          <Sparkles className="h-4 w-4" />
          <span className="text-xs font-semibold uppercase tracking-[0.2em]">
            Adaptive Programs
          </span>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              title: 'Strength & Conditioning',
              desc: 'Equipment-free or dumbbell workouts with real-time MediaPipe form coaching.',
              img: '/site/card-strength.png',
            },
            {
              title: 'Yoga & Breathwork',
              desc: 'Safety-filtered flows, guided meditation, and gentle mobility.',
              img: '/site/card-yoga.png',
            },
            {
              title: 'Zumba Dance',
              desc: 'Beat-synced 3D dance sessions with live movement tracking.',
              img: '/site/card-dance.png',
            },
          ].map((card) => (
            <div
              key={card.title}
              className="group overflow-hidden rounded-3xl border border-[#fff9f1]/10 bg-[#111111]"
            >
              <div className="aspect-[4/3] overflow-hidden">
                <img
                  src={card.img}
                  alt={card.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-6">
                <h3 className="font-display text-xl font-semibold text-[#fff9f1]">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm text-[#f5ebdd]/70">{card.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* START CTA */}
      <section className="relative overflow-hidden border-t border-[#fff9f1]/10 py-24 text-center">
        <img
          src="/site/cta-blur.png"
          alt=""
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="relative mx-auto max-w-2xl px-6">
          <h2 className="font-display text-4xl font-bold text-[#fff9f1] md:text-5xl">
            Ready to start your fitness era?
          </h2>
          <p className="mt-4 text-base text-[#f5ebdd]/75">
            Answer a few quick onboarding questions so FITADAPT can personalize your workouts, schedule, and AI coach.
          </p>
          <button
            type="button"
            onClick={() => setShowJoinModal(true)}
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#f45b16] px-8 py-4 text-base font-semibold text-[#fff9f1] shadow-glow transition hover:bg-[#ff451f]"
          >
            Join Now
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* JOIN NOW -> PROFILE -> ONBOARDING MODAL */}
      {showJoinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="relative w-full max-w-md rounded-3xl border border-[#fff9f1]/15 bg-[#111111] p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setShowJoinModal(false)}
              aria-label="Close"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-[#fff9f1]/50 hover:bg-white/5 hover:text-[#fff9f1]"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="font-display text-2xl font-bold text-[#fff9f1]">
              Join FITADAPT
            </h3>
            <p className="mt-1 text-sm text-[#f5ebdd]/70">
              Enter your name and email to begin your personalized onboarding.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#f5ebdd]/70">
                  Your name
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Anushka"
                  className="w-full rounded-xl border border-[#fff9f1]/15 bg-[#050505] px-4 py-3 text-sm text-[#fff9f1] outline-none focus:border-[#f45b16]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#f5ebdd]/70">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#fff9f1]/15 bg-[#050505] px-4 py-3 text-sm text-[#fff9f1] outline-none focus:border-[#f45b16]"
                />
              </div>

              {error && <p className="text-xs text-[#ff451f]">{error}</p>}

              <button type="submit" className="btn-primary w-full">
                Continue to Onboarding
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
