/* Ready-made templates. Item: [exercise id, sets, min reps, max reps, superset group]. Timed exercises use seconds. */
window.GT = window.GT || {};
GT.PROGRAMS = [
  { id: 'ul', n: 'Upper / Lower, 4 days', t: 'Monday, Tuesday, Thursday, Saturday. Every muscle twice a week.', plan: { 0: ['u1'], 1: ['l1'], 3: ['u2'], 5: ['l2'] }, use: ['u1', 'l1', 'u2', 'l2'] },
  { id: 'ppl', n: 'Push / Pull / Legs, 6 days', t: 'Monday to Saturday, each part twice.', plan: { 0: ['push'], 1: ['pull'], 2: ['legs'], 3: ['push'], 4: ['pull'], 5: ['legs'] }, use: ['push', 'pull', 'legs'] },
  { id: 'fb', n: 'Full body, 3 days', t: 'Monday, Wednesday, Friday. Best if you are new or short on time.', plan: { 0: ['fa'], 2: ['fb'], 4: ['fa'] }, use: ['fa', 'fb'] },
  { id: 'own', n: 'My own plan', t: 'Start empty and build your templates later.', plan: {}, use: [] }
];
GT.TEMPLATES = {
  u1: { n: 'Upper 1', items: [['Barbell_Bench_Press_-_Medium_Grip', 4, 6, 10], ['Wide-Grip_Lat_Pulldown', 4, 8, 12], ['Dumbbell_Shoulder_Press', 3, 8, 12], ['Seated_Cable_Rows', 3, 8, 12], ['x_cable-lateral-raise', 3, 12, 20], ['Incline_Dumbbell_Curl', 3, 10, 15, 'A'], ['Cable_Rope_Overhead_Triceps_Extension', 3, 10, 15, 'A'], ['x_dead-hang', 3, 30, 60], ['Cable_Crunch', 3, 10, 15]] },
  l1: { n: 'Lower 1', items: [['Barbell_Squat', 4, 6, 10], ['Romanian_Deadlift', 3, 8, 12], ['Leg_Extensions', 3, 10, 15], ['Seated_Leg_Curl', 3, 10, 15], ['Standing_Calf_Raises', 4, 10, 15]] },
  u2: { n: 'Upper 2', items: [['Incline_Dumbbell_Press', 4, 8, 12], ['Pullups', 4, 6, 12], ['x_machine-row-chest-supported', 3, 8, 12], ['x_weighted-dip', 3, 8, 12], ['Side_Lateral_Raise', 4, 12, 20], ['Reverse_Machine_Flyes', 3, 12, 20], ['EZ-Bar_Curl', 3, 8, 12, 'A'], ['EZ-Bar_Skullcrusher', 3, 8, 12, 'A'], ['Seated_Palm-Up_Barbell_Wrist_Curl', 3, 12, 20], ['Hanging_Leg_Raise', 3, 8, 15]] },
  l2: { n: 'Lower 2', items: [['Leg_Press', 4, 8, 12], ['Barbell_Hip_Thrust', 3, 8, 12], ['x_bulgarian-split-squat-dumbbell', 3, 8, 12], ['Seated_Leg_Curl', 4, 10, 15], ['Thigh_Adductor', 3, 10, 15], ['Calf_Press_On_The_Leg_Press_Machine', 4, 10, 15], ['Cable_Crunch', 3, 10, 15]] },
  push: { n: 'Push', items: [['Barbell_Bench_Press_-_Medium_Grip', 4, 6, 10], ['Dumbbell_Shoulder_Press', 3, 8, 12], ['x_seated-cable-fly', 3, 10, 15], ['x_cable-lateral-raise', 4, 12, 20], ['Cable_Rope_Overhead_Triceps_Extension', 3, 10, 15], ['Triceps_Pushdown_-_Rope_Attachment', 2, 10, 15]] },
  pull: { n: 'Pull', items: [['Pullups', 4, 6, 12], ['x_machine-row-chest-supported', 4, 8, 12], ['Wide-Grip_Lat_Pulldown', 3, 10, 15], ['Reverse_Machine_Flyes', 3, 12, 20], ['Incline_Dumbbell_Curl', 3, 10, 15], ['Hammer_Curls', 2, 10, 15]] },
  legs: { n: 'Legs', items: [['Barbell_Squat', 4, 6, 10], ['Romanian_Deadlift', 3, 8, 12], ['Leg_Extensions', 3, 10, 15], ['Seated_Leg_Curl', 3, 10, 15], ['Standing_Calf_Raises', 4, 10, 15], ['Cable_Crunch', 3, 10, 15]] },
  fa: { n: 'Full body A', items: [['Barbell_Squat', 3, 6, 10], ['Barbell_Bench_Press_-_Medium_Grip', 3, 6, 10], ['Wide-Grip_Lat_Pulldown', 3, 8, 12], ['Seated_Leg_Curl', 3, 10, 15], ['Side_Lateral_Raise', 3, 12, 20], ['Cable_Crunch', 3, 10, 15]] },
  fb: { n: 'Full body B', items: [['Romanian_Deadlift', 3, 8, 12], ['Dumbbell_Shoulder_Press', 3, 8, 12], ['Seated_Cable_Rows', 3, 8, 12], ['Leg_Press', 3, 8, 12], ['EZ-Bar_Curl', 2, 8, 12], ['Cable_Rope_Overhead_Triceps_Extension', 2, 10, 15], ['Standing_Calf_Raises', 3, 10, 15]] }
};
GT.makeTemplate = (k) => ({ id: k, n: GT.TEMPLATES[k].n, items: GT.TEMPLATES[k].items.map(([ex, sets, lo, hi, g]) => ({ ex, sets, lo, hi, g: g || null })) });
