import type {
  BodyOrientation,
  DifficultyLevel,
  Exercise,
  GeneratedWorkout,
  MovementCategory,
  MovementPhaseSpec,
  NormalizedExercise,
} from '@/types';

interface ExerciseTemplate {
  animationKey: string | null;
  poseRuleKey: string | null;
  movementCategory: MovementCategory;
  bodyOrientation: BodyOrientation;
  isHold?: boolean;
  startingPosition: string;
  movementDirection: string;
  movementTempo: string;
  movementPhases: MovementPhaseSpec[];
  targetJoints: string[];
  targetJointAngles: Record<string, string>;
  alignmentRequirements: string[];
  safetyInstructions: string;
  cameraPositionInstructions: string;
  setupInstructions: string;
  commonMistakes: string[];
  coachingCues: string[];
  supportedPoseChecks: string[];
}

const TEMPLATES: Record<string, ExerciseTemplate> = {
  squat: {
    animationKey: 'squat',
    poseRuleKey: 'squat',
    movementCategory: 'squat',
    bodyOrientation: 'side',
    startingPosition: 'Stand tall with feet shoulder-width apart and toes slightly turned out.',
    movementDirection: 'Downward hip-and-knee bend, then drive upward to standing.',
    movementTempo: '2-1-1 (2s lower, 1s pause, 1s drive up)',
    movementPhases: [
      { name: 'Starting Position', cue: 'Stand tall, brace your core, weight balanced over mid-foot.' },
      { name: 'Lowering', cue: 'Push your hips back and bend your knees smoothly.' },
      { name: 'Bottom Depth', cue: 'Thighs near parallel, chest lifted, heels planted.' },
      { name: 'Drive Up', cue: 'Press through your heels to return to standing.' },
    ],
    targetJoints: ['hips', 'knees', 'ankles'],
    targetJointAngles: { kneeBottom: '80°-100°', torsoLean: '<45°' },
    alignmentRequirements: [
      'Keep your chest lifted and back neutral.',
      'Knees track in the direction of your toes.',
      'Keep both heels flat on the floor.',
    ],
    safetyInstructions: 'Stop if you feel sharp knee or lower-back pain. Reduce depth if mobility is limited.',
    cameraPositionInstructions: 'Place the camera at hip height, 6-8 feet away at a 45° or side angle so your full body is visible.',
    setupInstructions: 'Stand with feet shoulder-width apart, arms relaxed or extended forward for balance.',
    commonMistakes: ['Knees caving inward', 'Rounding the lower back', 'Heels lifting off the floor', 'Rushing the descent'],
    coachingCues: ['Keep your chest up.', 'Push your hips back.', 'Control the descent.', 'Drive through your heels.'],
    supportedPoseChecks: ['Knee flexion depth', 'Torso lean angle', 'Repetition counting'],
  },
  pushup: {
    animationKey: 'pushup',
    poseRuleKey: 'pushup',
    movementCategory: 'push',
    bodyOrientation: 'floor-side',
    startingPosition: 'High plank with hands slightly wider than shoulders and body in a straight line.',
    movementDirection: 'Lower chest toward the floor, then press back up.',
    movementTempo: '2-1-1 (2s lower, 1s pause, 1s press)',
    movementPhases: [
      { name: 'High Plank', cue: 'Hands under shoulders, core and glutes braced.' },
      { name: 'Lowering', cue: 'Bend elbows at ~45° and lower chest with control.' },
      { name: 'Bottom Hold', cue: 'Chest just above the floor, hips level.' },
      { name: 'Press Up', cue: 'Push the floor away until arms are extended.' },
    ],
    targetJoints: ['shoulders', 'elbows', 'hips'],
    targetJointAngles: { elbowBottom: '75°-95°', bodyLine: '165°-180°' },
    alignmentRequirements: [
      'Keep head, shoulders, hips, and ankles in one straight line.',
      'Avoid letting your hips sag or pike upward.',
    ],
    safetyInstructions: 'Drop to your knees or elevate your hands on a sturdy surface if your lower back sags.',
    cameraPositionInstructions: 'Place the camera low on the floor to your side, 6-8 feet away, showing head to ankles.',
    setupInstructions: 'Set hands slightly wider than shoulder-width, fingers spread, core tight.',
    commonMistakes: ['Sagging hips', 'Flaring elbows out to 90°', 'Half reps', 'Dropping the head'],
    coachingCues: ['Keep your hips in line with your body.', 'Lower your chest with control.', 'Press evenly through both hands.'],
    supportedPoseChecks: ['Elbow bend depth', 'Hip-shoulder-ankle alignment', 'Repetition counting'],
  },
  lunge: {
    animationKey: 'lunge',
    poseRuleKey: 'lunge',
    movementCategory: 'lunge',
    bodyOrientation: 'side',
    startingPosition: 'Stand tall with feet hip-width apart and hands on hips or at your sides.',
    movementDirection: 'Step one leg forward/back, lower both knees toward 90°, then push back up.',
    movementTempo: '2-1-1',
    movementPhases: [
      { name: 'Split Stance', cue: 'Step into a balanced stride with torso upright.' },
      { name: 'Lowering', cue: 'Lower your back knee gently toward the floor.' },
      { name: 'Bottom Position', cue: 'Both knees near 90°, front shin vertical.' },
      { name: 'Return', cue: 'Drive through your front heel to stand tall.' },
    ],
    targetJoints: ['hips', 'knees', 'ankles'],
    targetJointAngles: { frontKnee: '85°-100°', backKnee: '85°-105°' },
    alignmentRequirements: [
      'Keep torso upright and core engaged.',
      'Front knee tracks over mid-foot without collapsing inward.',
    ],
    safetyInstructions: 'Hold a chair or wall for balance if needed. Avoid slamming the back knee into the floor.',
    cameraPositionInstructions: 'Position the camera to your side, 6-8 feet away, capturing your full body.',
    setupInstructions: 'Stand with feet hip-width apart; take a comfortable stride.',
    commonMistakes: ['Leaning too far forward', 'Front knee shooting past toes with heel lift', 'Narrow tightrope stance'],
    coachingCues: ['Keep your torso tall.', 'Lower straight down.', 'Push through your front heel.'],
    supportedPoseChecks: ['Front knee flexion', 'Torso uprightness', 'Repetition counting'],
  },
  plank: {
    animationKey: 'plank',
    poseRuleKey: 'plank',
    movementCategory: 'isometric',
    bodyOrientation: 'floor-side',
    isHold: true,
    startingPosition: 'Forearms or hands on the mat, elbows under shoulders, legs extended behind you.',
    movementDirection: 'Isometric hold — maintain a rigid straight line from head to heels.',
    movementTempo: 'Steady breathing hold',
    movementPhases: [
      { name: 'Set Alignment', cue: 'Elbows under shoulders, brace core and glutes.' },
      { name: 'Isometric Hold', cue: 'Breathe steadily while holding a straight body line.' },
    ],
    targetJoints: ['shoulders', 'hips', 'spine'],
    targetJointAngles: { bodyLine: '165°-180°' },
    alignmentRequirements: [
      'Maintain a straight line from shoulders through hips to ankles.',
      'Keep neck neutral, gazing slightly ahead of your hands.',
    ],
    safetyInstructions: 'Stop or drop to knees if you feel lower-back strain.',
    cameraPositionInstructions: 'Place the camera low and to your side so your full body from head to feet is in frame.',
    setupInstructions: 'Use a yoga mat; stack elbows directly beneath shoulders.',
    commonMistakes: ['Hips sagging toward the floor', 'Hips piked too high', 'Holding breath'],
    coachingCues: ['Brace your core.', 'Keep your hips level with your shoulders.', 'Breathe steadily.'],
    supportedPoseChecks: ['Body line alignment', 'Hip sag/pike detection', 'Hold duration tracking'],
  },
  sideplank: {
    animationKey: 'sideplank',
    poseRuleKey: 'sideplank',
    movementCategory: 'isometric',
    bodyOrientation: 'floor-front',
    isHold: true,
    startingPosition: 'Lie on your side with forearm under shoulder and feet stacked or staggered.',
    movementDirection: 'Lift hips off the mat and hold a straight lateral line.',
    movementTempo: 'Steady breathing hold',
    movementPhases: [
      { name: 'Setup', cue: 'Elbow directly under shoulder, top hand on hip.' },
      { name: 'Lift & Hold', cue: 'Drive hips up into a straight diagonal line.' },
    ],
    targetJoints: ['shoulders', 'hips', 'obliques'],
    targetJointAngles: { bodyLine: '165°-180°' },
    alignmentRequirements: [
      'Keep hips lifted—do not let the bottom hip drop.',
      'Stack shoulders and hips vertically.',
    ],
    safetyInstructions: 'Bend the bottom knee for a modified side plank if shoulder or hip pressure feels too intense.',
    cameraPositionInstructions: 'Face the camera directly from 6-7 feet away at floor level.',
    setupInstructions: 'Place forearm perpendicular to body on a mat.',
    commonMistakes: ['Dropping the hips', 'Rolling torso forward', 'Shrugging the supporting shoulder'],
    coachingCues: ['Lift your hips high.', 'Keep your shoulder away from your ear.', 'Hold steady.'],
    supportedPoseChecks: ['Lateral body alignment', 'Hold duration tracking'],
  },
  jumpingjack: {
    animationKey: 'jumpingjack',
    poseRuleKey: 'jumpingjack',
    movementCategory: 'cardio',
    bodyOrientation: 'front',
    startingPosition: 'Stand tall with feet together and arms at your sides.',
    movementDirection: 'Jump feet wide while raising arms overhead, then return to start.',
    movementTempo: 'Rhythmic 1-1',
    movementPhases: [
      { name: 'Closed Stance', cue: 'Feet together, arms by your sides.' },
      { name: 'Open Star', cue: 'Jump feet wide and sweep arms overhead.' },
      { name: 'Return', cue: 'Land softly on balls of feet back to start.' },
    ],
    targetJoints: ['shoulders', 'hips', 'knees'],
    targetJointAngles: { armRaise: '140°-180° overhead' },
    alignmentRequirements: [
      'Land softly with slight knee bend.',
      'Raise arms fully overhead without shrugging.',
    ],
    safetyInstructions: 'Step side-to-side (low-impact jacks) if jumping bothers your knees or ankles.',
    cameraPositionInstructions: 'Face the camera straight on, 7-9 feet back so raised hands and feet stay inside the frame.',
    setupInstructions: 'Clear space around you; wear supportive footwear or use a mat.',
    commonMistakes: ['Landing with locked knees', 'Half arm raises', 'Holding breath'],
    coachingCues: ['Land softly on your feet.', 'Reach arms all the way up.', 'Keep a steady rhythm.'],
    supportedPoseChecks: ['Arm abduction height', 'Stance width', 'Repetition counting'],
  },
  highknees: {
    animationKey: 'highknees',
    poseRuleKey: 'highknees',
    movementCategory: 'cardio',
    bodyOrientation: 'front',
    startingPosition: 'Stand tall with feet hip-width apart and elbows bent at 90°.',
    movementDirection: 'Alternatingly drive each knee up to hip height while pumping arms.',
    movementTempo: 'Brisk alternating rhythm',
    movementPhases: [
      { name: 'Left Drive', cue: 'Drive left knee up toward hip height, stay tall.' },
      { name: 'Right Drive', cue: 'Switch quickly and drive right knee up.' },
    ],
    targetJoints: ['hips', 'knees', 'ankles'],
    targetJointAngles: { hipFlexion: '80°-100° at peak' },
    alignmentRequirements: [
      'Keep torso upright—do not lean back to lift knees.',
      'Land softly on the balls of your feet.',
    ],
    safetyInstructions: 'Convert to a controlled standing march if impact feels uncomfortable.',
    cameraPositionInstructions: 'Stand 6-8 feet back facing the camera or at a slight angle with full body visible.',
    setupInstructions: 'Stand tall with core engaged and elbows bent.',
    commonMistakes: ['Leaning backward', 'Low knee height', 'Heavy heel landings'],
    coachingCues: ['Drive your knees up to hip level.', 'Stay light on your feet.', 'Keep your chest tall.'],
    supportedPoseChecks: ['Knee lift height', 'Repetition counting'],
  },
  glutebridge: {
    animationKey: 'glutebridge',
    poseRuleKey: 'glutebridge',
    movementCategory: 'hinge',
    bodyOrientation: 'floor-side',
    startingPosition: 'Lie on your back with knees bent, feet flat hip-width apart, arms at sides.',
    movementDirection: 'Drive through heels to lift hips until shoulders-hips-knees align, then lower.',
    movementTempo: '1-2-2 (1s lift, 2s squeeze, 2s lower)',
    movementPhases: [
      { name: 'Floor Setup', cue: 'Back flat, heels close enough to touch lightly.' },
      { name: 'Bridge Up', cue: 'Squeeze glutes and lift hips toward the ceiling.' },
      { name: 'Top Squeeze', cue: 'Straight line from shoulders to knees.' },
      { name: 'Lower', cue: 'Lower hips slowly without arching your back.' },
    ],
    targetJoints: ['hips', 'glutes', 'knees'],
    targetJointAngles: { hipExtension: '165°-180° at top' },
    alignmentRequirements: [
      'Do not hyperextend your lower back at the top.',
      'Keep knees tracking straight ahead.',
    ],
    safetyInstructions: 'Avoid pushing into your neck; keep weight on your shoulder blades and heels.',
    cameraPositionInstructions: 'Place camera to your side at floor level, 6-7 feet away.',
    setupInstructions: 'Lie on a yoga mat with knees bent and feet flat.',
    commonMistakes: ['Overarching the lower back', 'Pushing through toes instead of heels', 'Rushing the top hold'],
    coachingCues: ['Squeeze your glutes at the top.', 'Press through your heels.', 'Lower with control.'],
    supportedPoseChecks: ['Hip extension height', 'Repetition counting'],
  },
  shoulderpress: {
    animationKey: 'shoulderpress',
    poseRuleKey: 'shoulderpress',
    movementCategory: 'push',
    bodyOrientation: 'front',
    startingPosition: 'Stand tall with hands at shoulder height, elbows bent.',
    movementDirection: 'Press arms straight overhead, then lower back to shoulder level.',
    movementTempo: '2-0-1',
    movementPhases: [
      { name: 'Rack Position', cue: 'Hands at shoulder height, ribs down, core braced.' },
      { name: 'Press Overhead', cue: 'Extend arms smoothly overhead.' },
      { name: 'Lower', cue: 'Bring elbows back down with control.' },
    ],
    targetJoints: ['shoulders', 'elbows'],
    targetJointAngles: { elbowTop: '165°-180°' },
    alignmentRequirements: [
      'Keep ribs tucked and avoid arching your lower back.',
      'Press both arms evenly.',
    ],
    safetyInstructions: 'Use light weights or bodyweight only if you have shoulder stiffness.',
    cameraPositionInstructions: 'Face the camera straight on, 6-8 feet back so overhead arms stay in frame.',
    setupInstructions: 'Stand with feet hip-width apart and core engaged.',
    commonMistakes: ['Arching the lower back', 'Shrugging shoulders toward ears', 'Uneven arm lockout'],
    coachingCues: ['Brace your core.', 'Press straight overhead.', 'Keep your shoulders away from your ears.'],
    supportedPoseChecks: ['Overhead elbow extension', 'Arm symmetry', 'Repetition counting'],
  },
  bicepcurl: {
    animationKey: 'bicepcurl',
    poseRuleKey: 'bicepcurl',
    movementCategory: 'isolation',
    bodyOrientation: 'side',
    startingPosition: 'Stand tall with arms extended at your sides, elbows tucked close to torso.',
    movementDirection: 'Bend elbows to curl hands toward shoulders, then lower slowly.',
    movementTempo: '1-1-2',
    movementPhases: [
      { name: 'Extended', cue: 'Arms long at your sides, elbows pinned.' },
      { name: 'Curl Up', cue: 'Flex elbows without swinging your torso.' },
      { name: 'Lower', cue: 'Control the descent all the way down.' },
    ],
    targetJoints: ['elbows', 'shoulders'],
    targetJointAngles: { elbowPeak: '35°-55°', elbowBottom: '155°-175°' },
    alignmentRequirements: [
      'Keep upper arms steady at your sides.',
      'Avoid swinging your hips or leaning back.',
    ],
    safetyInstructions: 'Use a manageable weight (dumbbells or water bottles) that allows strict form.',
    cameraPositionInstructions: 'Stand at a side or 45° angle, 5-7 feet from the camera.',
    setupInstructions: 'Hold weights or clench fists lightly at your sides.',
    commonMistakes: ['Swinging elbows forward', 'Using torso momentum', 'Partial extension at bottom'],
    coachingCues: ['Keep your elbows pinned to your sides.', 'Control the lowering phase.', 'Squeeze at the top.'],
    supportedPoseChecks: ['Elbow flexion range', 'Upper-arm stability', 'Repetition counting'],
  },
  mountainclimber: {
    animationKey: 'mountainclimber',
    poseRuleKey: null,
    movementCategory: 'cardio',
    bodyOrientation: 'floor-side',
    startingPosition: 'Start in a strong high plank with hands under shoulders.',
    movementDirection: 'Alternatingly drive knees toward chest while keeping hips level.',
    movementTempo: 'Controlled brisk pace',
    movementPhases: [
      { name: 'High Plank', cue: 'Hands stacked under shoulders, core tight.' },
      { name: 'Knee Drive', cue: 'Drive one knee toward chest without bouncing hips.' },
      { name: 'Switch', cue: 'Return foot and drive the opposite knee.' },
    ],
    targetJoints: ['hips', 'knees', 'shoulders', 'core'],
    targetJointAngles: { torsoLine: '165°-180°' },
    alignmentRequirements: ['Keep shoulders over wrists.', 'Avoid bouncing hips high.'],
    safetyInstructions: 'Slow down the pace or elevate hands on a sturdy chair if wrists or back feel strained.',
    cameraPositionInstructions: 'Place camera to your side at floor level.',
    setupInstructions: 'Set up on a non-slip mat in a high plank.',
    commonMistakes: ['Piking hips upward', 'Hands drifting ahead of shoulders', 'Holding breath'],
    coachingCues: ['Keep your hips low and steady.', 'Drive knees toward your chest.', 'Keep shoulders over wrists.'],
    supportedPoseChecks: [],
  },
  crunch: {
    animationKey: 'crunch',
    poseRuleKey: 'crunch',
    movementCategory: 'core',
    bodyOrientation: 'floor-side',
    startingPosition: 'Lie on your back with knees bent, feet flat, fingertips lightly behind ears.',
    movementDirection: 'Curl shoulder blades off the mat toward knees, then lower with control.',
    movementTempo: '1-1-2',
    movementPhases: [
      { name: 'Supine Setup', cue: 'Lower back gently pressed into mat, chin neutral.' },
      { name: 'Curl Up', cue: 'Exhale and lift shoulder blades using your abs.' },
      { name: 'Lower', cue: 'Lower back down smoothly without dropping.' },
    ],
    targetJoints: ['spine', 'hips'],
    targetJointAngles: { trunkLift: '30°-45°' },
    alignmentRequirements: ['Do not pull on your neck.', 'Keep space between chin and chest.'],
    safetyInstructions: 'Stop if you feel neck strain; keep hands across your chest instead of behind your head.',
    cameraPositionInstructions: 'Place camera to your side at floor level, 5-7 feet away.',
    setupInstructions: 'Lie on a yoga mat with knees bent.',
    commonMistakes: ['Pulling on the neck', 'Using momentum', 'Holding breath'],
    coachingCues: ['Lift with your core, not your neck.', 'Exhale as you crunch up.', 'Lower slowly.'],
    supportedPoseChecks: ['Torso lift angle', 'Repetition counting'],
  },
  wallsit: {
    animationKey: 'wallsit',
    poseRuleKey: 'wallsit',
    movementCategory: 'isometric',
    bodyOrientation: 'side',
    isHold: true,
    startingPosition: 'Slide your back down a flat wall until thighs are parallel to the floor.',
    movementDirection: 'Isometric hold — press back into the wall and hold 90° knees.',
    movementTempo: 'Steady breathing hold',
    movementPhases: [
      { name: 'Wall Setup', cue: 'Back flat against wall, feet shoulder-width apart.' },
      { name: 'Isometric Hold', cue: 'Hold knees near 90° and breathe steadily.' },
    ],
    targetJoints: ['knees', 'hips', 'quadriceps'],
    targetJointAngles: { knee: '85°-100°' },
    alignmentRequirements: ['Keep knees stacked over ankles.', 'Press lower and upper back into the wall.'],
    safetyInstructions: 'Slide higher up the wall if you feel knee discomfort.',
    cameraPositionInstructions: 'Place camera to your side, 6-8 feet away, showing wall contact and knees.',
    setupInstructions: 'Find a clear, sturdy wall and wear non-slip shoes or stand on a mat.',
    commonMistakes: ['Knees drifting past toes', 'Resting hands on thighs', 'Hips above or well below knee line'],
    coachingCues: ['Keep your back flat against the wall.', 'Hold at 90 degrees.', 'Breathe steadily.'],
    supportedPoseChecks: ['Knee hold angle', 'Hold duration tracking'],
  },
  calfraise: {
    animationKey: 'calfraise',
    poseRuleKey: 'calfraise',
    movementCategory: 'isolation',
    bodyOrientation: 'side',
    startingPosition: 'Stand tall with feet hip-width apart, lightly touching a wall or chair if needed.',
    movementDirection: 'Rise onto the balls of your feet, pause, then lower heels slowly.',
    movementTempo: '1-1-2',
    movementPhases: [
      { name: 'Flat Foot', cue: 'Stand tall with weight evenly on both feet.' },
      { name: 'Heel Lift', cue: 'Press through the balls of your feet to lift heels high.' },
      { name: 'Lower', cue: 'Lower heels slowly with control.' },
    ],
    targetJoints: ['ankles', 'calves'],
    targetJointAngles: { ankleExtension: 'Full comfortable plantarflexion' },
    alignmentRequirements: ['Keep knees straight (not locked) and ankles aligned.', 'Avoid rolling ankles outward.'],
    safetyInstructions: 'Use a wall or chair for balance.',
    cameraPositionInstructions: 'Place camera to your side so feet and ankles are clearly visible.',
    setupInstructions: 'Stand on a flat surface near a support if needed.',
    commonMistakes: ['Bouncing quickly', 'Rolling onto outer edges of feet', 'Bending knees'],
    coachingCues: ['Pause at the top.', 'Lower your heels slowly.', 'Stay tall.'],
    supportedPoseChecks: ['Heel elevation', 'Repetition counting'],
  },
  burpee: {
    animationKey: 'burpee',
    poseRuleKey: null,
    movementCategory: 'cardio',
    bodyOrientation: 'side',
    startingPosition: 'Stand tall with feet shoulder-width apart.',
    movementDirection: 'Squat down, step or jump back to plank, return feet, and stand/jump up.',
    movementTempo: 'Controlled athletic pace',
    movementPhases: [
      { name: 'Squat Down', cue: 'Hinge and place hands firmly on the floor.' },
      { name: 'Plank', cue: 'Step or jump feet back into a strong plank.' },
      { name: 'Return & Rise', cue: 'Bring feet forward and stand tall or hop.' },
    ],
    targetJoints: ['full body', 'hips', 'shoulders', 'knees'],
    targetJointAngles: { plankLine: '165°-180°' },
    alignmentRequirements: ['Brace core in the plank phase.', 'Land softly when standing or jumping.'],
    safetyInstructions: 'Step back one foot at a time instead of jumping for a low-impact variation.',
    cameraPositionInstructions: 'Place camera to your side, 7-9 feet away.',
    setupInstructions: 'Clear at least a mat-length of space behind you.',
    commonMistakes: ['Sagging hips in plank', 'Slamming feet down', 'Skipping full hip extension at top'],
    coachingCues: ['Brace your core in the plank.', 'Move at a steady, controlled pace.', 'Stand tall at the top.'],
    supportedPoseChecks: [],
  },
  tricepsextension: {
    animationKey: 'tricepsextension',
    poseRuleKey: null,
    movementCategory: 'isolation',
    bodyOrientation: 'side',
    startingPosition: 'Stand or sit tall with arms raised overhead and elbows bent behind head.',
    movementDirection: 'Extend forearms straight upward while keeping upper arms still, then lower.',
    movementTempo: '1-1-2',
    movementPhases: [
      { name: 'Flexed Overhead', cue: 'Upper arms close to ears, elbows pointed up.' },
      { name: 'Extend', cue: 'Straighten elbows smoothly overhead.' },
      { name: 'Lower', cue: 'Bend elbows slowly back behind head.' },
    ],
    targetJoints: ['elbows', 'shoulders'],
    targetJointAngles: { elbowTop: '165°-180°' },
    alignmentRequirements: ['Keep elbows pointing forward/upward, not flaring wide.', 'Keep ribs down.'],
    safetyInstructions: 'Keep weight light and stop if elbows or shoulders feel pinched.',
    cameraPositionInstructions: 'Stand at a side or 45° angle, 6-7 feet away.',
    setupInstructions: 'Brace core and keep neck neutral.',
    commonMistakes: ['Flaring elbows wide', 'Arching lower back', 'Moving upper arms'],
    coachingCues: ['Keep your elbows tucked in.', 'Extend smoothly.', 'Lower with control.'],
    supportedPoseChecks: [],
  },
  legraise: {
    animationKey: 'legraise',
    poseRuleKey: 'legraise',
    movementCategory: 'core',
    bodyOrientation: 'floor-side',
    startingPosition: 'Lie flat on your back with legs extended and hands under hips for support.',
    movementDirection: 'Lift straight legs toward 90°, then lower slowly without arching your back.',
    movementTempo: '1-1-2',
    movementPhases: [
      { name: 'Starting Hover', cue: 'Press lower back gently into the mat.' },
      { name: 'Lift Legs', cue: 'Raise straight legs up toward vertical.' },
      { name: 'Lower Slowly', cue: 'Lower legs only as far as your lower back stays flat.' },
    ],
    targetJoints: ['hips', 'core'],
    targetJointAngles: { hipTop: '80°-95°' },
    alignmentRequirements: ['Keep lower back pressed against the mat.', 'Avoid swinging legs with momentum.'],
    safetyInstructions: 'Bend knees slightly or stop higher from the floor if your lower back lifts.',
    cameraPositionInstructions: 'Place camera to your side at floor level, 6-8 feet away.',
    setupInstructions: 'Lie on a yoga mat; tuck hands lightly under glutes if helpful.',
    commonMistakes: ['Lower back arching off the floor', 'Dropping legs too fast', 'Holding breath'],
    coachingCues: ['Keep your lower back pressed down.', 'Lower your legs slowly.', 'Exhale as you lift.'],
    supportedPoseChecks: ['Leg elevation angle', 'Repetition counting'],
  },
  necktilt: {
    animationKey: 'necktilt',
    poseRuleKey: 'necktilt',
    movementCategory: 'mobility',
    bodyOrientation: 'front',
    isHold: true,
    startingPosition: 'Sit or stand tall with shoulders relaxed and gaze straight ahead.',
    movementDirection: 'Gently tilt ear toward shoulder, pause, return to center, and alternate.',
    movementTempo: 'Slow mindful mobility',
    movementPhases: [
      { name: 'Neutral Center', cue: 'Relax both shoulders down away from ears.' },
      { name: 'Gentle Tilt', cue: 'Tilt ear toward shoulder without lifting the opposite shoulder.' },
    ],
    targetJoints: ['neck', 'shoulders'],
    targetJointAngles: { headTilt: '15°-25°' },
    alignmentRequirements: ['Keep both shoulders level and relaxed.', 'Move slowly without forcing range.'],
    safetyInstructions: 'Never force a neck stretch or roll your head backward rapidly.',
    cameraPositionInstructions: 'Face the camera straight on at chest-to-head height, 3-5 feet away.',
    setupInstructions: 'Stand or sit tall with arms relaxed at your sides.',
    commonMistakes: ['Lifting the opposite shoulder', 'Tilting too fast', 'Turning chin instead of lateral tilt'],
    coachingCues: ['Keep your shoulders level and relaxed.', 'Move gently.', 'Breathe slowly.'],
    supportedPoseChecks: ['Head lateral tilt', 'Shoulder level check'],
  },
  stretch: {
    animationKey: 'stretch',
    poseRuleKey: 'standingstretch',
    movementCategory: 'mobility',
    bodyOrientation: 'front',
    isHold: true,
    startingPosition: 'Stand tall with feet hip-width apart and shoulders relaxed.',
    movementDirection: 'Reach arms gently overhead and side-to-side with slow breathing.',
    movementTempo: 'Slow mindful breathing',
    movementPhases: [
      { name: 'Inhale Reach', cue: 'Reach arms overhead and lengthen your spine.' },
      { name: 'Exhale Release', cue: 'Lower arms slowly and relax your shoulders.' },
    ],
    targetJoints: ['shoulders', 'spine', 'hips'],
    targetJointAngles: {},
    alignmentRequirements: ['Move smoothly within a pain-free range.'],
    safetyInstructions: 'Never bounce or force a stretch.',
    cameraPositionInstructions: 'Face the camera 5-7 feet away.',
    setupInstructions: 'Stand comfortably with space to raise your arms.',
    commonMistakes: ['Bouncing', 'Holding breath'],
    coachingCues: ['Breathe deeply.', 'Move within a comfortable range.'],
    supportedPoseChecks: [
      'Overhead arm reach detection',
      'Arm symmetry check',
      'Standing posture tracking',
      'Repetition counting',
    ],
  },
  catcow: {
    animationKey: 'catcow',
    poseRuleKey: 'catcow',
    movementCategory: 'mobility',
    bodyOrientation: 'floor-side',
    startingPosition: 'Begin on hands and knees in a neutral tabletop position.',
    movementDirection: 'Alternate smoothly between spine flexion (Cat) and gentle extension (Cow).',
    movementTempo: 'Slow breath-synced flow',
    movementPhases: [
      { name: 'Tabletop', cue: 'Wrists under shoulders, knees under hips.' },
      { name: 'Cat (Flexion)', cue: 'Exhale and round your spine gently toward the ceiling.' },
      { name: 'Cow (Extension)', cue: 'Inhale, soften belly, and lift your chest gently.' },
    ],
    targetJoints: ['spine', 'shoulders', 'hips'],
    targetJointAngles: { spineCurve: 'Gentle flexion/extension' },
    alignmentRequirements: ['Keep elbows soft, not locked.', 'Move smoothly with your breath.'],
    safetyInstructions: 'Keep neck relaxed and avoid forcing extreme lower-back arching.',
    cameraPositionInstructions: 'Place camera low to your side at floor level, 5-7 feet away.',
    setupInstructions: 'Use a yoga mat on hands and knees.',
    commonMistakes: ['Rushing transitions', 'Shrugging shoulders toward ears'],
    coachingCues: ['Flow smoothly with your breath.', 'Round gently on exhale.'],
    supportedPoseChecks: ['Spine flexion/extension phase', 'Transition counting'],
  },
  catpose: {
    animationKey: 'catpose',
    poseRuleKey: 'catcow',
    movementCategory: 'mobility',
    bodyOrientation: 'floor-side',
    isHold: true,
    startingPosition: 'Begin on hands and knees in tabletop.',
    movementDirection: 'Round your spine upward into Cat Pose and hold while breathing.',
    movementTempo: 'Slow mindful hold',
    movementPhases: [
      { name: 'Tabletop', cue: 'Hands under shoulders, knees under hips.' },
      { name: 'Cat Flexion', cue: 'Exhale and round upper back gently.' },
    ],
    targetJoints: ['spine', 'shoulders'],
    targetJointAngles: {},
    alignmentRequirements: ['Keep shoulders relaxed away from ears.'],
    safetyInstructions: 'Avoid straining your neck.',
    cameraPositionInstructions: 'Place camera low to your side at floor level.',
    setupInstructions: 'Use a mat on hands and knees.',
    commonMistakes: ['Holding breath', 'Locking elbows'],
    coachingCues: ['Breathe into your upper back.', 'Keep elbows soft.'],
    supportedPoseChecks: ['Cat flexion posture', 'Hold duration'],
  },
  cowpose: {
    animationKey: 'cowpose',
    poseRuleKey: 'catcow',
    movementCategory: 'mobility',
    bodyOrientation: 'floor-side',
    isHold: true,
    startingPosition: 'Begin on hands and knees in tabletop.',
    movementDirection: 'Gently lift chest and tailbone into Cow Pose.',
    movementTempo: 'Slow mindful hold',
    movementPhases: [
      { name: 'Tabletop', cue: 'Hands under shoulders, knees under hips.' },
      { name: 'Cow Extension', cue: 'Inhale and lift chest gently.' },
    ],
    targetJoints: ['spine', 'shoulders'],
    targetJointAngles: {},
    alignmentRequirements: ['Avoid pinching your lower back.'],
    safetyInstructions: 'Keep extension gentle and pain-free.',
    cameraPositionInstructions: 'Place camera low to your side at floor level.',
    setupInstructions: 'Use a mat on hands and knees.',
    commonMistakes: ['Over-arching lower back', 'Looking too far up'],
    coachingCues: ['Lift your chest gently.', 'Keep neck long.'],
    supportedPoseChecks: ['Cow extension posture', 'Hold duration'],
  },
  downwarddog: {
    animationKey: 'downwarddog',
    poseRuleKey: 'downwarddog',
    movementCategory: 'mobility',
    bodyOrientation: 'floor-side',
    isHold: true,
    startingPosition: 'From hands and knees, press hips up and back into an inverted V.',
    movementDirection: 'Isometric hold — lengthen spine and press evenly through palms.',
    movementTempo: 'Steady breathing hold',
    movementPhases: [
      { name: 'Inverted V Hold', cue: 'Press hips high, bend knees slightly if needed.' },
    ],
    targetJoints: ['shoulders', 'spine', 'hips', 'hamstrings'],
    targetJointAngles: { hipPike: '75°-105°' },
    alignmentRequirements: ['Keep spine long rather than forcing heels down.'],
    safetyInstructions: 'Bend knees generously if hamstrings or lower back feel tight.',
    cameraPositionInstructions: 'Place camera low to your side, 6-8 feet away.',
    setupInstructions: 'Spread fingers wide on a non-slip mat.',
    commonMistakes: ['Rounding upper back', 'Shrugging shoulders'],
    coachingCues: ['Lengthen your spine.', 'Soften your knees if needed.'],
    supportedPoseChecks: ['Inverted-V hip elevation', 'Hold duration tracking'],
  },
  childspose: {
    animationKey: 'childspose',
    poseRuleKey: 'childspose',
    movementCategory: 'mobility',
    bodyOrientation: 'floor-side',
    isHold: true,
    startingPosition: 'Kneel on the mat, sit hips back toward heels, and reach arms forward.',
    movementDirection: 'Restorative floor hold with slow deep breathing.',
    movementTempo: 'Slow restorative breathing',
    movementPhases: [
      { name: 'Restorative Hold', cue: 'Sink hips toward heels and relax your forehead.' },
    ],
    targetJoints: ['hips', 'shoulders', 'spine'],
    targetJointAngles: {},
    alignmentRequirements: ['Keep shoulders relaxed and breathing slow.'],
    safetyInstructions: 'Place a cushion under hips or knees if knee flexion feels uncomfortable.',
    cameraPositionInstructions: 'Place camera low to your side, 5-7 feet away.',
    setupInstructions: 'Kneel comfortably on a yoga mat.',
    commonMistakes: ['Tensing shoulders', 'Holding breath'],
    coachingCues: ['Relax your hips toward your heels.', 'Breathe deeply.'],
    supportedPoseChecks: ['Hip-to-heel fold', 'Hold duration tracking'],
  },
  birddog: {
    animationKey: 'birddog',
    poseRuleKey: 'birddog',
    movementCategory: 'balance',
    bodyOrientation: 'floor-side',
    startingPosition: 'Start on hands and knees with core braced and spine neutral.',
    movementDirection: 'Extend opposite arm and leg straight out, pause, then return smoothly.',
    movementTempo: '2-2-2 controlled balance',
    movementPhases: [
      { name: 'Tabletop', cue: 'Brace core, keep hips level.' },
      { name: 'Extend & Balance', cue: 'Reach opposite arm and leg without arching back.' },
      { name: 'Return', cue: 'Lower smoothly and switch sides.' },
    ],
    targetJoints: ['core', 'shoulders', 'hips'],
    targetJointAngles: { bodyLine: '160°-180°' },
    alignmentRequirements: ['Keep hips level without twisting.', 'Avoid arching your lower back.'],
    safetyInstructions: 'Lift arm or leg lower if you feel lower-back strain.',
    cameraPositionInstructions: 'Place camera low to your side, 6-8 feet away.',
    setupInstructions: 'Kneel on a mat with wrists under shoulders.',
    commonMistakes: ['Arching lower back', 'Rotating hips open', 'Rushing'],
    coachingCues: ['Keep your spine neutral.', 'Reach long, not high.'],
    supportedPoseChecks: ['Torso stability', 'Limb extension'],
  },
  hiphinge: {
    animationKey: 'hiphinge',
    poseRuleKey: null,
    movementCategory: 'hinge',
    bodyOrientation: 'side',
    startingPosition: 'Stand tall with feet hip-width apart and knees softly bent.',
    movementDirection: 'Push hips straight back while keeping your spine flat, then stand tall.',
    movementTempo: '2-1-1',
    movementPhases: [
      { name: 'Standing', cue: 'Brace core, soften knees.' },
      { name: 'Hinge Back', cue: 'Push hips back with a flat back.' },
      { name: 'Stand Tall', cue: 'Squeeze glutes to return.' },
    ],
    targetJoints: ['hips', 'hamstrings', 'spine'],
    targetJointAngles: {},
    alignmentRequirements: ['Keep spine flat and chest proud.'],
    safetyInstructions: 'Stop before your lower back rounds.',
    cameraPositionInstructions: 'Stand sideways to the camera, 6-8 feet away.',
    setupInstructions: 'Stand with feet hip-width apart.',
    commonMistakes: ['Rounding the lower back', 'Squatting instead of hinging'],
    coachingCues: ['Push your hips back.', 'Keep your back flat.'],
    supportedPoseChecks: [],
  },
  sidebend: {
    animationKey: 'sidebend',
    poseRuleKey: null,
    movementCategory: 'mobility',
    bodyOrientation: 'front',
    isHold: true,
    startingPosition: 'Stand tall with feet hip-width apart.',
    movementDirection: 'Reach one arm overhead and bend gently to the opposite side.',
    movementTempo: 'Slow mindful breathing',
    movementPhases: [
      { name: 'Center', cue: 'Stand tall, ribs stacked over hips.' },
      { name: 'Side Reach', cue: 'Lengthen and bend gently to the side.' },
    ],
    targetJoints: ['spine', 'shoulders'],
    targetJointAngles: {},
    alignmentRequirements: ['Avoid leaning forward or twisting.'],
    safetyInstructions: 'Move gently within a pain-free range.',
    cameraPositionInstructions: 'Face the camera straight on, 5-7 feet away.',
    setupInstructions: 'Stand comfortably with space overhead.',
    commonMistakes: ['Collapsing chest forward'],
    coachingCues: ['Lengthen up before bending.', 'Breathe steadily.'],
    supportedPoseChecks: [],
  },
  armcircles: {
    animationKey: 'armcircles',
    poseRuleKey: null,
    movementCategory: 'mobility',
    bodyOrientation: 'front',
    startingPosition: 'Stand tall with arms extended out to shoulder height.',
    movementDirection: 'Draw smooth controlled circles with both arms.',
    movementTempo: 'Smooth continuous flow',
    movementPhases: [
      { name: 'T-Position', cue: 'Arms out at shoulder height.' },
      { name: 'Circle', cue: 'Draw smooth circles without shrugging.' },
    ],
    targetJoints: ['shoulders'],
    targetJointAngles: {},
    alignmentRequirements: ['Keep shoulders relaxed away from ears.'],
    safetyInstructions: 'Use smaller circles if shoulders feel tight.',
    cameraPositionInstructions: 'Face the camera 5-7 feet away.',
    setupInstructions: 'Clear space to your sides.',
    commonMistakes: ['Shrugging shoulders', 'Arching lower back'],
    coachingCues: ['Keep shoulders down.', 'Move smoothly.'],
    supportedPoseChecks: [],
  },
  shoulderstretch: {
    animationKey: 'shoulderstretch',
    poseRuleKey: null,
    movementCategory: 'mobility',
    bodyOrientation: 'front',
    isHold: true,
    startingPosition: 'Stand tall with shoulders relaxed.',
    movementDirection: 'Gently draw one arm across your chest and hold.',
    movementTempo: 'Slow mindful hold',
    movementPhases: [
      { name: 'Cross-Body Hold', cue: 'Keep shoulder relaxed and breathe slowly.' },
    ],
    targetJoints: ['shoulders'],
    targetJointAngles: {},
    alignmentRequirements: ['Do not press directly on the elbow joint.'],
    safetyInstructions: 'Stretch to gentle tension, never pain.',
    cameraPositionInstructions: 'Face the camera 5-6 feet away.',
    setupInstructions: 'Stand comfortably.',
    commonMistakes: ['Hunching shoulder upward'],
    coachingCues: ['Relax your shoulder down.', 'Breathe slowly.'],
    supportedPoseChecks: [],
  },
  cobrapose: {
    animationKey: 'cobrapose',
    poseRuleKey: null,
    movementCategory: 'mobility',
    bodyOrientation: 'floor-side',
    isHold: true,
    startingPosition: 'Lie face down on a mat with palms under shoulders.',
    movementDirection: 'Gently lift your chest off the mat while keeping hips grounded.',
    movementTempo: 'Slow breath-led lift',
    movementPhases: [
      { name: 'Prone Setup', cue: 'Palms under shoulders, elbows tucked.' },
      { name: 'Cobra Lift', cue: 'Lift chest gently without pinching lower back.' },
    ],
    targetJoints: ['spine', 'shoulders'],
    targetJointAngles: {},
    alignmentRequirements: ['Keep shoulders away from ears.'],
    safetyInstructions: 'Stay low (baby cobra) if your lower back feels compressed.',
    cameraPositionInstructions: 'Place camera low to your side at floor level.',
    setupInstructions: 'Lie on a yoga mat.',
    commonMistakes: ['Locking elbows aggressively', 'Shrugging shoulders'],
    coachingCues: ['Lift gently with your upper back.', 'Keep elbows soft.'],
    supportedPoseChecks: [],
  },
  hipmobility: {
    animationKey: 'hipmobility',
    poseRuleKey: null,
    movementCategory: 'mobility',
    bodyOrientation: 'front',
    startingPosition: 'Stand tall with hands on hips or lightly holding a wall for balance.',
    movementDirection: 'Lift one knee, open the hip outward in a smooth circle, and return.',
    movementTempo: 'Slow controlled circles',
    movementPhases: [
      { name: 'Open Hip', cue: 'Lift knee and rotate hip smoothly outward.' },
    ],
    targetJoints: ['hips'],
    targetJointAngles: {},
    alignmentRequirements: ['Keep torso tall and avoid twisting your lower back.'],
    safetyInstructions: 'Hold a wall or chair for balance if needed.',
    cameraPositionInstructions: 'Face the camera 6-7 feet away.',
    setupInstructions: 'Stand with room around you.',
    commonMistakes: ['Twisting torso', 'Rushing'],
    coachingCues: ['Keep your torso tall.', 'Move smoothly through the hip.'],
    supportedPoseChecks: [],
  },
  forwardfold: {
    animationKey: 'forwardfold',
    poseRuleKey: null,
    movementCategory: 'mobility',
    bodyOrientation: 'side',
    isHold: true,
    startingPosition: 'Stand tall with feet hip-width apart and knees slightly soft.',
    movementDirection: 'Hinge at the hips and fold gently forward.',
    movementTempo: 'Slow restorative hold',
    movementPhases: [
      { name: 'Fold', cue: 'Soften knees and relax your neck.' },
    ],
    targetJoints: ['hamstrings', 'spine', 'hips'],
    targetJointAngles: {},
    alignmentRequirements: ['Hinge from the hips rather than forcing straight knees.'],
    safetyInstructions: 'Bend knees generously if hamstrings or lower back feel tight.',
    cameraPositionInstructions: 'Place camera to your side, 6-7 feet away.',
    setupInstructions: 'Stand comfortably.',
    commonMistakes: ['Locking knees', 'Bouncing'],
    coachingCues: ['Soften your knees.', 'Breathe into your hamstrings.'],
    supportedPoseChecks: [],
  },
};

export function resolveExerciseTemplateKey(name: string, instructions = ''): string | null {
  const n = name.toLowerCase().replace(/[-_]/g, ' ').trim();
  const desc = `${n} ${instructions.toLowerCase()}`;

  if (n.includes('cat cow') || n.includes('cat/cow') || (n.includes('cat') && n.includes('cow'))) return 'catcow';
  if (n.includes('cat pose') || n.includes('marjaryasana')) return 'catpose';
  if (n.includes('cow pose') || n.includes('bitilasana')) return 'cowpose';
  if (n.includes('downward dog') || n.includes('adho mukha')) return 'downwarddog';
  if ((n.includes('child') && n.includes('pose')) || n.includes('balasana')) return 'childspose';
  if (n.includes('bird dog')) return 'birddog';
  if (n.includes('hip hinge') || n.includes('good morning') || n.includes('romanian deadlift')) return 'hiphinge';
  if (n.includes('side bend') || n.includes('lateral stretch')) return 'sidebend';
  if (n.includes('arm circle')) return 'armcircles';
  if (n.includes('shoulder stretch') || n.includes('triceps stretch') || n.includes('tricep stretch')) return 'shoulderstretch';
  if (n.includes('cobra') || n.includes('bhujangasana')) return 'cobrapose';
  if (n.includes('hip mobility') || n.includes('hip rotation') || n.includes('hip circle') || n.includes('world')) return 'hipmobility';
  if (n.includes('forward fold') || n.includes('hamstring stretch') || n.includes('toe touch')) return 'forwardfold';

  if (n.includes('side plank')) return 'sideplank';
  if (n.includes('plank')) return 'plank';
  if (n.includes('wall sit')) return 'wallsit';
  if (n.includes('squat')) return 'squat';
  if (n.includes('push up') || n.includes('pushup')) return 'pushup';
  if (n.includes('lunge')) return 'lunge';
  if (n.includes('jumping jack') || n.includes('star jump')) return 'jumpingjack';
  if (n.includes('high knee') || n.includes('standing march') || n.includes('march in place')) return 'highknees';
  if (n.includes('glute bridge') || n.includes('hip bridge') || n.includes('hip thrust')) return 'glutebridge';
  if (n.includes('shoulder press') || n.includes('overhead press') || n.includes('pike press')) return 'shoulderpress';
  if (n.includes('bicep curl') || n.includes('arm curl') || n.includes('hammer curl')) return 'bicepcurl';
  if (n.includes('mountain climber')) return 'mountainclimber';
  if (n.includes('crunch') || n.includes('sit up') || n.includes('situp')) return 'crunch';
  if (n.includes('calf raise') || n.includes('heel raise')) return 'calfraise';
  if (n.includes('burpee')) return 'burpee';
  if (n.includes('tricep') || n.includes('triceps')) return 'tricepsextension';
  if (n.includes('leg raise') || n.includes('leg lift')) return 'legraise';
  if (n.includes('neck')) return 'necktilt';
  if (n.includes('stretch') || n.includes('mobility') || n.includes('cool down') || n.includes('cooldown')) return 'stretch';

  if ((desc.includes('hands and knees') || desc.includes('tabletop') || desc.includes('all fours')) && (desc.includes('round') || desc.includes('arch'))) return 'catcow';
  if ((desc.includes('hands and knees') || desc.includes('all fours')) && desc.includes('opposite arm')) return 'birddog';
  if (desc.includes('hinge') || desc.includes('hamstring')) return 'hiphinge';
  if (desc.includes('side bend') || desc.includes('oblique')) return 'sidebend';
  if (desc.includes('overhead') || desc.includes('reach arms') || desc.includes('yoga')) return 'stretch';

  return null;
}

function parseTargetReps(reps: string): { count: number | null; isHold: boolean; inferredDuration: number } {
  const lower = reps.toLowerCase();
  const numMatch = lower.match(/\d+/);
  const num = numMatch ? Number(numMatch[0]) : null;
  const isTime =
    lower.includes('sec') ||
    lower.includes('min') ||
    lower.includes('hold') ||
    lower.includes('s ') ||
    /^\d+s$/.test(lower.trim());

  if (isTime && num !== null) {
    const seconds = lower.includes('min') ? num * 60 : num;
    return { count: null, isHold: true, inferredDuration: Math.max(15, Math.min(180, seconds)) };
  }

  return {
    count: num,
    isHold: false,
    inferredDuration: num ? Math.max(25, Math.min(90, num * 4)) : 40,
  };
}

function normalizePhases(
  rawPhases: Exercise['movementPhases'],
  fallback: MovementPhaseSpec[]
): MovementPhaseSpec[] {
  if (!Array.isArray(rawPhases) || rawPhases.length === 0) return fallback;
  return rawPhases.map((p, idx) => {
    if (typeof p === 'string') {
      return { name: `Phase ${idx + 1}`, cue: p };
    }
    return {
      name: typeof p.name === 'string' && p.name.trim() ? p.name : `Phase ${idx + 1}`,
      cue: typeof p.cue === 'string' && p.cue.trim() ? p.cue : 'Move with control.',
      targetDurationMs: typeof p.targetDurationMs === 'number' ? p.targetDurationMs : undefined,
    };
  });
}

function normalizeOrientation(raw: string | undefined, fallback: BodyOrientation): BodyOrientation {
  const val = (raw ?? '').toLowerCase();
  if (val === 'front' || val === 'side' || val === 'three-quarter' || val === 'floor-side' || val === 'floor-front') {
    return val;
  }
  if (val.includes('floor') && val.includes('front')) return 'floor-front';
  if (val.includes('floor')) return 'floor-side';
  if (val.includes('front')) return 'front';
  if (val.includes('side')) return 'side';
  return fallback;
}

function normalizeDifficulty(raw: string | undefined): DifficultyLevel {
  const val = (raw ?? '').toLowerCase();
  if (val.includes('adv')) return 'Advanced';
  if (val.includes('inter')) return 'Intermediate';
  return 'Beginner';
}

function normalizeCategory(raw: string | undefined, fallback: MovementCategory): MovementCategory {
  const val = (raw ?? '').toLowerCase().trim() as MovementCategory;
  const valid: MovementCategory[] = [
    'squat', 'hinge', 'push', 'pull', 'lunge', 'core',
    'cardio', 'mobility', 'balance', 'isolation', 'isometric', 'general',
  ];
  return valid.includes(val) ? val : fallback;
}

export function normalizeExercise(raw: Partial<Exercise> & Record<string, unknown>, index = 0): NormalizedExercise {
  const name =
    (typeof raw.exerciseName === 'string' && raw.exerciseName.trim()) ||
    (typeof raw.name === 'string' && raw.name.trim()) ||
    `Exercise ${index + 1}`;

  const templateKey = resolveExerciseTemplateKey(
    name,
    typeof raw.instructions === 'string' ? raw.instructions : ''
  );
  const tpl = templateKey ? TEMPLATES[templateKey] : null;

  const sets = Math.max(1, Math.min(10, Number(raw.sets) || 2));
  const reps = typeof raw.reps === 'string' && raw.reps.trim() ? raw.reps.trim() : '10';
  const parsedReps = parseTargetReps(reps);
  const restSeconds = Math.max(0, Math.min(180, Number(raw.restSeconds ?? raw.restDuration) || 30));
  const duration = Math.max(15, Math.min(300, Number(raw.duration) || parsedReps.inferredDuration));

  const instructions =
    typeof raw.instructions === 'string' && raw.instructions.trim()
      ? raw.instructions.trim()
      : tpl?.startingPosition ?? 'Perform the movement smoothly with controlled breathing.';

  const stringArr = (val: unknown, fallback: string[]) =>
    Array.isArray(val) && val.every((x) => typeof x === 'string') && val.length > 0
      ? (val as string[])
      : fallback;

  return {
    name,
    exerciseName: name,
    sets,
    reps,
    targetRepsCount: parsedReps.count,
    isHold: tpl?.isHold ?? parsedReps.isHold,
    duration,
    instructions,
    restSeconds,
    restDuration: restSeconds,
    equipment: typeof raw.equipment === 'string' && raw.equipment.trim() ? raw.equipment.trim() : 'Bodyweight',
    difficulty: normalizeDifficulty(typeof raw.difficulty === 'string' ? raw.difficulty : undefined),
    movementCategory: normalizeCategory(
      typeof raw.movementCategory === 'string' ? raw.movementCategory : undefined,
      tpl?.movementCategory ?? 'general'
    ),
    startingPosition:
      typeof raw.startingPosition === 'string' && raw.startingPosition.trim()
        ? raw.startingPosition.trim()
        : tpl?.startingPosition ?? instructions,
    bodyOrientation: normalizeOrientation(
      typeof raw.bodyOrientation === 'string' ? raw.bodyOrientation : undefined,
      tpl?.bodyOrientation ?? 'front'
    ),
    movementPhases: normalizePhases(raw.movementPhases as Exercise['movementPhases'], tpl?.movementPhases ?? [
      { name: 'Setup', cue: 'Get into a comfortable starting position.' },
      { name: 'Movement', cue: 'Move smoothly with controlled breathing.' },
    ]),
    movementDirection:
      typeof raw.movementDirection === 'string' && raw.movementDirection.trim()
        ? raw.movementDirection.trim()
        : tpl?.movementDirection ?? 'Controlled full range of motion.',
    movementTempo:
      typeof raw.movementTempo === 'string' && raw.movementTempo.trim()
        ? raw.movementTempo.trim()
        : tpl?.movementTempo ?? '2-1-2 controlled tempo',
    targetJoints: stringArr(raw.targetJoints, tpl?.targetJoints ?? ['core']),
    targetJointAngles:
      raw.targetJointAngles && typeof raw.targetJointAngles === 'object' && !Array.isArray(raw.targetJointAngles)
        ? (raw.targetJointAngles as Record<string, string>)
        : tpl?.targetJointAngles ?? {},
    alignmentRequirements: stringArr(raw.alignmentRequirements, tpl?.alignmentRequirements ?? [
      'Maintain neutral posture and controlled breathing.',
    ]),
    safetyInstructions:
      typeof raw.safetyInstructions === 'string' && raw.safetyInstructions.trim()
        ? raw.safetyInstructions.trim()
        : tpl?.safetyInstructions ?? 'Work within a comfortable range and stop if you feel sharp pain.',
    cameraPositionInstructions:
      typeof raw.cameraPositionInstructions === 'string' && raw.cameraPositionInstructions.trim()
        ? raw.cameraPositionInstructions.trim()
        : tpl?.cameraPositionInstructions ?? 'Position the camera 6-8 feet away so your full body is visible.',
    setupInstructions:
      typeof raw.setupInstructions === 'string' && raw.setupInstructions.trim()
        ? raw.setupInstructions.trim()
        : tpl?.setupInstructions ?? 'Clear space around you and stand or lie in a balanced starting position.',
    commonMistakes: stringArr(raw.commonMistakes, tpl?.commonMistakes ?? ['Rushing the movement', 'Holding your breath']),
    coachingCues: stringArr(raw.coachingCues, tpl?.coachingCues ?? ['Move with control.', 'Breathe steadily.']),
    supportedPoseChecks: stringArr(raw.supportedPoseChecks, tpl?.supportedPoseChecks ?? []),
    animationKey: tpl?.animationKey ?? null,
    poseRuleKey: tpl?.poseRuleKey ?? null,
  };
}

export function normalizeWorkout(raw: unknown): GeneratedWorkout | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (!Array.isArray(o.exercises) || o.exercises.length === 0) return null;

  const exercises = o.exercises.map((ex, idx) =>
    normalizeExercise((ex && typeof ex === 'object' ? ex : {}) as Partial<Exercise> & Record<string, unknown>, idx)
  );

  return {
    title: typeof o.title === 'string' && o.title.trim() ? o.title.trim() : 'Your FITADAPT Workout',
    estimatedMinutes: Math.max(5, Math.min(90, Number(o.estimatedMinutes) || 20)),
    intensity: typeof o.intensity === 'string' && o.intensity.trim() ? o.intensity.trim() : 'Moderate',
    whySelected:
      typeof o.whySelected === 'string' && o.whySelected.trim()
        ? o.whySelected.trim()
        : 'Personalized to your fitness profile, energy, and recovery.',
    exercises,
    safetyNote:
      typeof o.safetyNote === 'string' && o.safetyNote.trim()
        ? o.safetyNote.trim()
        : 'Work within your comfortable range and stop if you feel pain or dizziness.',
    source: typeof o.source === 'string' ? o.source : undefined,
  };
}
