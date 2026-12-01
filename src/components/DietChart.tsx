import { useState } from 'react';

type Day = {
  day: string;
  breakfast: string;
  lunch: string;
  snack: string;
  dinner: string;
};

type Plan = {
  title: string;
  goal: string;
  tips: string[];
  days: Day[];
};

const plans: Record<'under' | 'normal' | 'over', Plan> = {
  under: {
    title: 'Weight Gain Plan',
    goal: 'Eat more often and add healthy, energy-rich foods.',
    tips: [
      'Eat 5 times a day. Do not skip meals.',
      'Add ghee, peanuts, banana and milk to your meals.',
      'Drink milk or a banana shake before bed.',
      'Do light strength exercises to build muscle.',
    ],
    days: [
      { day: 'Mon', breakfast: '2 aloo parathas with curd + 1 glass milk', lunch: 'Rice, dal with ghee, vegetable curry, curd', snack: 'Banana + a handful of peanuts', dinner: '3 rotis, paneer or egg curry, salad' },
      { day: 'Tue', breakfast: 'Poha with peanuts + banana + milk', lunch: 'Rajma rice + curd', snack: 'Banana milkshake with dates', dinner: 'Khichdi with ghee + vegetables' },
      { day: 'Wed', breakfast: '2 besan chilla with curd + milk', lunch: 'Rotis, dal, potato sabzi, curd', snack: 'Roasted peanuts + jaggery', dinner: 'Vegetable pulao + raita' },
      { day: 'Thu', breakfast: 'Vegetable upma + 2 boiled eggs or 1 glass milk', lunch: 'Rice, sambar, vegetable, curd', snack: 'Bread with peanut butter + banana', dinner: '3 rotis, chole, salad' },
      { day: 'Fri', breakfast: '2 paneer parathas + curd', lunch: 'Rice, dal, egg or paneer curry', snack: 'Warm milk with dates or almonds', dinner: 'Dal khichdi + ghee + papad' },
      { day: 'Sat', breakfast: 'Idli or dosa with sambar and chutney + milk', lunch: 'Curd rice, potato fry, dal', snack: 'Banana + peanuts', dinner: '3 rotis, mixed vegetables, dal' },
      { day: 'Sun', breakfast: 'Paratha or poori with sabzi + milk', lunch: 'Vegetable pulao or biryani + raita', snack: 'Fruit with curd', dinner: '3 rotis, paneer or egg bhurji, dal' },
    ],
  },

  normal: {
    title: 'Balanced Healthy Plan',
    goal: 'Keep your weight steady with simple balanced meals.',
    tips: [
      'Fill half your plate with vegetables and salad.',
      'Drink 2.5 to 3 litres of water daily.',
      'Limit sweets, fried food and cold drinks.',
      'Walk or exercise for at least 30 minutes a day.',
    ],
    days: [
      { day: 'Mon', breakfast: 'Vegetable poha + 1 glass milk or tea', lunch: '2 rotis, dal, vegetable, salad, curd', snack: '1 fruit or roasted chana', dinner: '1 small bowl rice, sambar, vegetable' },
      { day: 'Tue', breakfast: '2 idlis + sambar', lunch: 'Rice, rajma, salad', snack: 'Buttermilk + a few nuts', dinner: '2 rotis, paneer or egg bhurji, vegetable' },
      { day: 'Wed', breakfast: '2 besan chilla + chutney', lunch: '2 rotis, dal, bhindi sabzi, curd', snack: '1 fruit', dinner: 'Vegetable khichdi + curd' },
      { day: 'Thu', breakfast: 'Vegetable upma', lunch: 'Rice, dal, beans or cabbage poriyal, curd', snack: 'Sprouts or roasted chana', dinner: '2 rotis, chole or egg curry, salad' },
      { day: 'Fri', breakfast: '2 vegetable parathas (little oil) + curd', lunch: 'Vegetable pulao + raita', snack: 'Fruit + buttermilk', dinner: '2 rotis, dal, vegetable' },
      { day: 'Sat', breakfast: 'Dosa + sambar', lunch: 'Rice, sambar, vegetable, papad', snack: 'Handful of peanuts or nuts', dinner: '2 rotis, mixed vegetables, curd' },
      { day: 'Sun', breakfast: 'Vegetable sandwich or poha + milk', lunch: '2 rotis, dal, paneer or egg curry, salad', snack: '1 fruit', dinner: 'Light khichdi + curd' },
    ],
  },

  over: {
    title: 'Weight Loss Plan',
    goal: 'Eat less oil, sugar and rice, and more vegetables and protein.',
    tips: [
      'Use very little oil. Prefer boiling, steaming and roasting.',
      'Eat slowly and stop when you are about 80% full.',
      'Avoid sugary drinks, biscuits, chips and fried snacks.',
      'Walk 45 minutes a day and do your workouts regularly.',
    ],
    days: [
      { day: 'Mon', breakfast: 'Oats or vegetable daliya with milk (no sugar)', lunch: '2 rotis, dal, a large bowl of sabzi, salad', snack: '1 fruit or roasted chana', dinner: 'Vegetable soup + 1 roti + sabzi' },
      { day: 'Tue', breakfast: '2 moong dal chilla + mint chutney', lunch: '1 small bowl rice, sambar, lots of vegetables, salad', snack: 'Buttermilk (no sugar)', dinner: 'Paneer or egg bhurji + 1 roti + salad' },
      { day: 'Wed', breakfast: '2 idlis + sambar', lunch: '2 rotis, dal, lauki or tinda sabzi, curd', snack: 'Cucumber or carrot sticks', dinner: 'Vegetable khichdi (small bowl) + curd' },
      { day: 'Thu', breakfast: 'Vegetable upma (little oil) + 1 glass milk', lunch: '2 rotis, rajma or chana (small bowl), salad', snack: '1 fruit', dinner: 'Sauteed vegetables + dal soup' },
      { day: 'Fri', breakfast: 'Sprouts salad + tea (no sugar)', lunch: '2 rotis, dal, green sabzi, curd', snack: 'Roasted makhana or chana', dinner: '1 roti, light paneer or egg curry, salad' },
      { day: 'Sat', breakfast: 'Besan chilla + chutney', lunch: '1 small bowl rice, dal, vegetable, salad', snack: 'Buttermilk', dinner: 'Vegetable soup + 1 roti + sabzi' },
      { day: 'Sun', breakfast: 'Vegetable poha (small plate)', lunch: '2 rotis, dal, mixed vegetables, salad', snack: '1 fruit', dinner: 'Light dal + vegetables + 1 roti' },
    ],
  },
};

function getPlanKey(label: string): 'under' | 'normal' | 'over' {
  if (label === 'Underweight') return 'under';
  if (label === 'Normal weight') return 'normal';
  return 'over';
}

export function DietChart({ category }: { category: string }) {
  const [dayIdx, setDayIdx] = useState(0);

  const plan = plans[getPlanKey(category)];
  const today = plan.days[dayIdx];

  const meals = [
    { label: 'Breakfast', text: today.breakfast },
    { label: 'Lunch', text: today.lunch },
    { label: 'Snack', text: today.snack },
    { label: 'Dinner', text: today.dinner },
  ];

  return (
    <div className="mt-5 border-t border-white/10 pt-4">
      <h3 className="font-display text-lg font-semibold text-white">
        {plan.title}
      </h3>
      <p className="mt-1 text-xs text-white/50">{plan.goal}</p>

      {/* Day buttons */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {plan.days.map((d, i) => (
          <button
            key={d.day}
            onClick={() => setDayIdx(i)}
            className={`rounded-lg px-3 py-1 text-xs font-medium ${
              i === dayIdx
                ? 'bg-lime-400 text-black'
                : 'bg-white/5 text-white/60'
            }`}
          >
            {d.day}
          </button>
        ))}
      </div>

      {/* Meals for the chosen day */}
      <div className="mt-3 space-y-2">
        {meals.map((meal) => (
          <div key={meal.label} className="rounded-xl bg-white/5 p-3">
            <p className="text-[11px] font-medium uppercase tracking-wider text-lime-300">
              {meal.label}
            </p>
            <p className="mt-0.5 text-sm text-white/80">{meal.text}</p>
          </div>
        ))}
      </div>

      {/* Tips */}
      <div className="mt-4 rounded-xl border border-violet-500/20 bg-violet-500/5 p-3">
        <p className="text-xs font-medium text-violet-300">Tips for you</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-white/60">
          {plan.tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </div>

      <p className="mt-3 text-[11px] text-white/40">
        This is a general guide, not medical advice. If you have a health
        condition or allergies, please check with a doctor or dietitian.
      </p>
    </div>
  );
}