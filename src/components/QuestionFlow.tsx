import type { ReactNode } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

interface QuestionFlowProps {
  title: string;
  subtitle: string;
  stepIndex: number;
  totalSteps: number;
  onBack: () => void;
  onNext: () => void;
  nextDisabled?: boolean;
  nextLabel?: string;
  children: ReactNode;
}

export function QuestionFlow({
  title,
  subtitle,
  stepIndex,
  totalSteps,
  onBack,
  onNext,
  nextDisabled = false,
  nextLabel = 'Continue',
  children,
}: QuestionFlowProps) {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          aria-label="Go to previous question"
          className="btn-ghost px-3 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-lime-300"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <span className="text-xs text-white/50">
          Question {stepIndex + 1} of {totalSteps}
        </span>
      </div>

      <div
        className="flex justify-center gap-2"
        aria-label={`Step ${stepIndex + 1} of ${totalSteps}`}
      >
        {Array.from({ length: totalSteps }, (_, index) => (
          <span
            key={index}
            className={`h-2 rounded-full transition-all ${
              index <= stepIndex
                ? 'w-7 bg-lime-400'
                : 'w-2 bg-white/15'
            }`}
          />
        ))}
      </div>

      <div className="animate-fade-up">
        <h1 className="font-display text-3xl font-bold text-white">
          {title}
        </h1>
        <p className="mt-2 text-sm text-white/55">{subtitle}</p>
      </div>

      <div className="min-h-[280px]">{children}</div>

      <button
        type="button"
        onClick={onNext}
        disabled={nextDisabled}
        className="btn-primary w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300"
      >
        {nextLabel}
        <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}