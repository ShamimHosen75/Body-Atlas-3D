export type SystemId =
  | 'skeletal'
  | 'muscular'
  | 'cardiac'
  | 'sensory'
  | 'arterial'
  | 'venous'
  | 'nervous'
  | 'respiratory'
  | 'digestive'
  | 'urinary'
  | 'lymphatic'
  | 'endocrine'
  | 'reproductive'
  | 'connective'
  | 'integumentary';

export type SystemInfo = {
  id: SystemId;
  name: string;
  /** Tissue colour used on the 3D model. */
  tissue: string;
  /** Brighter swatch used in the interface on the dark background. */
  swatch: string;
  summary: string;
};

export const SYSTEMS: SystemInfo[] = [
  {
    id: 'skeletal',
    name: 'Skeleton',
    tissue: '#e6dcc4',
    swatch: '#efe3c2',
    summary:
      'The skeleton is the body’s living scaffold. Bones carry load, shield delicate organs, anchor every muscle and house the marrow that makes new blood cells, while also acting as a mineral reserve.',
  },
  {
    id: 'muscular',
    name: 'Muscles',
    tissue: '#b5574c',
    swatch: '#ff7a6b',
    summary:
      'Skeletal muscles turn chemical energy into pulling force. Working across joints through their tendons, they create movement, hold posture against gravity and generate much of the body’s heat.',
  },
  {
    id: 'cardiac',
    name: 'Heart',
    tissue: '#c4594f',
    swatch: '#ff5d73',
    summary:
      'The heart is a four-chambered muscular pump. One side pushes blood through the lungs, the other through the rest of the body, and its valves keep that flow moving in one direction.',
  },
  {
    id: 'sensory',
    name: 'Sensory organs',
    tissue: '#a9cdd6',
    swatch: '#8fe3f5',
    summary:
      'Sensory organs are specialised receivers for light, sound, motion and balance. They translate physical signals into nerve impulses the brain can interpret.',
  },
  {
    id: 'arterial',
    name: 'Arteries',
    tissue: '#c9473c',
    swatch: '#ff4f5e',
    summary:
      'Arteries carry blood away from the heart under high pressure. Their thick, elastic walls smooth each heartbeat into steady flow that reaches every tissue, or the lungs in the pulmonary circuit.',
  },
  {
    id: 'venous',
    name: 'Veins',
    tissue: '#4f7fae',
    swatch: '#5fa8ff',
    summary:
      'Veins bring blood back toward the heart. Low-pressure, thin-walled and often fitted with valves, they rely on surrounding muscle movement to keep blood returning upward.',
  },
  {
    id: 'nervous',
    name: 'Nervous system',
    tissue: '#e0bd62',
    swatch: '#ffd166',
    summary:
      'The brain, spinal cord and peripheral nerves form the body’s signalling network. They gather sensation, make decisions, drive movement and quietly run automatic functions like breathing and heart rate.',
  },
  {
    id: 'respiratory',
    name: 'Respiratory',
    tissue: '#c78e98',
    swatch: '#ff9ec4',
    summary:
      'The airways lead air deep into the lungs, where oxygen crosses into the blood and carbon dioxide leaves it. The diaphragm and rib muscles drive each breath by changing chest pressure.',
  },
  {
    id: 'digestive',
    name: 'Digestive',
    tissue: '#c69a6c',
    swatch: '#ffb870',
    summary:
      'The digestive tract breaks food down, absorbs nutrients and water, and moves what remains onward. The liver, gallbladder and pancreas add bile and enzymes along the way.',
  },
  {
    id: 'urinary',
    name: 'Urinary',
    tissue: '#c0785d',
    swatch: '#ffa07a',
    summary:
      'The kidneys filter the blood continuously, balancing water, salts and acidity. The urine they produce flows down the ureters to the bladder for storage.',
  },
  {
    id: 'lymphatic',
    name: 'Lymphatic',
    tissue: '#8eb07f',
    swatch: '#9be37f',
    summary:
      'Lymphatic vessels return leaked tissue fluid to the bloodstream. Along the way, lymphoid organs such as the spleen filter it and host the immune cells that patrol the body.',
  },
  {
    id: 'endocrine',
    name: 'Endocrine',
    tissue: '#d0a59f',
    swatch: '#e9a8ff',
    summary:
      'Endocrine glands release hormones into the blood. These chemical messengers coordinate slow, body-wide processes such as metabolism, growth, stress responses and reproduction.',
  },
  {
    id: 'reproductive',
    name: 'Reproductive',
    tissue: '#c7a39a',
    swatch: '#f6b3a8',
    summary:
      'The male reproductive structures shown here produce, mature and transport sperm, and make testosterone, the hormone behind many male characteristics.',
  },
  {
    id: 'connective',
    name: 'Connective tissue',
    tissue: '#a9c9bf',
    swatch: '#7ff0d0',
    summary:
      'Cartilage, ligaments and other connective tissues bind and cushion the body’s structures. They stabilise joints, separate compartments and spread mechanical loads.',
  },
  {
    id: 'integumentary',
    name: 'Body surface',
    tissue: '#c9a385',
    swatch: '#e8c39e',
    summary:
      'The body surface gives an outer reference for everything beneath it. Skin forms a protective barrier, helps control temperature and is packed with sensory receptors.',
  },
];

export const SYSTEM_BY_ID = Object.fromEntries(SYSTEMS.map((s) => [s.id, s])) as Record<SystemId, SystemInfo>;

export const ALL_SYSTEMS: SystemId[] = SYSTEMS.map((s) => s.id);
export const DEFAULT_SYSTEMS: SystemId[] = ALL_SYSTEMS.filter((id) => id !== 'integumentary');
export const SKELETON_PRESET: SystemId[] = ['skeletal', 'connective'];
export const ORGANS_PRESET: SystemId[] = [
  'cardiac',
  'respiratory',
  'digestive',
  'urinary',
  'lymphatic',
  'endocrine',
  'reproductive',
  'sensory',
];

export type Preset = 'all' | 'skeleton' | 'organs';
export const PRESETS: { id: Preset; label: string; systems: SystemId[] }[] = [
  { id: 'all', label: 'All', systems: DEFAULT_SYSTEMS },
  { id: 'skeleton', label: 'Skeleton', systems: SKELETON_PRESET },
  { id: 'organs', label: 'Organs', systems: ORGANS_PRESET },
];

/**
 * Short, plain-language notes for well-known organs. Matched by keyword
 * against the structure name; the first match wins.
 */
const ORGAN_NOTES: [RegExp, string][] = [
  [/\bheart\b|ventricle of heart|wall of (left|right) (atrium|ventricle)/i, 'A fist-sized muscular pump behind the breastbone. The right side sends blood to the lungs; the stronger left side drives it out to the whole body.'],
  [/\bbrain\b|cerebr|gyrus|cerebell/i, 'Part of the brain, the command centre of the nervous system. Its regions work together on perception, movement, memory, language and the control of the body’s internal state.'],
  [/\blung\b|lobe of .* lung/i, 'A spongy, air-filled organ in the chest. Millions of tiny air sacs give it an enormous surface where oxygen enters the blood and carbon dioxide leaves.'],
  [/\bliver\b/i, 'The largest internal organ, tucked under the right side of the diaphragm. It processes nutrients from the gut, makes bile and clears many substances from the blood.'],
  [/\bstomach\b/i, 'A stretchy, muscular sac between the oesophagus and small intestine. It churns food with acid and enzymes before releasing it in small portions.'],
  [/\bkidney\b/i, 'A bean-shaped filter at the back of the abdomen. It cleans the blood, fine-tunes water and salt balance, and helps control blood pressure.'],
  [/\bspleen\b/i, 'A soft organ high on the left of the abdomen. It filters old red blood cells out of circulation and supports the immune response.'],
  [/\bpancrea/i, 'A long gland behind the stomach with two jobs: it releases digestive enzymes into the gut and hormones such as insulin into the blood.'],
  [/\bgallbladder\b/i, 'A small pouch under the liver that stores and concentrates bile, then squeezes it into the intestine after a fatty meal.'],
  [/\b(small intestine|duodenum|jejunum|ileum)\b/i, 'Part of the small intestine, where most digestion finishes and most nutrients are absorbed through a vast folded lining.'],
  [/\b(colon|large intestine|caecum|cecum|rectum)\b/i, 'Part of the large intestine, which reclaims water and salts and forms and stores waste before it leaves the body.'],
  [/\b(esophagus|oesophagus)\b/i, 'A muscular tube that carries swallowed food from the throat to the stomach using waves of contraction.'],
  [/\btrachea\b|bronch/i, 'Part of the airway tree. Rings of cartilage hold it open so air can flow freely between the throat and the lungs.'],
  [/\bdiaphragm\b/i, 'A dome-shaped sheet of muscle under the lungs. Contracting it pulls air in, making it the main muscle of breathing.'],
  [/\b(urinary )?bladder\b/i, 'A muscular reservoir in the pelvis that stores urine until it is emptied.'],
  [/\bthyroid\b/i, 'A butterfly-shaped gland in the neck whose hormones set the pace of the body’s metabolism.'],
  [/\badrenal\b/i, 'A small gland perched on top of each kidney. It releases stress hormones such as adrenaline and cortisol.'],
  [/\bpituitary\b/i, 'A pea-sized gland under the brain, often called the master gland because its hormones steer many other glands.'],
  [/\beye(ball)?\b|retina|cornea|lens/i, 'Part of the eye, which focuses light onto the retina so it can be converted into signals for the brain.'],
  [/\bspinal cord\b/i, 'A thick bundle of nerve tissue inside the spine, carrying signals between the brain and the rest of the body.'],
  [/\b(femur|tibia|humerus|radius|ulna|fibula)\b/i, 'One of the long bones of the limbs. Its hollow shaft is strong yet light, and its ends form the surfaces of major joints.'],
  [/\bskull\b|cranial|frontal bone|parietal bone|occipital bone|temporal bone/i, 'Part of the skull, the bony case that protects the brain and gives the face its shape.'],
  [/\bvertebra|sacrum|coccyx/i, 'Part of the spinal column. Stacked vertebrae protect the spinal cord while allowing the back to bend and twist.'],
  [/\brib\b|sternum/i, 'Part of the rib cage, which shields the heart and lungs and moves with every breath.'],
  [/\btooth\b|teeth|molar|premolar|incisor|canine/i, 'A tooth, built from enamel and dentine and anchored in the jaw, used to cut and grind food.'],
  [/\baorta\b/i, 'The body’s main artery. It arches out of the heart and runs down the trunk, branching to supply every region.'],
  [/\bvena cava\b/i, 'One of the two great veins that return blood from the body into the right side of the heart.'],
];

export function organNote(name: string): string | null {
  for (const [pattern, note] of ORGAN_NOTES) if (pattern.test(name)) return note;
  return null;
}
