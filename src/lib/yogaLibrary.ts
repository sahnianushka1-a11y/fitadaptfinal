export type BodyArea =
  | 'knee'
  | 'lowerBack'
  | 'neck'
  | 'shoulder'
  | 'wrist'
  | 'hip'
  | 'ankle';

export type YogaCondition =
  | 'pregnancy'
  | 'highBP'
  | 'dizziness'
  | 'balanceIssues'
  | 'osteoporosis';

export type YogaGoal = 'relax' | 'stretch' | 'sleep better' | 'ease pain';

export type YogaKind =
  | 'seated'
  | 'standing'
  | 'sideStretch'
  | 'forwardFold'
  | 'supine'
  | 'twist'
  | 'butterfly'
  | 'bridge'
  | 'tabletop'
  | 'birdDog'
  | 'child'
  | 'lunge'
  | 'warrior'
  | 'tree'
  | 'chair'
  | 'cobra'
  | 'sphinx'
  | 'rest';

export type PoseCategory =
  | 'warm-up'
  | 'main'
  | 'cool-down'
  | 'relaxation';

export type YogaAvoidCondition =
  | YogaCondition
  | 'kneeImplant'
  | 'lowerBackImplant'
  | 'neckImplant'
  | 'shoulderImplant'
  | 'wristImplant'
  | 'hipImplant'
  | 'ankleImplant';

export interface YogaPose {
  id: string;
  name: string;
  sanskritName: string;
  difficulty: 1 | 2 | 3;
  durationSeconds: number;
  category: PoseCategory;
  instructions: string[];
  benefits: string[];
  targets: BodyArea[];
  stressesJoints: BodyArea[];
  avoidIf: YogaAvoidCondition[];
  needsFloorKneeling: boolean;
  kind: YogaKind;
  modifications: string;
  goalTags: YogaGoal[];
}

export const YOGA_POSES: YogaPose[] = [
  {
    id: 'seated-breathing',
    name: 'Seated Breathing',
    sanskritName: 'Sukhasana',
    difficulty: 1,
    durationSeconds: 60,
    category: 'warm-up',
    instructions: [
      'Sit comfortably on a stable chair.',
      'Let your shoulders relax.',
      'Breathe naturally without forcing your breath.',
    ],
    benefits: ['Calm', 'Mindful breathing'],
    targets: [],
    stressesJoints: [],
    avoidIf: [],
    needsFloorKneeling: false,
    kind: 'seated',
    modifications: 'Use a chair with back support.',
    goalTags: ['relax', 'sleep better'],
  },
  {
    id: 'shoulder-rolls',
    name: 'Gentle Shoulder Rolls',
    sanskritName: 'Skandha Chakra',
    difficulty: 1,
    durationSeconds: 40,
    category: 'warm-up',
    instructions: [
      'Sit or stand comfortably.',
      'Make small, slow shoulder circles.',
      'Reverse direction when comfortable.',
    ],
    benefits: ['Gentle shoulder mobility'],
    targets: ['shoulder'],
    stressesJoints: ['shoulder'],
    avoidIf: ['shoulderImplant'],
    needsFloorKneeling: false,
    kind: 'standing',
    modifications: 'Make the circles smaller or skip if uncomfortable.',
    goalTags: ['stretch', 'relax'],
  },
  {
    id: 'neck-awareness',
    name: 'Neck Awareness',
    sanskritName: 'Gentle Neck Movement',
    difficulty: 1,
    durationSeconds: 35,
    category: 'warm-up',
    instructions: [
      'Sit with your head facing forward.',
      'Keep your shoulders relaxed.',
      'Make only small, comfortable movements.',
    ],
    benefits: ['Gentle neck mobility'],
    targets: ['neck'],
    stressesJoints: ['neck'],
    avoidIf: ['neckImplant'],
    needsFloorKneeling: false,
    kind: 'seated',
    modifications: 'Keep your head neutral if movement is uncomfortable.',
    goalTags: ['relax', 'stretch'],
  },
  {
    id: 'seated-cat-cow',
    name: 'Seated Cat-Cow',
    sanskritName: 'Marjaryasana Variation',
    difficulty: 1,
    durationSeconds: 45,
    category: 'warm-up',
    instructions: [
      'Sit upright with your feet supported.',
      'Gently lengthen your spine.',
      'Return to a comfortable neutral position.',
    ],
    benefits: ['Gentle spinal mobility'],
    targets: ['lowerBack'],
    stressesJoints: ['lowerBack'],
    avoidIf: ['lowerBackImplant'],
    needsFloorKneeling: false,
    kind: 'seated',
    modifications: 'Use a smaller movement range.',
    goalTags: ['stretch', 'relax'],
  },
  {
    id: 'mountain',
    name: 'Mountain Pose',
    sanskritName: 'Tadasana',
    difficulty: 1,
    durationSeconds: 40,
    category: 'warm-up',
    instructions: [
      'Stand comfortably with feet supported.',
      'Let your arms rest by your sides.',
      'Keep your spine naturally upright.',
    ],
    benefits: ['Posture awareness'],
    targets: [],
    stressesJoints: [],
    avoidIf: [],
    needsFloorKneeling: false,
    kind: 'standing',
    modifications: 'Stand beside a stable chair for support.',
    goalTags: ['relax', 'stretch'],
  },
  {
    id: 'standing-side-stretch',
    name: 'Standing Side Stretch',
    sanskritName: 'Parsva Tadasana',
    difficulty: 1,
    durationSeconds: 40,
    category: 'main',
    instructions: [
      'Stand comfortably.',
      'Reach one arm gently upward.',
      'Lean slightly to the opposite side.',
    ],
    benefits: ['Side-body mobility'],
    targets: ['shoulder', 'lowerBack'],
    stressesJoints: ['shoulder', 'lowerBack'],
    avoidIf: ['pregnancy', 'shoulderImplant', 'lowerBackImplant'],
    needsFloorKneeling: false,
    kind: 'sideStretch',
    modifications: 'Keep both hands on your hips instead.',
    goalTags: ['stretch'],
  },
  {
    id: 'wall-chest-opener',
    name: 'Wall Chest Opener',
    sanskritName: 'Supported Chest Opening',
    difficulty: 1,
    durationSeconds: 40,
    category: 'main',
    instructions: [
      'Stand beside a wall.',
      'Keep your arm in a comfortable position.',
      'Turn your body only slightly if comfortable.',
    ],
    benefits: ['Chest and shoulder awareness'],
    targets: ['shoulder'],
    stressesJoints: ['shoulder'],
    avoidIf: ['shoulderImplant'],
    needsFloorKneeling: false,
    kind: 'standing',
    modifications: 'Keep the arm lower or skip the movement.',
    goalTags: ['stretch', 'relax'],
  },
  {
    id: 'supported-forward-fold',
    name: 'Supported Forward Fold',
    sanskritName: 'Uttanasana Variation',
    difficulty: 1,
    durationSeconds: 35,
    category: 'main',
    instructions: [
      'Stand near a stable chair.',
      'Keep your knees comfortably soft.',
      'Hinge only as far as feels comfortable.',
    ],
    benefits: ['Gentle posterior-chain stretch'],
    targets: ['hip', 'lowerBack', 'knee'],
    stressesJoints: ['hip', 'lowerBack', 'knee'],
    avoidIf: ['pregnancy', 'osteoporosis', 'lowerBackImplant', 'hipImplant', 'kneeImplant'],
    needsFloorKneeling: false,
    kind: 'forwardFold',
    modifications: 'Keep your torso upright and use the chair for support.',
    goalTags: ['stretch'],
  },
  {
    id: 'wall-calf-stretch',
    name: 'Wall Calf Stretch',
    sanskritName: 'Supported Calf Stretch',
    difficulty: 1,
    durationSeconds: 35,
    category: 'main',
    instructions: [
      'Face a wall and place your hands on it.',
      'Keep both feet comfortably supported.',
      'Move only into a mild stretch.',
    ],
    benefits: ['Calf mobility'],
    targets: ['ankle'],
    stressesJoints: ['ankle'],
    avoidIf: ['ankleImplant'],
    needsFloorKneeling: false,
    kind: 'standing',
    modifications: 'Keep both knees slightly bent.',
    goalTags: ['stretch'],
  },
  {
    id: 'seated-hamstring',
    name: 'Seated Hamstring Stretch',
    sanskritName: 'Janu Sirsasana Variation',
    difficulty: 1,
    durationSeconds: 40,
    category: 'main',
    instructions: [
      'Sit near the front of a stable chair.',
      'Extend one leg comfortably.',
      'Keep your back long and avoid forcing a reach.',
    ],
    benefits: ['Gentle leg mobility'],
    targets: ['hip', 'knee'],
    stressesJoints: ['hip', 'knee'],
    avoidIf: ['kneeImplant', 'hipImplant'],
    needsFloorKneeling: false,
    kind: 'seated',
    modifications: 'Keep the knee bent and the foot closer to you.',
    goalTags: ['stretch'],
  },
  {
    id: 'seated-side-bend',
    name: 'Seated Side Bend',
    sanskritName: 'Parsva Sukhasana',
    difficulty: 1,
    durationSeconds: 40,
    category: 'main',
    instructions: [
      'Sit comfortably.',
      'Keep one hand supported.',
      'Reach gently to the opposite side.',
    ],
    benefits: ['Side-body mobility'],
    targets: ['shoulder', 'lowerBack'],
    stressesJoints: ['shoulder', 'lowerBack'],
    avoidIf: ['shoulderImplant', 'lowerBackImplant'],
    needsFloorKneeling: false,
    kind: 'sideStretch',
    modifications: 'Keep your hands on your lap.',
    goalTags: ['stretch', 'relax'],
  },
  {
    id: 'seated-twist',
    name: 'Gentle Seated Twist',
    sanskritName: 'Bharadvajasana Variation',
    difficulty: 1,
    durationSeconds: 35,
    category: 'main',
    instructions: [
      'Sit upright with your feet supported.',
      'Turn only slightly from your upper body.',
      'Return to the centre without forcing the twist.',
    ],
    benefits: ['Gentle trunk mobility'],
    targets: ['lowerBack'],
    stressesJoints: ['lowerBack'],
    avoidIf: ['pregnancy', 'osteoporosis', 'lowerBackImplant'],
    needsFloorKneeling: false,
    kind: 'twist',
    modifications: 'Skip the twist and remain facing forward.',
    goalTags: ['stretch'],
  },
  {
    id: 'supported-standing',
    name: 'Supported Standing',
    sanskritName: 'Tadasana Variation',
    difficulty: 1,
    durationSeconds: 40,
    category: 'main',
    instructions: [
      'Stand beside a stable chair.',
      'Keep your weight comfortably distributed.',
      'Breathe naturally.',
    ],
    benefits: ['Posture and balance awareness'],
    targets: [],
    stressesJoints: [],
    avoidIf: [],
    needsFloorKneeling: false,
    kind: 'standing',
    modifications: 'Remain seated if standing is uncomfortable.',
    goalTags: ['relax', 'ease pain'],
  },
  {
    id: 'reclined-rest',
    name: 'Supported Reclined Rest',
    sanskritName: 'Supported Savasana',
    difficulty: 1,
    durationSeconds: 60,
    category: 'relaxation',
    instructions: [
      'Rest in a comfortable supported position.',
      'Let your arms relax.',
      'Allow your breathing to remain natural.',
    ],
    benefits: ['Rest and relaxation'],
    targets: [],
    stressesJoints: [],
    avoidIf: ['pregnancy'],
    needsFloorKneeling: false,
    kind: 'rest',
    modifications: 'Use a chair if lying down is uncomfortable.',
    goalTags: ['relax', 'sleep better'],
  },
  {
    id: 'chair-relaxation',
    name: 'Chair Relaxation',
    sanskritName: 'Supported Rest',
    difficulty: 1,
    durationSeconds: 60,
    category: 'relaxation',
    instructions: [
      'Sit in a stable chair.',
      'Rest your hands comfortably.',
      'Allow your body to settle.',
    ],
    benefits: ['Relaxation'],
    targets: [],
    stressesJoints: [],
    avoidIf: [],
    needsFloorKneeling: false,
    kind: 'seated',
    modifications: 'Use back support if needed.',
    goalTags: ['relax', 'sleep better', 'ease pain'],
  },
  {
    id: 'supine-breathing',
    name: 'Supported Floor Breathing',
    sanskritName: 'Savasana Variation',
    difficulty: 1,
    durationSeconds: 60,
    category: 'relaxation',
    instructions: [
      'Lie down only if comfortable.',
      'Support your head and legs.',
      'Breathe naturally.',
    ],
    benefits: ['Rest'],
    targets: [],
    stressesJoints: [],
    avoidIf: ['pregnancy'],
    needsFloorKneeling: false,
    kind: 'supine',
    modifications: 'Use chair relaxation instead.',
    goalTags: ['relax', 'sleep better'],
  },
  {
    id: 'reclined-butterfly',
    name: 'Supported Butterfly',
    sanskritName: 'Supta Baddha Konasana',
    difficulty: 1,
    durationSeconds: 40,
    category: 'cool-down',
    instructions: [
      'Lie back with support if comfortable.',
      'Keep your legs supported.',
      'Do not force your knees toward the floor.',
    ],
    benefits: ['Gentle hip relaxation'],
    targets: ['hip', 'knee'],
    stressesJoints: ['hip', 'knee'],
    avoidIf: ['pregnancy', 'kneeImplant', 'hipImplant'],
    needsFloorKneeling: false,
    kind: 'butterfly',
    modifications: 'Keep your knees closer together or use a chair.',
    goalTags: ['relax', 'stretch'],
  },
  {
    id: 'supported-bridge',
    name: 'Supported Bridge',
    sanskritName: 'Setu Bandha Variation',
    difficulty: 2,
    durationSeconds: 35,
    category: 'main',
    instructions: [
      'Lie on your back with knees comfortably bent.',
      'Keep your feet supported.',
      'Only lift your hips if completely comfortable.',
    ],
    benefits: ['Gentle hip and trunk awareness'],
    targets: ['hip', 'knee', 'lowerBack'],
    stressesJoints: ['hip', 'knee', 'lowerBack'],
    avoidIf: ['pregnancy', 'osteoporosis', 'kneeImplant', 'hipImplant', 'lowerBackImplant'],
    needsFloorKneeling: false,
    kind: 'bridge',
    modifications: 'Remain lying down without lifting your hips.',
    goalTags: ['stretch'],
  },
  {
    id: 'cat-cow',
    name: 'Cat-Cow',
    sanskritName: 'Marjaryasana-Bitilasana',
    difficulty: 1,
    durationSeconds: 40,
    category: 'warm-up',
    instructions: [
      'Begin only if hands and knees are comfortable.',
      'Move gently between neutral positions.',
      'Keep the range small.',
    ],
    benefits: ['Spinal mobility'],
    targets: ['wrist', 'knee', 'lowerBack'],
    stressesJoints: ['wrist', 'knee', 'lowerBack'],
    avoidIf: ['wristImplant', 'kneeImplant', 'lowerBackImplant'],
    needsFloorKneeling: true,
    kind: 'tabletop',
    modifications: 'Use seated cat-cow instead.',
    goalTags: ['stretch'],
  },
  {
    id: 'bird-dog',
    name: 'Bird Dog',
    sanskritName: 'Dandayamana Bharmanasana',
    difficulty: 2,
    durationSeconds: 35,
    category: 'main',
    instructions: [
      'Begin on hands and knees only if comfortable.',
      'Keep your torso steady.',
      'Use a very small movement range.',
    ],
    benefits: ['Coordination and trunk awareness'],
    targets: ['wrist', 'knee', 'lowerBack', 'shoulder'],
    stressesJoints: ['wrist', 'knee', 'lowerBack', 'shoulder'],
    avoidIf: ['wristImplant', 'kneeImplant', 'lowerBackImplant', 'shoulderImplant'],
    needsFloorKneeling: true,
    kind: 'birdDog',
    modifications: 'Stay in a supported seated position.',
    goalTags: ['stretch'],
  },
  {
    id: 'child-pose',
    name: 'Child’s Pose',
    sanskritName: 'Balasana',
    difficulty: 1,
    durationSeconds: 40,
    category: 'cool-down',
    instructions: [
      'Kneel only if comfortable.',
      'Move your hips back gently.',
      'Rest your arms in a relaxed position.',
    ],
    benefits: ['Relaxation'],
    targets: ['knee', 'hip', 'ankle', 'wrist'],
    stressesJoints: ['knee', 'hip', 'ankle', 'wrist'],
    avoidIf: ['pregnancy', 'kneeImplant', 'hipImplant', 'ankleImplant', 'wristImplant'],
    needsFloorKneeling: true,
    kind: 'child',
    modifications: 'Use a chair-based resting position.',
    goalTags: ['relax', 'stretch'],
  },
  {
    id: 'low-lunge',
    name: 'Supported Low Lunge',
    sanskritName: 'Anjaneyasana Variation',
    difficulty: 2,
    durationSeconds: 35,
    category: 'main',
    instructions: [
      'Use stable support.',
      'Keep your stance comfortable.',
      'Avoid lowering deeply.',
    ],
    benefits: ['Hip mobility'],
    targets: ['knee', 'hip', 'ankle'],
    stressesJoints: ['knee', 'hip', 'ankle'],
    avoidIf: ['pregnancy', 'kneeImplant', 'hipImplant', 'ankleImplant'],
    needsFloorKneeling: true,
    kind: 'lunge',
    modifications: 'Use a standing position instead.',
    goalTags: ['stretch'],
  },
  {
    id: 'warrior-two',
    name: 'Supported Warrior II',
    sanskritName: 'Virabhadrasana II',
    difficulty: 2,
    durationSeconds: 35,
    category: 'main',
    instructions: [
      'Stand with a comfortable stance.',
      'Keep your knees softly extended.',
      'Use a chair or wall for support.',
    ],
    benefits: ['Posture awareness'],
    targets: ['knee', 'hip', 'ankle', 'shoulder'],
    stressesJoints: ['knee', 'hip', 'ankle', 'shoulder'],
    avoidIf: ['pregnancy', 'kneeImplant', 'hipImplant', 'ankleImplant', 'shoulderImplant'],
    needsFloorKneeling: false,
    kind: 'warrior',
    modifications: 'Use a narrow stance and keep your arms relaxed.',
    goalTags: ['stretch'],
  },
  {
    id: 'tree-pose',
    name: 'Supported Tree',
    sanskritName: 'Vrksasana',
    difficulty: 2,
    durationSeconds: 30,
    category: 'main',
    instructions: [
      'Stand beside a stable support.',
      'Keep both feet grounded if needed.',
      'Only shift weight if comfortable.',
    ],
    benefits: ['Balance awareness'],
    targets: ['ankle', 'knee', 'hip'],
    stressesJoints: ['ankle', 'knee', 'hip'],
    avoidIf: ['balanceIssues', 'kneeImplant', 'ankleImplant', 'hipImplant'],
    needsFloorKneeling: false,
    kind: 'tree',
    modifications: 'Keep both feet on the floor.',
    goalTags: ['relax'],
  },
  {
    id: 'chair-pose',
    name: 'Gentle Chair Pose',
    sanskritName: 'Utkatasana Variation',
    difficulty: 2,
    durationSeconds: 30,
    category: 'main',
    instructions: [
      'Stand in front of a stable chair.',
      'Keep your knees comfortably aligned.',
      'Avoid lowering into a deep squat.',
    ],
    benefits: ['Posture awareness'],
    targets: ['knee', 'hip', 'ankle'],
    stressesJoints: ['knee', 'hip', 'ankle'],
    avoidIf: ['kneeImplant', 'hipImplant', 'ankleImplant'],
    needsFloorKneeling: false,
    kind: 'chair',
    modifications: 'Remain standing and use the chair for support.',
    goalTags: ['stretch'],
  },
  {
    id: 'sphinx',
    name: 'Supported Sphinx',
    sanskritName: 'Salamba Bhujangasana',
    difficulty: 2,
    durationSeconds: 30,
    category: 'cool-down',
    instructions: [
      'Lie on your stomach only if comfortable.',
      'Keep your elbows supported.',
      'Do not force your back into an arch.',
    ],
    benefits: ['Gentle front-body awareness'],
    targets: ['lowerBack', 'shoulder'],
    stressesJoints: ['lowerBack', 'shoulder'],
    avoidIf: ['pregnancy', 'osteoporosis', 'lowerBackImplant', 'shoulderImplant'],
    needsFloorKneeling: false,
    kind: 'sphinx',
    modifications: 'Use seated breathing instead.',
    goalTags: ['stretch'],
  },
  {
    id: 'cobra',
    name: 'Gentle Cobra',
    sanskritName: 'Bhujangasana',
    difficulty: 2,
    durationSeconds: 30,
    category: 'main',
    instructions: [
      'Lie on your stomach only if comfortable.',
      'Keep your hands relaxed.',
      'Avoid pushing into a deep backbend.',
    ],
    benefits: ['Gentle spinal awareness'],
    targets: ['lowerBack', 'wrist', 'shoulder'],
    stressesJoints: ['lowerBack', 'wrist', 'shoulder'],
    avoidIf: ['pregnancy', 'osteoporosis', 'lowerBackImplant', 'wristImplant', 'shoulderImplant'],
    needsFloorKneeling: false,
    kind: 'cobra',
    modifications: 'Skip the lift and rest comfortably.',
    goalTags: ['stretch'],
  },
];