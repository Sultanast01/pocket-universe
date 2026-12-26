// ─────────────────────────────────────────────────────────────────────────────
// WORLDS AND MISSIONS AS DATA
//
// Every mission follows the same shape. The game screens never contain any
// biology (or accounting, or history): they only know how to PLAY this shape.
// That's the key design choice: tomorrow the AI will read a student's notes
// and write a mission in this exact shape, and the game will play it with
// no code changes.
//
// mission = {
//   id, title, minutes,
//   scenario:  { title, text }                 → the story card
//   predict:   { question, options[], correct } → the guess-first step
//   reveal:    { actual, chart, takeaway }      → what really happened
//   teach:     { question, keyIdeas[], examples } → explain it to Pip
//   learned:   { title, summary }              → the win screen
//   reward:    { item? }                        → unlockable for Pip
// }
//
// keyIdeas are what a good explanation MUST contain. Each has `patterns`
// (regular expressions) so we can check answers offline, plus a `hint` that
// Pip uses when that idea is missing. The AI checker will replace the
// patterns later, but keyIdeas and hints stay as the "answer key".
// ─────────────────────────────────────────────────────────────────────────────

export const WORLDS = [
  {
    id: 'immune',
    course: 'BIO 201',
    title: 'The Immune System',
    missions: [
      {
        id: 'fever',
        title: "The body's alarm",
        minutes: 4,
        scenario: {
          title: 'Invaders spotted',
          villain: 'Bacteria',
          text: 'Bacteria have slipped in through a cut. A few hours later your body temperature climbs from 37°C to 39°C. You feel awful.',
        },
        predict: {
          question: 'Why is your body heating up?',
          options: [
            { text: 'The bacteria are giving off the heat', short: 'Bacteria make heat' },
            { text: 'Your body is overworking and breaking down', short: 'Body is breaking' },
            { text: 'Your body turned up the heat on purpose', short: 'On purpose' },
            { text: 'It is random and has nothing to do with the germs', short: 'Random' },
          ],
          correct: 2,
        },
        reveal: {
          actual: 'Your brain raised the temperature on purpose',
          chart: {
            title: 'Bacteria count over 3 days',
            groups: [
              { label: 'At 37°C', tone: 'bad', values: [20, 45, 80, 120] },
              { label: 'At 39°C', tone: 'good', values: [20, 30, 34, 26] },
            ],
          },
          takeaway: 'At 39°C the bacteria barely grew. Your body made the change itself. Why would it do that?',
        },
        teach: {
          question: 'Why does a fever help you fight germs?',
          keyIdeas: [
            {
              id: 'deliberate',
              label: 'The body raises its temperature on purpose',
              patterns: ['on purpose', 'deliberate', 'brain', 'hypothalamus', 'thermostat', 'raises?', 'turns? up', 'increase'],
              hint: 'Who turned the heat up? Was it an accident?',
            },
            {
              id: 'slows-germs',
              label: 'Heat makes it harder for germs to multiply',
              patterns: ['slow', 'harder', "can.?t (grow|multiply|survive)", 'kill', 'germs? (grow|multiply) less', 'less (growth|multiply)', 'weaken'],
              hint: 'What did the heat do to the bacteria in the chart?',
            },
          ],
          examples: {
            weak: 'The body heats itself up on purpose.',
            strong: 'The brain raises the body temperature on purpose, because the heat slows down how fast the bacteria can multiply.',
          },
        },
        learned: {
          title: 'Fever is a defence',
          summary: 'A fever is your brain turning up the thermostat on purpose. The heat slows many germs down while your defenders get to work.',
        },
        reward: null,
      },
      {
        id: 'memory',
        title: 'Immune memory',
        minutes: 5,
        scenario: {
          title: 'Spikella is back',
          villain: 'Spikella',
          text: 'Three months ago the virus Spikella made you sick for 9 days. This morning, it got in again.',
        },
        predict: {
          question: 'How long will you be sick this time?',
          options: [
            { text: 'About 9 days again — same virus, same fight', short: 'About 9 days' },
            { text: 'Longer — the virus has had time to get stronger', short: 'Longer than 9' },
            { text: 'Much shorter — something is different now', short: 'Much shorter' },
            { text: 'Never — you can’t catch the same virus twice', short: 'Not sick at all' },
          ],
          correct: 2,
        },
        reveal: {
          actual: '2 days, and only mild',
          chart: {
            title: 'Your antibody army, day by day',
            groups: [
              { label: '1st attack', tone: 'slow', values: [8, 16, 30, 54, 84] },
              { label: '2nd attack', tone: 'good', values: [60, 108, 124, 124, 112] },
            ],
          },
          takeaway: 'Same virus, same body. Something changed between the first fight and the second.',
        },
        teach: {
          question: 'Why was the second fight so much faster?',
          keyIdeas: [
            {
              id: 'memory-cells',
              label: 'Memory cells remember the virus',
              patterns: ['memory\\s*(b\\s*|t\\s*)?cells?'],
              hint: 'Something from the first fight stayed behind. WHAT remembers the virus?',
            },
            {
              id: 'antibodies-fast',
              label: 'Antibodies are made much faster',
              patterns: ['antibod'],
              hint: 'And what do those cells make faster the second time?',
            },
          ],
          examples: {
            weak: 'Because the body remembered the virus from last time, so it was ready.',
            strong: 'After the first infection, memory cells stayed behind. They recognised Spikella straight away, so the body made antibodies much faster.',
          },
        },
        learned: {
          title: 'Immune memory',
          summary: 'After the first fight, memory cells stay behind. Next time, they recognise the virus and antibodies arrive in days, not weeks.',
        },
        reward: { id: 'goggles', name: 'Lab goggles' },
      },
      {
        id: 'vaccines',
        title: 'Vaccines',
        minutes: 5,
        scenario: {
          title: 'A practice fight',
          villain: 'Spikella',
          text: 'A friend has never met Spikella. She gets a vaccine made from a harmless, broken-up piece of the virus. A month later, the real Spikella reaches her.',
        },
        predict: {
          question: 'What happens to your friend?',
          options: [
            { text: 'Sick for about 9 days, like a first infection', short: 'Like a first time' },
            { text: 'The vaccine itself makes her very sick', short: 'Vaccine makes her sick' },
            { text: 'She fights it off fast, like a second infection', short: 'Fast, like a 2nd time' },
            { text: 'The virus can never enter her body now', short: 'Virus can’t get in' },
          ],
          correct: 2,
        },
        reveal: {
          actual: 'She fought it off fast, like a second infection',
          chart: {
            title: 'Antibodies after the real virus arrives',
            groups: [
              { label: 'No vaccine', tone: 'slow', values: [8, 16, 30, 54, 84] },
              { label: 'Vaccinated', tone: 'good', values: [55, 100, 120, 122, 110] },
            ],
          },
          takeaway: 'She had never been sick with Spikella, yet her body acted as if it had met it before.',
        },
        teach: {
          question: 'How did the vaccine protect her without making her sick?',
          keyIdeas: [
            {
              id: 'harmless',
              label: 'The vaccine shows the body a harmless version',
              patterns: ['harmless', 'weak', 'piece', 'part of', 'dead', 'inactiv', 'broken', "can.?t (make|cause)", 'safe'],
              hint: 'What was in the vaccine? Could it make her sick?',
            },
            {
              id: 'memory-cells',
              label: 'This creates memory cells',
              patterns: ['memory\\s*(b\\s*|t\\s*)?cells?', 'remember', 'recogni'],
              hint: 'What did her body keep after the practice fight?',
            },
          ],
          examples: {
            weak: 'The vaccine made her stronger.',
            strong: 'The vaccine showed her body a harmless piece of the virus, so it made memory cells. When the real virus came, they recognised it and fought fast.',
          },
        },
        learned: {
          title: 'How vaccines work',
          summary: 'A vaccine is a practice fight with a harmless version of the germ. Your body builds memory cells, so the real infection meets a ready army.',
        },
        reward: null,
      },
    ],
    boss: { title: 'Boss Island', subtitle: 'Exam-style mix' },
  },
];

export function findMission(worldId, missionId) {
  const world = WORLDS.find((w) => w.id === worldId);
  const mission = world?.missions.find((m) => m.id === missionId);
  return { world, mission };
}
