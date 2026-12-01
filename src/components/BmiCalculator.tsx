import { DietChart } from '@/components/DietChart';
import { useState } from 'react';
import { Card } from '@/components/ui';

function getCategory(bmi: number) {
  if (bmi < 18.5) return { label: 'Underweight', color: 'text-sky-300' };
  if (bmi < 25) return { label: 'Normal weight', color: 'text-lime-300' };
  if (bmi < 30) return { label: 'Overweight', color: 'text-amber-300' };
  return { label: 'Obese range', color: 'text-rose-300' };
}

export function BmiCalculator() {
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [bmi, setBmi] = useState<number | null>(null);
  const [error, setError] = useState('');

  const calculate = () => {
    const h = parseFloat(height);
    const w = parseFloat(weight);

    if (!h || !w) {
      setError('Please enter both height and weight.');
      setBmi(null);
      return;
    }

    if (h < 50 || h > 250 || w < 10 || w > 300) {
      setError('Please enter realistic values (height in cm, weight in kg).');
      setBmi(null);
      return;
    }

    setError('');
    const meters = h / 100;
    setBmi(w / (meters * meters));
  };

  const category = bmi !== null ? getCategory(bmi) : null;

  const inputClass =
    'w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-white outline-none focus:border-lime-400/50';

  return (
    <Card className="p-5">
      <h2 className="font-display text-xl font-semibold text-white">
        BMI Calculator
      </h2>
      <p className="mt-1 text-sm text-white/50">
        Enter your height and weight to check your BMI.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs text-white/50">Height (cm)</label>
          <input
            type="number"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            placeholder="e.g. 165"
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-white/50">Weight (kg)</label>
          <input
            type="number"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            placeholder="e.g. 60"
            className={inputClass}
          />
        </div>
      </div>

      <button onClick={calculate} className="btn-primary mt-4 w-full">
        Calculate BMI
      </button>

      {error && <p className="mt-3 text-xs text-rose-300">{error}</p>}

      {bmi !== null && category && (
        <div className="mt-4 rounded-xl bg-white/5 p-4 text-center">
          <p className="text-xs text-white/40">Your BMI</p>
          <p className={`font-display text-4xl font-bold ${category.color}`}>
            {bmi.toFixed(1)}
          </p>
          <p className={`mt-1 text-sm font-medium ${category.color}`}>
            {category.label}
          </p>
          <p className="mt-2 text-[11px] text-white/40">
            BMI is only a general guide. It does not measure body fat or muscle.
          </p>
        </div>
      )}
       {bmi !== null && category && <DietChart category={category.label} />}
    </Card>
  );
}