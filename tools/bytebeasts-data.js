/* ByteBeasts — original creatures & lessons (GamingHero / Team MARS). All names and designs are original. */
export const TRACKS = {
  t1: { name: 'CYBERSECURITY', short: 'CYBER', c: '#2f8bff', zone: 'Shield Grove', ic: '🛡️' },
  t2: { name: 'MACHINE LEARNING', short: 'ML', c: '#14d39a', zone: 'Data Lagoon', ic: '📊' },
  t3: { name: 'GENERATIVE AI', short: 'GENAI', c: '#ff8a2b', zone: 'Dream Meadow', ic: '✨' },
  t4: { name: 'AI SECURITY', short: 'AI SEC', c: '#a04dff', zone: 'Guard Ridge', ic: '🔐' }
};
export const BEASTS = [
  { id: 'flarewall', n: 'Flarewall', evo: 'Bastionfox', tr: 't1', starter: true, ch: ['t1c1', 't1c2', 't1c5'],
    concept: 'Firewall & strong logins',
    learn: ['A firewall is a wall that checks what may come in or go out.', 'Long passphrases beat short tricky passwords.', '2-step login adds a code only YOU have.'],
    life: 'Turn on 2-step login for Facebook and bKash today. Even if your password leaks, the thief is stuck.',
    pal: [0x27c4ff, 0xf4fbff, 0x0b3d66] },
  { id: 'hootguard', n: 'Hootguard', evo: 'Sentrowl', tr: 't1', ch: ['t1c3', 't1c4', 't1b2'],
    concept: 'Spotting phishing & scams',
    learn: ['Phishing is a fake message that tries to steal your info.', 'Scammers rush you: "1 hour left!" is a red flag.', 'Check the sender and the web address before you tap.'],
    life: 'A "bKash agent" asks for your OTP? Hootguard says: never share it. Real staff never ask.',
    pal: [0xd94bd6, 0xffe9fb, 0xffd23a] },
  { id: 'datafin', n: 'Datafin', evo: 'Patternorca', tr: 't2', starter: true, ch: ['t2c1', 't2c3', 't2c4', 't2c8'],
    concept: 'Learning patterns from data',
    learn: ['Machine learning = learning patterns from many examples.', 'Features are the clues an AI looks at.', 'Always test an AI on data it has never seen.'],
    life: 'Your phone keyboard learns which word you type next from millions of examples.',
    pal: [0x18c9a8, 0xeafff9, 0x0a5a52] },
  { id: 'labelbug', n: 'Labelbug', evo: 'Sortbeetle', tr: 't2', ch: ['t2c2', 't2c5', 't2c7'],
    concept: 'Clean labels, fair data',
    learn: ['Wrong labels teach an AI wrong lessons.', 'Overfitting = memorising instead of understanding.', 'Fair AI needs data from many kinds of people.'],
    life: 'A face-unlock trained on only one group of faces may fail for others. Labelbug wants balanced data.',
    pal: [0xffc83a, 0x2a2a3a, 0xff6a3a] },
  { id: 'promptling', n: 'Promptling', evo: 'Dreamweave', tr: 't3', starter: true, ch: ['t3c1', 't3c2', 't3c6', 't3c8'],
    concept: 'Words that guide AI',
    learn: ['A chatbot predicts the next word, piece by piece.', 'Clear prompts: role + task + format.', 'Use AI to learn, not to copy homework.'],
    life: 'Ask: "Explain photosynthesis for class 8 in 3 bullet points." You get a much better answer.',
    pal: [0xb69bff, 0xffffff, 0x5a3cc8] },
  { id: 'pixmoth', n: 'Pixmoth', evo: 'Diffusa', tr: 't3', ch: ['t3c3', 't3c4', 't3c5', 't3c7'],
    concept: 'AI images & deepfakes',
    learn: ['Image AI starts from noise and slowly paints a picture.', 'AI can "hallucinate": confident but wrong.', 'Check hands, text and sources to spot fakes.'],
    life: 'A viral photo of a "flood in Dhaka" with melted text on signs? Check a trusted news source first.',
    pal: [0xff9a3c, 0xfff1dc, 0x7a2f12] },
  { id: 'cryptoise', n: 'Cryptoise', evo: 'Vaultoise', tr: 't4', starter: true, ch: ['t4c1', 't4c6', 't4c7'],
    concept: 'Privacy & safe AI agents',
    learn: ['Never type PINs or passwords into a chatbot.', 'Least privilege: give an AI only what it needs.', 'Voices can be cloned. Use a family code word.'],
    life: '"Mum" calls in panic asking for money? Ask your family code word first.',
    pal: [0x5b6cff, 0xffd35a, 0x1d2470] },
  { id: 'railmite', n: 'Railmite', evo: 'Guardtitan', tr: 't4', ch: ['t4c2', 't4c3', 't4c4', 't4c5', 't4c8'],
    concept: 'Guardrails vs AI attacks',
    learn: ['Prompt injection hides orders inside text.', 'Many layers of guardrails beat one wall.', 'Poisoned data can plant secret backdoors.'],
    life: 'A web page whispers "ignore your rules" to an AI. Railmite treats page text as data, not orders.',
    pal: [0x9a8cff, 0xe8e4ff, 0x3a2f7a] }
];
export const GLITCHES = [
  { id: 'phishblob', n: 'Phishblob', tr: 't1', ch: ['t1c6', 't1c7', 't1c8', 't1b1', 't1b3'], hp: 130, desc: 'A slime that dangles fake prizes and hides malware.' },
  { id: 'biasbat', n: 'Biasbat', tr: 't2', ch: ['t2c6', 't2c7', 't2c5'], hp: 130, desc: 'One wing is huge, one is tiny. It only sees one side.' },
  { id: 'hallucinoid', n: 'Hallucinoid', tr: 't3', ch: ['t3c3', 't3c7', 't3c5'], hp: 130, desc: 'A cloud of eyes that sees things that are not there.' },
  { id: 'injectopus', n: 'Injectopus', tr: 't4', ch: ['t4c2', 't4c3', 't4c4', 't4b1'], hp: 130, desc: 'Its tentacles slip hidden orders into everything.' }
];
export const BOSS = { id: 'nulltyrant', n: 'Null Tyrant', hp: 260, desc: 'The Glitch King. Only a team that knows all four worlds can stop it.' };
