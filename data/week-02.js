// Studio 2 check. Sources: Lecture 2 and Studio 2 (2026 decks).
// Steps 1 to 7 size one string and its inverter input on System A; "try again" repeats the step on System B.
// The d.c. voltage drop follows the lecture and AS/NZS 5033:2021: operating current, string Vmp at STC.

import { choice, multi, number, near, right, wrong } from './kit.js';

export const SYSTEMS = {
  A: { pmp: 550, voc: 49.8, vmp: 41.9, isc: 13.9, imp: 13.13, gVoc: -0.27, gPmp: -0.35, mpptMin: 200, mpptMax: 800, vdcMax: 1000, iMax: 40, pAc: 12, tMin: 0, tMax: 40, tRise: 25, drop: 3, modules: 14, strings: 2 },
  B: { pmp: 418, voc: 38.9, vmp: 32.4, isc: 13.8, imp: 12.9, gVoc: -0.25, gPmp: -0.30, mpptMin: 150, mpptMax: 550, vdcMax: 600, iMax: 32, pAc: 4, tMin: 5, tMax: 45, tRise: 25, drop: 3, modules: 13, strings: 1 },
};

const row = (label, key, unit, show = (v) => v) => [label, `${show(SYSTEMS.A[key])} ${unit}`.trim(), `${show(SYSTEMS.B[key])} ${unit}`.trim()];
const signed = (v) => String(v).replace('-', '−');

export default {
  n: 2,
  version: 3,
  title: 'Matching the array to the inverter, and sizing cables',
  // Week 2 of the suggested timeline for the compliance and tender report (Studio 2, slide 4).
  tasks: [
    'Look through the example single line diagrams.',
    'Look through the Excel design spreadsheet.',
    'Finalise your rooftop location and resource assessment.',
    'Work on system sizing and layout, including the Excel spreadsheet.',
    'Start your PVsyst or SAM simulations and the system economics.',
    'Start the overall layout of the system.',
    'Start the standards compliance, lightning and wind load assessment.',
  ],
  systems: {
    names: ['System A', 'System B'],
    groups: [
      { name: 'Module', rows: [
        row('P<sub>mp</sub>', 'pmp', 'W'), row('V<sub>oc</sub>', 'voc', 'V'), row('V<sub>mp</sub>', 'vmp', 'V'),
        row('I<sub>sc</sub>', 'isc', 'A'), row('I<sub>mp</sub>', 'imp', 'A'),
        row('Coefficient of V<sub>oc</sub>', 'gVoc', '%/°C', signed), row('Coefficient of P<sub>max</sub>', 'gPmp', '%/°C', signed),
        ['Type', 'Monofacial, K<sub>I</sub> = 1', 'Monofacial, K<sub>I</sub> = 1'],
      ] },
      { name: 'Inverter', rows: [
        ['MPPT voltage window', '200 to 800 V', '150 to 550 V'],
        row('Maximum d.c. input voltage', 'vdcMax', 'V'), row('Maximum MPPT input current', 'iMax', 'A'), row('Rated a.c. power', 'pAc', 'kW'),
      ] },
      { name: 'Site and design', rows: [
        ['Ambient temperature', '0 to 40 °C', '5 to 45 °C'],
        row('Temperature rise of the cells', 'tRise', '°C'), row('Voltage drop in the d.c. cable', 'drop', '%'),
        ['Safety margins', '10% on the minimum MPPT voltage, 5% on the maximum voltages', 'the same'],
      ] },
    ],
  },
  steps: [
    {
      id: 'cell-temperatures',
      title: 'Pick the two cell temperatures',
      can: 'I can choose the temperatures that give the lowest and the highest array voltage.',
      source: 'Lecture 2, slides 5, 8 and 10.',
      project: 'These are the first three inputs of the PV Design Tool (T<sub>amb</sub> min, T<sub>amb</sub> max, T<sub>rise</sub>), for your own site.',
      system: 'A',
      q: {
        text: 'Which cell temperatures do you use for the lowest and the highest voltage of System A?',
        parts: [choice([
          right('65 °C for the lowest, 0 °C for the highest'),
          wrong('40 °C for the lowest, 0 °C for the highest', '40 °C is the air. Working cells sit about 25 °C above it.'),
          wrong('65 °C for the lowest, 25 °C for the highest', 'The temperature rise comes from sunlight. At dawn the cells are still at the air temperature, 0 °C.'),
          wrong('40 °C for the lowest, 25 °C for the highest', '40 °C is the air, not the working cells, and 25 °C is the test condition, not the coldest morning.'),
        ])],
      },
      right: 'Hot working cells give the lowest voltage. Cold cells at first light give the highest.',
      breakdown: [
        'Voltage falls as the cells heat up, so the lowest voltage is on the hottest cells and the highest on the coldest.',
        'Hottest: T<sub>cell</sub> = T<sub>amb</sub> + T<sub>rise</sub> = 40 + 25 = 65 °C.',
        'Coldest: a cold morning before the sun has warmed the array. T<sub>cell</sub> = T<sub>min</sub> = 0 °C.',
      ],
      retry: {
        system: 'B',
        text: 'Which cell temperatures do you use for System B?',
        parts: [
          number(70, '°C', [69.9, 70.1], [near(45, 0.1, '45 °C is the air. Add the 25 °C rise of working cells.')], 'For the lowest voltage'),
          number(5, '°C', [4.9, 5.1], [
            near(30, 0.1, 'The rise comes from sunlight. At dawn the cells are at the air temperature.'),
            near(25, 0.1, '25 °C is the test condition. Use the coldest morning at the site.'),
          ], 'For the highest voltage'),
        ],
        solution: ['Hottest cells: 45 + 25 = 70 °C.', 'Coldest cells: the minimum ambient temperature, 5 °C.'],
      },
    },

    {
      id: 'vmp-min',
      title: 'Find the lowest operating voltage of a module',
      can: 'I can correct V<sub>mp</sub> for the hottest cell temperature.',
      source: 'Lecture 2, slides 10 and 16.',
      project: 'This is the V_mp_min cell of the voltage window check in the PV Design Tool.',
      system: 'A',
      carried: 'Hottest cell temperature: 65 °C.',
      q: {
        text: 'What is the module’s V<sub>mp</sub> at 65 °C?',
        parts: [number('36.0', 'V', [35.95, 36.1], [
          near(37.37, 0.06, 'That uses the V<sub>oc</sub> coefficient. For V<sub>mp</sub> use the P<sub>max</sub> coefficient, the closest one the datasheet gives.'),
          near(39.7, 0.06, 'That uses the air temperature, 40 °C, in place of the cell temperature.'),
          near(47.77, 0.06, 'The sign is reversed. Hot cells lose voltage.'),
        ])],
      },
      right: '14% below the datasheet value, from temperature alone.',
      breakdown: [
        'V = V<sub>mp</sub> × [1 + γ × (T<sub>cell</sub> − 25)], with γ in %/°C written as a decimal.',
        'Datasheets rarely give a coefficient for V<sub>mp</sub>, so use the P<sub>max</sub> coefficient: γ = −0.0035.',
        'T<sub>cell</sub> − 25 = 65 − 25 = 40 °C.',
        'V = 41.9 × (1 − 0.0035 × 40) = 41.9 × 0.86 = 36.0 V.',
      ],
      retry: {
        system: 'B',
        carried: 'Hottest cell temperature: 70 °C.',
        text: 'What is the V<sub>mp</sub> of System B’s module at 70 °C?',
        parts: [number('28.0', 'V', [27.95, 28.1], [
          near(28.76, 0.06, 'That uses the V<sub>oc</sub> coefficient. Use the P<sub>max</sub> coefficient.'),
          near(30.46, 0.06, 'That uses the air temperature, 45 °C, in place of the cell temperature.'),
          near(36.77, 0.06, 'The sign is reversed. Hot cells lose voltage.'),
        ])],
        solution: ['T<sub>cell</sub> − 25 = 70 − 25 = 45 °C.', 'V = 32.4 × (1 − 0.0030 × 45) = 32.4 × 0.865 = 28.0 V.'],
      },
    },

    {
      id: 'min-modules',
      title: 'Find the minimum number of modules in a string',
      can: 'I can keep the string above the bottom of the MPPT window.',
      source: 'Lecture 2, slides 11 and 16.',
      project: 'The V_mp_min column of the PV Design Tool must show YES for your string length. Checking a calculation line by line is what you will do with your own spreadsheet.',
      system: 'A',
      carried: 'V<sub>mp</sub> at 65 °C: 36.03 V.',
      q: {
        text: 'A colleague worked out the minimum string length for System A. Which line is wrong, and what is the correct minimum?',
        example: 'A colleague worked out the minimum string length for System A, and one line is wrong.',
        parts: [
          choice([
            wrong('V<sub>mp</sub> of one module at 65 °C: 36.03 V', 'Line 1 is right: it is the value from the last step.'),
            wrong('At the inverter, after 3% cable drop: 0.97 × 36.03 = 34.95 V', 'Line 2 is right. The cable drop applies here, because the array is delivering current when it is hot.'),
            right('Lowest voltage the inverter needs: 200 V'),
            wrong('200 / 34.95 = 5.7, rounded up to 6 modules', 'Rounding up is right for a minimum. The error is earlier, in line 3.'),
          ], { fixed: true, numbered: true, label: 'The wrong line' }),
          number(7, 'modules', [7, 7], [
            near(6, 0, '220 / 34.95 = 6.29. Six modules fall short, so round up.'),
            near(5, 0, 'Use the 10% margin (220 V) and the voltage after cable drop (34.95 V), then round up.'),
          ], 'The correct minimum'),
        ],
      },
      right: 'With the 10% margin the target is 220 V. Six hot modules reach only 210 V.',
      breakdown: [
        'Voltage reaching the inverter, after 3% cable drop: 0.97 × 36.03 = 34.95 V per module.',
        'Inverter minimum with 10% margin: 1.1 × 200 = 220 V.',
        '220 / 34.95 = 6.29.',
        'Round up, because six would fall short: 7 modules.',
      ],
      retry: {
        system: 'B',
        carried: 'V<sub>mp</sub> at 70 °C: 28.03 V.',
        text: 'What is the minimum number of modules in a string for System B?',
        parts: [number(7, 'modules', [7, 7], [
          near(6, 0, '165 / 27.19 = 6.07. Six fall just short, so round up. Check the 10% margin too.'),
          near(5, 0, 'Use the 10% margin (165 V) and the voltage after cable drop (27.19 V), then round up.'),
        ])],
        solution: ['After 3% cable drop: 0.97 × 28.03 = 27.19 V per module.', 'Inverter minimum with 10% margin: 1.1 × 150 = 165 V.', '165 / 27.19 = 6.07, rounded up to 7 modules.'],
      },
    },

    {
      id: 'voc-max',
      title: 'Find the highest voltage of a module',
      can: 'I can correct V<sub>oc</sub> for the coldest cell temperature.',
      source: 'Lecture 2, slides 9 and 18.',
      project: 'This is the V_max cell of the voltage window check. It also sets the voltage rating of your cables, fuses and disconnectors.',
      system: 'A',
      carried: 'Coldest cell temperature: 0 °C.',
      q: {
        text: 'What is the module’s V<sub>oc</sub> at 0 °C?',
        parts: [number(53.2, 'V', [53.1, 53.2], [
          near(49.8, 0.04, 'That is V<sub>oc</sub> at 25 °C. The cells are 25 °C colder.'),
          near(46.44, 0.06, 'The sign is reversed. Cold cells gain voltage.'),
          near(51.57, 0.06, 'Cable drop does not apply. At open circuit no current flows, so the cable drops nothing.'),
          near(54.16, 0.06, 'That uses the P<sub>max</sub> coefficient. V<sub>oc</sub> has its own.'),
        ])],
      },
      right: 'Almost 7% above the datasheet value. This is the voltage the inverter input has to withstand.',
      breakdown: [
        'V = V<sub>oc</sub> × [1 + γ × (T<sub>cell</sub> − 25)], with γ = −0.0027.',
        'T<sub>cell</sub> − 25 = 0 − 25 = −25 °C.',
        'V = 49.8 × (1 + 0.0027 × 25) = 49.8 × 1.0675 = 53.2 V.',
        'No cable drop: at open circuit there is no current.',
      ],
      retry: {
        system: 'B',
        carried: 'Coldest cell temperature: 5 °C.',
        text: 'What is the V<sub>oc</sub> of System B’s module at 5 °C?',
        parts: [number(40.8, 'V', [40.8, 40.9], [
          near(38.9, 0.04, 'That is V<sub>oc</sub> at 25 °C. The cells are 20 °C colder.'),
          near(36.96, 0.06, 'The sign is reversed. Cold cells gain voltage.'),
          near(39.62, 0.06, 'Cable drop does not apply at open circuit.'),
        ])],
        solution: ['T<sub>cell</sub> − 25 = 5 − 25 = −20 °C.', 'V = 38.9 × (1 + 0.0025 × 20) = 38.9 × 1.05 = 40.8 V.'],
      },
    },

    {
      id: 'max-modules',
      title: 'Find the maximum number of modules in a string',
      can: 'I can check both upper voltage limits and keep the stricter one.',
      source: 'Lecture 2, slides 8, 11, 17 and 18.',
      project: 'The V_mp_max and V_max columns of the PV Design Tool must both show YES.',
      system: 'A',
      carried: 'V<sub>oc</sub> at 0 °C: 53.16 V.',
      q: {
        text: 'What is the largest number of modules in series for System A?',
        parts: [number(16, 'modules', [16, 16], [
          near(17, 0, 'That passes the V<sub>oc</sub> check but not the V<sub>mp</sub> check. Both must pass.'),
          near(18, 0, 'That rounds 17.9 up and skips the V<sub>mp</sub> check. A maximum always rounds down.'),
          near(19, 0, 'That uses V<sub>oc</sub> at 25 °C. Use the cold value, 53.16 V.'),
        ])],
      },
      right: 'The string can hold 7 to 16 modules. Here the top of the MPPT window is the tighter limit, ahead of the maximum input voltage.',
      breakdown: [
        'V<sub>oc</sub> limit: 0.95 × 1000 = 950 V. 950 / 53.16 = 17.9, so 17.',
        'Cold V<sub>mp</sub>: 41.9 × (1 + 0.0035 × 25) = 45.57 V.',
        'V<sub>mp</sub> limit: 0.95 × 800 = 760 V. 760 / 45.57 = 16.7, so 16.',
        'Round both down and take the smaller: 16 modules.',
      ],
      retry: {
        system: 'B',
        carried: 'V<sub>oc</sub> at 5 °C: 40.85 V.',
        text: 'What is the largest number of modules in series for System B?',
        parts: [number(13, 'modules', [13, 13], [
          near(14, 0, 'That rounds 13.9 up. A maximum always rounds down.'),
          near(15, 0, 'That is the V<sub>mp</sub> limit alone. The V<sub>oc</sub> limit is tighter here.'),
          near(16, 0, 'The 5% margin is missing, and the V<sub>oc</sub> limit is tighter.'),
        ])],
        solution: ['V<sub>oc</sub> limit: 0.95 × 600 = 570 V. 570 / 40.85 = 13.9, so 13.', 'Cold V<sub>mp</sub>: 32.4 × (1 + 0.0030 × 20) = 34.34 V. 0.95 × 550 = 522.5 V. 522.5 / 34.34 = 15.2, so 15.', 'The smaller is 13. Here the V<sub>oc</sub> limit decides.'],
      },
    },

    {
      id: 'parallel-strings',
      title: 'Find how many strings one MPPT input can take',
      can: 'I can match the array current to the inverter.',
      source: 'Lecture 2, slide 12.',
      project: 'This is the Max Current cell of the power and current check in the PV Design Tool.',
      system: 'A',
      q: {
        text: 'How many strings can be connected in parallel to one MPPT input of System A?',
        parts: [number(2, 'strings', [2, 2], [
          near(3, 0, 'That divides by I<sub>mp</sub>, or rounds 2.3 up. Use the worst case, 1.25 × I<sub>sc</sub>, and round down.'),
          near(1, 0, 'Two strings still fit: 2 × 17.375 = 34.75 A, under 40 A.'),
        ])],
      },
      right: 'Two strings give 34.75 A against the 40 A limit.',
      breakdown: [
        'Worst-case string current: I<sub>string max</sub> = 1.25 × K<sub>I</sub> × I<sub>sc</sub> = 1.25 × 1 × 13.9 = 17.375 A.',
        '40 / 17.375 = 2.3.',
        'Round down: 2 strings.',
      ],
      retry: {
        system: 'B',
        text: 'How many strings can be connected in parallel to one MPPT input of System B?',
        parts: [number(1, 'string', [1, 1], [
          near(2, 0, 'That divides by I<sub>mp</sub> or by I<sub>sc</sub> without the 1.25 factor. With it, 32 / 17.25 = 1.86.'),
        ])],
        solution: ['I<sub>string max</sub> = 1.25 × 1 × 13.8 = 17.25 A.', '32 / 17.25 = 1.86, rounded down to 1 string.'],
      },
    },

    {
      id: 'dc-ac-ratio',
      title: 'Check the array power against the inverter',
      can: 'I can find the DC to AC ratio and say whether the inverter is large enough.',
      source: 'Lecture 2, slides 3, 13 and 14.',
      project: 'This is the DC to AC ratio line of the system summary in the PV Design Tool, which allows up to 1.33.',
      system: 'A',
      carried: 'System A is built with 14 modules per string and 2 strings.',
      q: {
        text: 'What is the DC to AC ratio of System A, and is it within the limit of 1.33?',
        parts: [
          number(1.28, '', [1.28, 1.3], [
            near(0.779, 0.006, 'The ratio is upside down. It is array power over inverter power.'),
            near(0.642, 0.006, 'That is one string. Both strings feed the inverter.'),
          ], 'DC to AC ratio'),
          choice([right('Within the limit'), wrong('Over the limit', '1.28 is below 1.33.')], { fixed: true, label: 'Against 1.33' }),
        ],
      },
      right: 'The array is 28% larger than the inverter. In the few hours it could exceed 12 kW, the inverter clips the excess.',
      breakdown: [
        'Array power at STC: 14 × 2 × 550 W = 15,400 W.',
        'Inverter rated a.c. power: 12,000 W.',
        'Ratio = 15,400 / 12,000 = 1.28.',
        '1.28 is under 1.33, so the inverter is large enough.',
      ],
      retry: {
        system: 'B',
        carried: 'System B is built with 13 modules in 1 string.',
        text: 'What is the DC to AC ratio of System B, and is it within the limit of 1.33?',
        parts: [
          number(1.36, '', [1.35, 1.4], [near(0.736, 0.006, 'The ratio is upside down. It is array power over inverter power.')], 'DC to AC ratio'),
          choice([wrong('Within the limit', '1.36 is above 1.33.'), right('Over the limit')], { fixed: true, label: 'Against 1.33' }),
        ],
        solution: ['Array power at STC: 13 × 418 W = 5,434 W.', 'Ratio = 5,434 / 4,000 = 1.36.', '1.36 is over 1.33. A shorter string or a larger inverter is needed.'],
      },
    },

    {
      id: 'cable-ccc',
      title: 'Size a cable for current',
      can: 'I can find the current-carrying capacity a cable needs.',
      source: 'Lecture 2, slides 21, 22 and 24 to 26.',
      project: 'This is the minimum current rating of each cable in the PV Design Tool, and the cable schedule on your single line diagram.',
      q: {
        text: 'An array cable is protected by a 50 A fuse. It runs in a shared underground enclosure, with a derating factor of 0.7. What is the minimum current-carrying capacity to look for in the table?',
        parts: [number(71.4, 'A', [71, 72], [
          near(35, 0.1, 'Derating reduces what the cable can carry, so the table value has to be higher than 50 A. Divide by 0.7.'),
          near(50, 0.1, 'That is the rating the cable must keep after derating.'),
          near(62.5, 0.1, 'The 1.25 factor belongs to the string current. Here the fuse rating sets the current.'),
        ])],
      },
      right: 'A cable listed at 71.4 A or more still carries 50 A once derated.',
      breakdown: [
        'A protected cable is rated at the current rating of its overcurrent device: 50 A.',
        'Installed this way the cable carries only 0.7 of its table value.',
        'Table value needed: 50 / 0.7 = 71.4 A.',
        'The cable’s capacity must never be below the fuse rating, or the fuse cannot protect it.',
      ],
      retry: {
        text: 'A cable is protected by a 32 A breaker and has a derating factor of 0.8. What is the minimum current-carrying capacity to look for in the table?',
        parts: [number(40, 'A', [39.9, 40.1], [
          near(25.6, 0.1, 'Derating reduces what the cable can carry. Divide by 0.8.'),
          near(32, 0.1, 'That is the rating the cable must keep after derating.'),
        ])],
        solution: ['The cable must carry the breaker rating, 32 A, after derating.', 'Table value needed: 32 / 0.8 = 40 A.'],
      },
    },

    {
      id: 'voltage-drop',
      title: 'Check the voltage drop',
      can: 'I can calculate a d.c. voltage drop and judge it against AS/NZS 5033.',
      source: 'Lecture 2, slides 27, 28, 30 and 31. Studio 1, slide 38.',
      project: 'The voltage drop of every cable goes in the PV Design Tool and on your drawings.',
      q: {
        text: 'A string of 8 modules of System A (8 × 41.9 V = 335.2 V) runs 120 m, one way, to the inverter in 4 mm² copper cable. It carries 13.13 A. With ρ = 0.0183 Ω mm²/m, what is the voltage drop as a percentage, and how does it compare with AS/NZS 5033?',
        parts: [
          number(4.3, '%', [4.2, 4.4], [
            near(2.15, 0.06, 'The factor of 2 is missing. Current flows out and back, so the conductor is twice the route length.'),
            near(14.42, 0.1, 'That is the drop in volts. Divide by the string voltage, 335.2 V.'),
          ], 'Voltage drop'),
          choice([
            wrong('Within the 3% recommendation', '4.3% is above 3%.'),
            right('Allowed, but over the 3% recommendation'),
            wrong('Not allowed', '5% is the most the standard permits. 3% is what it recommends, and 4.3% sits between the two.'),
          ], { fixed: true, label: 'Against the standard' }),
        ],
      },
      right: 'It complies, but 4.3% of the string’s power is lost in the cable. A larger cable is worth pricing.',
      breakdown: [
        'V<sub>drop</sub> = 2 × L × I × ρ / A = 2 × 120 × 13.13 × 0.0183 / 4 = 14.4 V.',
        'As a share of the string voltage: 14.4 / 335.2 = 4.3%.',
        'AS/NZS 5033 permits no more than 5% and recommends 3%. 4.3% sits between the two.',
      ],
      retry: {
        text: 'The same run in 6 mm² cable. What is the voltage drop as a percentage, and how does it compare?',
        parts: [
          number(2.9, '%', [2.8, 2.9], [
            near(6.45, 0.06, 'That multiplies by 6/4. A larger cable drops less, so divide.'),
            near(9.61, 0.1, 'That is the drop in volts. Divide by the string voltage, 335.2 V.'),
            near(1.43, 0.04, 'The factor of 2 is missing.'),
          ], 'Voltage drop'),
          choice([
            right('Within the 3% recommendation'),
            wrong('Allowed, but over the 3% recommendation', '2.9% is under 3%.'),
            wrong('Not allowed', '2.9% is under both limits.'),
          ], { fixed: true, label: 'Against the standard' }),
        ],
        solution: ['V<sub>drop</sub> = 2 × 120 × 13.13 × 0.0183 / 6 = 9.6 V.', '9.6 / 335.2 = 2.9%, within the 3% recommendation.'],
      },
    },

    {
      id: 'software-limits',
      title: 'Know what the software leaves to you',
      can: 'I can say which parts of a design PVsyst and SAM do not work out.',
      source: 'Studio 2, slides 5, 9 and 10.',
      project: 'PVsyst or SAM gives the yield and the economics. The PV Design Tool holds the compliance calculations. You submit both.',
      q: {
        text: 'Which of these do you have to work out in your own Excel model, because PVsyst and SAM do not? Tick all that apply.',
        example: 'What you have to work out in your own Excel model, because PVsyst and SAM do not:',
        parts: [multi([
          { t: 'Cable sizes and their voltage drop', ok: true, why: 'The software does not size cables or calculate their voltage drop.' },
          { t: 'Protection ratings', ok: true, why: 'The software does not calculate protection ratings.' },
          { t: 'A first estimate of string length and strings per input', ok: true, why: 'The software warns about a mismatch, but you need your own estimate first to choose the equipment.' },
          { t: 'Annual energy yield', why: 'Annual yield is what the simulation produces.' },
          { t: 'The loss diagram', why: 'The loss diagram comes out of the simulation.' },
        ])],
      },
      right: 'The software simulates a design you give it. The detailed electrical design is yours.',
      breakdown: [
        'PVsyst and SAM take a site, a module, an inverter and a string layout, and simulate the energy.',
        'They do not size cables or calculate protection ratings.',
        'The earlier steps of this check are that missing part, and they are what the Excel model holds.',
      ],
      retry: {
        text: 'PVsyst accepts your layout of 16 modules per string without a warning. Which of these is still unchecked?',
        parts: [choice([
          right('Whether the 4 mm² string cable keeps the voltage drop under 3%'),
          wrong('Whether the string voltage fits the MPPT window', 'The software checks the string against the inverter’s voltage window, which is why it gave no warning.'),
          wrong('The annual energy yield', 'The simulation gives the yield.'),
        ])],
        solution: ['The software checked the string voltage and simulated the yield.', 'It did not size the cable, so the voltage drop is still yours to check.'],
      },
    },
  ],
};
