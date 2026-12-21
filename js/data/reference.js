/* Reference data: muscles, strength standards, aerobic norms, level names, studies.
   Numbers marked "app convention" are our own choices and are explained on the Science page. */
(function () {
  const GT = (window.GT = window.GT || {});

  /* ---------- Muscles ---------- */
  GT.MUSCLES = {
    chest: 'Chest', frontdelt: 'Front delts', sidedelt: 'Side delts', reardelt: 'Rear delts',
    lats: 'Lats', upperback: 'Upper back', traps: 'Traps', lowback: 'Lower back',
    biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms', abs: 'Abs',
    quads: 'Quads', hams: 'Hamstrings', glutes: 'Glutes', calves: 'Calves',
    adductors: 'Adductors', abductors: 'Abductors', neck: 'Neck'
  };
  /* Muscles the coach watches for low volume. The rest only get flagged when you train them. */
  GT.MAIN_MUSCLES = ['chest', 'sidedelt', 'reardelt', 'lats', 'upperback', 'biceps', 'triceps', 'abs', 'quads', 'hams', 'glutes', 'calves'];

  /* ---------- Weekly volume zones, in hard sets per muscle ----------
     Pelland 2024/2026: more weekly sets, more growth, with diminishing returns; no detectable gain past ~31 fractional sets.
     Baz-Valle 2022: 12-20 sets is a good standard range for trained young men.
     Schoenfeld 2017: 10+ sets beat fewer. */
  GT.WEEK_ZONES = { low: 4, optLow: 10, optHigh: 20, high: 30 };
  /* Per session: Remmert 2025 found no detectable gain past ~11 fractional sets per muscle. */
  GT.SESSION_ZONES = { low: 2, optLow: 4, optHigh: 11, high: 16 };

  /* ---------- Strength standards ----------
     Ratio of 1RM to body weight that marks x = 1.00 (start of "Experienced"),
     for an 80 kg man [0] and a 62 kg woman [1]. Anchors: van den Hoek 2024 powerlifting norms for squat, bench
     and deadlift; the rest are approximate and scaled from those. Body weight is scaled allometrically (BW^0.67).
     Dumbbell lifts: weight of ONE dumbbell. Body-weight lifts: body weight + added load.
     pat: movement pattern used by the level. */
  GT.STD = {
    'Barbell_Bench_Press_-_Medium_Grip': [1.2, 0.78, 'hpush'], 'Bench_Press_-_Powerlifting': [1.22, 0.8, 'hpush'], 'Wide-Grip_Barbell_Bench_Press': [1.2, 0.78, 'hpush'],
    'Barbell_Incline_Bench_Press_-_Medium_Grip': [1.02, 0.65, 'hpush'], 'Decline_Barbell_Bench_Press': [1.25, 0.82, 'hpush'],
    'Close-Grip_Barbell_Bench_Press': [1.08, 0.7, 'hpush'], 'Dumbbell_Bench_Press': [0.47, 0.31, 'hpush'], 'Incline_Dumbbell_Press': [0.43, 0.27, 'hpush'],
    'Leverage_Chest_Press': [1.12, 0.62, 'hpush'], 'x_converging-machine-chest-press': [1.12, 0.62, 'hpush'], 'Machine_Bench_Press': [1.1, 0.6, 'hpush'],
    'Smith_Machine_Bench_Press': [1.18, 0.75, 'hpush'], 'Smith_Machine_Incline_Bench_Press': [1.02, 0.64, 'hpush'], 'Leverage_Incline_Chest_Press': [1.02, 0.58, 'hpush'],
    'Dips_-_Chest_Version': [1.5, 1.2, 'hpush'], 'x_weighted-dip': [1.5, 1.2, 'hpush'], 'Dips_-_Triceps_Version': [1.5, 1.2, 'hpush'], 'Parallel_Bar_Dip': [1.5, 1.2, 'hpush'],
    'Standing_Military_Press': [0.78, 0.53, 'vpush'], 'Barbell_Shoulder_Press': [0.8, 0.54, 'vpush'], 'Seated_Barbell_Military_Press': [0.82, 0.55, 'vpush'],
    'Dumbbell_Shoulder_Press': [0.35, 0.22, 'vpush'], 'Seated_Dumbbell_Press': [0.35, 0.22, 'vpush'], 'Standing_Dumbbell_Press': [0.32, 0.2, 'vpush'],
    'Arnold_Dumbbell_Press': [0.31, 0.19, 'vpush'], 'Machine_Shoulder_Military_Press': [0.88, 0.5, 'vpush'], 'Leverage_Shoulder_Press': [0.9, 0.52, 'vpush'],
    'Smith_Machine_Overhead_Shoulder_Press': [0.85, 0.54, 'vpush'],
    'Bent_Over_Barbell_Row': [1.05, 0.67, 'pull'], 'x_pendlay-row': [1.0, 0.63, 'pull'], 'T-Bar_Row_with_Handle': [1.05, 0.62, 'pull'], 'Lying_T-Bar_Row': [0.95, 0.56, 'pull'],
    'One-Arm_Dumbbell_Row': [0.5, 0.32, 'pull'], 'Dumbbell_Incline_Row': [0.38, 0.24, 'pull'], 'Seated_Cable_Rows': [1.05, 0.7, 'pull'],
    'Leverage_Iso_Row': [1.1, 0.68, 'pull'], 'x_machine-row-chest-supported': [1.05, 0.65, 'pull'], 'Smith_Machine_Bent_Over_Row': [1.05, 0.66, 'pull'],
    'Pullups': [1.38, 1.1, 'pull'], 'Weighted_Pull_Ups': [1.38, 1.1, 'pull'], 'x_neutral-grip-pull-up': [1.4, 1.12, 'pull'], 'Chin-Up': [1.42, 1.13, 'pull'], 'V-Bar_Pullup': [1.4, 1.12, 'pull'],
    'Wide-Grip_Lat_Pulldown': [1.05, 0.72, 'pull'], 'Close-Grip_Front_Lat_Pulldown': [1.08, 0.74, 'pull'], 'V-Bar_Pulldown': [1.08, 0.74, 'pull'], 'x_lat-pulldown-neutral-grip': [1.08, 0.74, 'pull'], 'Underhand_Cable_Pulldowns': [1.08, 0.74, 'pull'],
    'Barbell_Squat': [1.6, 1.3, 'squat'], 'Barbell_Full_Squat': [1.55, 1.25, 'squat'], 'Front_Barbell_Squat': [1.3, 1.0, 'squat'], 'x_safety-bar-squat': [1.5, 1.2, 'squat'], 'x_paused-back-squat': [1.48, 1.18, 'squat'],
    'Smith_Machine_Squat': [1.6, 1.25, 'squat'], 'Hack_Squat': [1.7, 1.3, 'squat'], 'x_pendulum-squat': [1.2, 0.95, 'squat'], 'Leg_Press': [2.9, 2.35, 'squat'], 'x_seated-horizontal-leg-press': [2.3, 1.8, 'squat'],
    'x_bulgarian-split-squat-dumbbell': [0.36, 0.27, 'squat'], 'x_belt-squat': [1.6, 1.25, 'squat'],
    'Barbell_Deadlift': [1.95, 1.55, 'hinge'], 'Sumo_Deadlift': [1.95, 1.58, 'hinge'], 'Trap_Bar_Deadlift': [2.1, 1.62, 'hinge'], 'Romanian_Deadlift': [1.45, 1.1, 'hinge'],
    'Stiff-Legged_Barbell_Deadlift': [1.4, 1.08, 'hinge'], 'x_dumbbell-romanian-deadlift': [0.5, 0.38, 'hinge'], 'Barbell_Hip_Thrust': [1.95, 1.75, 'hinge'], 'x_hip-thrust-machine': [2.0, 1.8, 'hinge'],
    /* single-muscle lifts, used for the muscle balance only */
    'Barbell_Curl': [0.56, 0.34], 'EZ-Bar_Curl': [0.54, 0.33], 'Dumbbell_Bicep_Curl': [0.24, 0.14], 'Dumbbell_Alternate_Bicep_Curl': [0.25, 0.15], 'Seated_Dumbbell_Curl': [0.23, 0.14], 'Hammer_Curls': [0.28, 0.16],
    'Incline_Dumbbell_Curl': [0.2, 0.12], 'Preacher_Curl': [0.5, 0.3], 'Machine_Preacher_Curls': [0.55, 0.33], 'Standing_Biceps_Cable_Curl': [0.6, 0.36], 'x_cable-curl-bar': [0.6, 0.36], 'x_bayesian-cable-curl': [0.22, 0.13],
    'EZ-Bar_Skullcrusher': [0.5, 0.3], 'Triceps_Pushdown': [0.62, 0.38], 'Triceps_Pushdown_-_Rope_Attachment': [0.55, 0.34], 'Cable_Rope_Overhead_Triceps_Extension': [0.5, 0.31], 'x_overhead-cable-triceps-extension-bar': [0.55, 0.34], 'x_single-arm-overhead-cable-extension': [0.22, 0.13], 'x_single-arm-cuffed-cable-triceps-extension': [0.24, 0.14],
    'Side_Lateral_Raise': [0.16, 0.095], 'Seated_Side_Lateral_Raise': [0.15, 0.09], 'x_cable-lateral-raise': [0.14, 0.08], 'x_cuffed-cable-lateral-raise': [0.14, 0.08], 'x_machine-lateral-raise': [0.65, 0.42],
    'Face_Pull': [0.55, 0.35], 'Reverse_Machine_Flyes': [0.8, 0.5], 'Reverse_Flyes': [0.16, 0.1], 'x_cable-reverse-fly-crossed': [0.16, 0.1],
    'Butterfly': [1.0, 0.6], 'Dumbbell_Flyes': [0.28, 0.17], 'Incline_Dumbbell_Flyes': [0.26, 0.16], 'x_seated-cable-fly': [0.34, 0.2], 'Cable_Crossover': [0.34, 0.2],
    'Leg_Extensions': [1.15, 0.85], 'Seated_Leg_Curl': [0.85, 0.6], 'Lying_Leg_Curls': [0.7, 0.48], 'Standing_Calf_Raises': [1.9, 1.4], 'Seated_Calf_Raise': [1.05, 0.8], 'Calf_Press_On_The_Leg_Press_Machine': [2.4, 1.8], 'Smith_Machine_Calf_Raise': [1.7, 1.25],
    'Barbell_Shrug': [1.7, 1.1], 'Dumbbell_Shrug': [0.6, 0.38], 'Cable_Crunch': [0.95, 0.65], 'x_machine-crunch': [0.8, 0.52], 'Thigh_Adductor': [1.25, 1.1], 'Thigh_Abductor': [1.25, 1.15],
    'Seated_Palm-Up_Barbell_Wrist_Curl': [0.55, 0.32], 'Palms-Up_Barbell_Wrist_Curl_Over_A_Bench': [0.55, 0.32], 'Reverse_Barbell_Curl': [0.42, 0.25]
  };
  GT.PATTERNS = { hpush: 'Horizontal push', vpush: 'Overhead push', pull: 'Pull', squat: 'Squat', hinge: 'Hinge', sprint: 'Sprint' };
  GT.PATTERN_HINT = {
    hpush: ['Barbell_Bench_Press_-_Medium_Grip', 'Dumbbell_Bench_Press', 'Leverage_Chest_Press'],
    vpush: ['Standing_Military_Press', 'Dumbbell_Shoulder_Press', 'Machine_Shoulder_Military_Press'],
    pull: ['Pullups', 'Wide-Grip_Lat_Pulldown', 'Bent_Over_Barbell_Row'],
    squat: ['Barbell_Squat', 'Leg_Press', 'Hack_Squat'],
    hinge: ['Barbell_Deadlift', 'Romanian_Deadlift', 'Barbell_Hip_Thrust']
  };

  /* ---------- Levels (app convention) ---------- */
  GT.LEVELS = ['Beginner', 'Novice', 'Intermediate', 'Experienced', 'Veteran', 'Elite', 'Master', 'Legend'];
  /* x thresholds where levels 2-8 start, as a multiple of the standard above */
  GT.STRENGTH_STEPS = [0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0];
  /* 100 m sprint (or equivalent) in seconds where levels 2-8 start */
  GT.SPRINT_STEPS = { m: [16.5, 15, 13.8, 12.8, 11.9, 11.2, 10.6], f: [18.8, 17, 15.6, 14.4, 13.4, 12.6, 11.9] };

  /* VO2max percentiles 5,10,25,50,75,90,95 by decade from 20 (FRIEND registry, Kaminsky 2015, Mayo Clin Proc) */
  GT.VO2 = {
    m: [[29.0, 32.1, 40.1, 48.0, 55.2, 61.8, 66.3], [27.2, 30.2, 35.9, 42.4, 49.2, 56.5, 59.8], [24.2, 26.8, 31.9, 37.8, 45.0, 52.1, 55.6], [20.9, 22.8, 27.1, 32.6, 39.7, 45.6, 50.7], [17.4, 19.8, 23.7, 28.2, 34.5, 40.3, 43.0], [16.3, 17.1, 20.4, 24.4, 30.4, 36.6, 39.7]],
    f: [[21.7, 23.9, 30.5, 37.6, 44.7, 51.3, 56.0], [19.0, 20.9, 25.3, 30.2, 36.1, 41.4, 45.8], [17.0, 18.8, 22.1, 26.7, 32.4, 38.4, 41.7], [16.0, 17.3, 19.9, 23.4, 27.6, 32.0, 35.9], [13.4, 14.6, 17.2, 20.0, 23.8, 27.0, 29.4], [13.1, 13.6, 15.6, 18.3, 20.8, 23.1, 24.1]]
  };

  /* ---------- Cardio activities. met: fallback when no speed is given ---------- */
  GT.CARDIO = {
    run: { n: 'Outdoor run', f: ['km', 'min', 'hr'], met: 9.8 },
    treadmill: { n: 'Treadmill run', f: ['km', 'min', 'incline', 'hr'], met: 9.8 },
    incline: { n: 'Incline walk', f: ['kmh', 'incline', 'min', 'hr'], met: 6.5 },
    sprint: { n: 'Sprints', f: ['reps', 'm', 'best', 'min'], met: 12 },
    cooper: { n: 'Cooper test (12 min)', f: ['km', 'hr'], met: 11, fixedMin: 12 },
    cycle: { n: 'Road cycling', f: ['km', 'min', 'watts', 'hr'], met: 8 },
    bike: { n: 'Stationary bike', f: ['min', 'watts', 'km', 'hr'], met: 6.8 },
    row: { n: 'Rowing machine', f: ['m', 'min', 'hr'], met: 7 },
    stairs: { n: 'Stair climber', f: ['min', 'hr'], met: 9 },
    elliptical: { n: 'Elliptical', f: ['min', 'hr'], met: 5 },
    swim: { n: 'Swimming', f: ['m', 'min', 'hr'], met: 7 },
    rope: { n: 'Jump rope', f: ['min', 'hr'], met: 11 },
    walk: { n: 'Walk', f: ['km', 'min'], met: 3.5 },
    hike: { n: 'Hike', f: ['km', 'min'], met: 6 }
  };

  /* ---------- Evidence-based swaps ---------- */
  const OVERHEAD = 'Cable_Rope_Overhead_Triceps_Extension';
  GT.SWAPS = {
    'Triceps_Pushdown': [OVERHEAD, 'maeo23'], 'Triceps_Pushdown_-_Rope_Attachment': [OVERHEAD, 'maeo23'], 'Triceps_Pushdown_-_V-Bar_Attachment': [OVERHEAD, 'maeo23'],
    'Reverse_Grip_Triceps_Pushdown': [OVERHEAD, 'maeo23'], 'Cable_One_Arm_Tricep_Extension': ['x_single-arm-overhead-cable-extension', 'maeo23'], 'Tricep_Dumbbell_Kickback': [OVERHEAD, 'maeo23'],
    'Lying_Leg_Curls': ['Seated_Leg_Curl', 'maeo21'], 'Standing_Leg_Curl': ['Seated_Leg_Curl', 'maeo21'],
    'Seated_Calf_Raise': ['Standing_Calf_Raises', 'kino23'], 'Barbell_Seated_Calf_Raise': ['Standing_Calf_Raises', 'kino23'], 'Dumbbell_Seated_One-Leg_Calf_Raise': ['Standing_Calf_Raises', 'kino23']
  };
  GT.SWAP_WHY = {
    maeo23: 'In a 12-week within-person trial, overhead elbow extensions grew the triceps more than the same exercise with the arm at the side (about 20% vs 14%).',
    maeo21: 'In a 12-week within-person trial, seated leg curls grew the hamstrings more than lying curls, because the hip is flexed and the muscle works longer.',
    kino23: 'In a 12-week within-person trial, standing calf raises grew the gastrocnemius far more than seated ones (about 9-12% vs 1-2%).'
  };
  /* When no trial exists, the coach offers these picks in order. Reasoned from stability, loadability and stretch, not from a head-to-head trial. */
  GT.BEST = {
    chest: ['Incline_Dumbbell_Press', 'Leverage_Chest_Press', 'x_seated-cable-fly', 'Barbell_Bench_Press_-_Medium_Grip', 'Butterfly', 'x_weighted-dip'],
    frontdelt: ['Machine_Shoulder_Military_Press', 'Dumbbell_Shoulder_Press'],
    sidedelt: ['x_cable-lateral-raise', 'x_machine-lateral-raise', 'Side_Lateral_Raise'],
    reardelt: ['Reverse_Machine_Flyes', 'x_cable-reverse-fly-crossed', 'Face_Pull'],
    lats: ['Wide-Grip_Lat_Pulldown', 'Pullups', 'x_machine-pullover', 'x_lat-pulldown-neutral-grip'],
    upperback: ['x_machine-row-chest-supported', 'Lying_T-Bar_Row', 'Dumbbell_Incline_Row', 'Seated_Cable_Rows'],
    traps: ['Dumbbell_Shrug', 'Barbell_Shrug'], lowback: ['Hyperextensions_Back_Extensions', 'Stiff_Leg_Barbell_Good_Morning'],
    biceps: ['x_bayesian-cable-curl', 'Incline_Dumbbell_Curl', 'Machine_Preacher_Curls', 'EZ-Bar_Curl'],
    triceps: [OVERHEAD, 'EZ-Bar_Skullcrusher', 'x_single-arm-overhead-cable-extension'],
    forearms: ['Seated_Palm-Up_Barbell_Wrist_Curl', 'Reverse_Barbell_Curl', 'x_dead-hang'], abs: ['Cable_Crunch', 'x_machine-crunch', 'Hanging_Leg_Raise'],
    quads: ['Hack_Squat', 'Leg_Extensions', 'Barbell_Squat', 'Leg_Press', 'x_bulgarian-split-squat-dumbbell'], hams: ['Seated_Leg_Curl', 'Romanian_Deadlift', 'x_dumbbell-romanian-deadlift'],
    glutes: ['Barbell_Hip_Thrust', 'Romanian_Deadlift', 'x_bulgarian-split-squat-dumbbell'], calves: ['Standing_Calf_Raises', 'Calf_Press_On_The_Leg_Press_Machine'],
    adductors: ['Thigh_Adductor', 'Cable_Hip_Adduction'], abductors: ['Thigh_Abductor', 'x_cable-hip-abduction'], neck: ['x_neck-curl-plate', 'x_neck-extension-harness']
  };

  /* ---------- Studies ---------- */
  GT.REFS = {
    pelland: ['Pelland et al. Weekly volume and frequency, meta-regressions (preprint 2024, published 2026)', 'https://sportrxiv.org/index.php/server/preprint/view/460'],
    remmert: ['Remmert et al. Per-session volume, meta-regressions (preprint 2025)', 'https://sportrxiv.org/index.php/server/preprint/view/537'],
    bazvalle: ['Baz-Valle et al. 2022. Training volumes and hypertrophy, systematic review', 'https://pubmed.ncbi.nlm.nih.gov/35291645'],
    schoen17: ['Schoenfeld, Ogborn & Krieger 2017. Weekly volume dose-response', 'https://pubmed.ncbi.nlm.nih.gov/?term=Schoenfeld+Ogborn+Krieger+2017+dose-response+weekly+resistance+training+volume'],
    robinson: ['Robinson et al. 2024. Proximity to failure, meta-regressions', 'https://doi.org/10.1007/s40279-024-02069-2'],
    acsm: ['ACSM 2009. Progression models in resistance training', 'https://pubmed.ncbi.nlm.nih.gov/19204579/'],
    plotkin: ['Plotkin et al. 2022. More load or more reps, 8-week trial', 'https://peerj.com/articles/14142'],
    refalo: ['Refalo et al. 2024. Failure vs 1-2 reps in reserve', 'https://pubmed.ncbi.nlm.nih.gov/38393985/'],
    singer: ['Singer et al. 2024. Rest between sets and hypertrophy', 'https://pubmed.ncbi.nlm.nih.gov/39205815/'],
    maeo21: ['Maeo et al. 2021. Seated vs prone leg curl', 'https://pubmed.ncbi.nlm.nih.gov/33009197/'],
    maeo23: ['Maeo et al. 2023. Overhead vs neutral triceps extension', 'https://informahealthcare.com/doi/full/10.1080/17461391.2022.2100279'],
    kino23: ['Kinoshita et al. 2023. Standing vs seated calf raise', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10753835'],
    hoek: ['van den Hoek et al. 2024. Powerlifting norms from 809,986 entries', 'https://pubmed.ncbi.nlm.nih.gov/39060209/'],
    friend: ['Kaminsky et al. 2015. VO2max reference values (FRIEND registry)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4919021'],
    morton: ['Morton et al. 2018. Protein and muscle mass, meta-analysis', 'https://pubmed.ncbi.nlm.nih.gov/28698222/'],
    nunes: ['Nunes et al. 2022. Protein intake and lean mass, meta-analysis', 'https://pubmed.ncbi.nlm.nih.gov/35187864/'],
    aragon: ['Schoenfeld & Aragon 2018. Protein per meal', 'https://pubmed.ncbi.nlm.nih.gov/29497353/'],
    kerksick: ['Kerksick et al. 2018. ISSN supplement review', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6090881'],
    peeling: ['Peeling et al. 2018. Evidence-based supplements', 'https://pubmed.ncbi.nlm.nih.gov/29465269/'],
    hyprev: ['Supplements for muscle hypertrophy, 2025 review', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12655760/'],
    creatine: ['Kreider et al. 2017. ISSN position stand: creatine', 'https://pubmed.ncbi.nlm.nih.gov/28615996/'],
    crehair: ['Lak et al. 2025. Creatine and hair loss, 12-week RCT', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12020143/'],
    caffeine: ['Guest et al. 2021. ISSN position stand: caffeine', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7777221/'],
    betaala: ['Trexler et al. 2015. ISSN position stand: beta-alanine', 'https://pubmed.ncbi.nlm.nih.gov/26175657/'],
    citrulline: ['Vårvik et al. 2021. Citrulline malate, meta-analysis', 'https://pubmed.ncbi.nlm.nih.gov/34010809/'],
    ashwa: ['Ashwagandha, 2026 meta-analysis', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13199302/'],
    ashliver: ['Ashwagandha and liver injury, 2026 scoping review', 'https://pubmed.ncbi.nlm.nih.gov/42367407/'],
    vitd: ['Vitamin D3 and strength in athletes, 2024 meta-analysis', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11163122/'],
    usda: ['USDA FoodData Central', 'https://fdc.nal.usda.gov/'],
    off: ['Open Food Facts', 'https://world.openfoodfacts.org/']
  };
})();
