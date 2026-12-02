// Studio 1 check. Sources: Lecture 1 and Studio 1 (2026 decks), Commercial PV Project Brief 2026.
// The scenario is a warehouse roof in Sydney sized for a 100 kWp system.

import { choice, multi, number, near, sort, right, wrong } from './kit.js';

export default {
  n: 1,
  version: 3,
  title: 'PV basics and the design process',
  // Week 1 of the suggested timeline for the compliance and tender report (Studio 2, slide 4).
  tasks: [
    'Make sure you understand the design brief, and start asking questions.',
    'Find a suitable warehouse rooftop for your design.',
    'Assess the weather and irradiance data, and the roof: size, type and elevation.',
    'Download your building load profile, fill any missing data and scale it up.',
    'Start learning PVsyst or SAM.',
  ],
  steps: [
    {
      id: 'irradiation',
      title: 'Tell irradiance from irradiation',
      can: 'I can read a solar resource figure and say what it means.',
      source: 'Lecture 1, slides 31 and 38. Studio 1, slide 29.',
      project: 'The site and weather section of your report states the resource in kWh/m² per day, and the PV Design Tool takes it month by month in the same unit.',
      q: {
        text: 'The warehouse roof receives 5.2 kWh/m² on the plane of the array on an average day. Which statement is correct?',
        parts: [choice([
          right('The day delivers the same energy as 5.2 hours at 1 kW/m².'),
          wrong('The irradiance is 5.2 kW/m².', 'kW/m² is power at one instant: irradiance. kWh/m² is energy added up over time: irradiation.'),
          wrong('The sun is above the horizon for 5.2 hours.', 'The sun is up far longer. Peak sun hours squeeze the whole day’s energy into hours at 1 kW/m².'),
          wrong('Each module produces 5.2 kWh that day.', 'The figure is per square metre of sunlight, before module area and efficiency.'),
        ])],
      },
      right: '5.2 kWh/m² per day is 5.2 peak sun hours.',
      breakdown: [
        'Irradiance is power per area, in W/m² or kW/m². It changes through the day.',
        'Irradiation is that power added up over a period, in kWh/m² per day.',
        'One peak sun hour is 1 kWh/m². So 5.2 kWh/m² per day is 5.2 peak sun hours.',
      ],
      retry: {
        text: 'Irradiance averages 600 W/m² for 5 hours. What is the irradiation?',
        parts: [number('3.0', 'kWh/m²', [2.99, 3.01], [
          near(3000, 1, 'The power was left in W. 600 W/m² is 0.6 kW/m².'),
          near(120, 1, 'That divides. Energy is power multiplied by time.'),
          near(0.6, 0.01, 'That is the irradiance in kW/m². Multiply it by the 5 hours.'),
        ])],
        solution: ['600 W/m² = 0.6 kW/m².', '0.6 kW/m² × 5 h = 3.0 kWh/m².'],
      },
    },

    {
      id: 'sun-altitude',
      title: 'Find the sun’s altitude at midday',
      can: 'I can work out how high the sun is at solar noon for a site and a date.',
      source: 'Lecture 1, slides 33 to 35.',
      project: 'The brief asks for a layout that avoids self-shading. The low winter sun decides how far apart tilted rows must be.',
      q: {
        text: 'What is the sun’s altitude at solar noon over the warehouse (latitude 33.9° S) on the June solstice (δ = +23.45°)? Give the angle below 90°.',
        parts: [number(32.7, '°', [32.6, 32.7], [
          near(147.35, 0.1, 'That is what the formula gives. Above 90° the sun is in the opposite half of the sky, so report 180° − 147.35°.'),
          near(56.1, 0.06, 'That is the equinox, with δ = 0.'),
          near(79.55, 0.06, 'That is the December solstice (δ = −23.45°), or the latitude entered as positive. South is negative.'),
          near(100.45, 0.06, 'Check the signs: the latitude is −33.9° and δ is +23.45°.'),
        ])],
      },
      right: 'The winter sun is low. This is the date that decides row spacing and shading.',
      breakdown: [
        'γ = 90° − φ + δ, with φ negative for southern latitudes.',
        'γ = 90° − (−33.9°) + 23.45° = 147.35°.',
        'Above 90° the sun is in the northern sky. Altitude = 180° − 147.35° = 32.65°.',
      ],
      retry: {
        text: 'Brisbane (latitude 27.5° S) on the December solstice (δ = −23.45°). Give the angle below 90°.',
        parts: [number('86.0', '°', [85.9, 86.0], [
          near(94.05, 0.06, 'Above 90° the sun is in the opposite half of the sky. Report 180° − 94.05°.'),
          near(39.05, 0.06, 'That uses δ = +23.45°, the June value.'),
          near(62.5, 0.06, 'δ was left out.'),
        ])],
        solution: ['γ = 90° − (−27.5°) + (−23.45°) = 94.05°.', 'Above 90°, so the altitude is 180° − 94.05° = 85.95°.'],
      },
    },

    {
      id: 'series-parallel',
      title: 'Combine modules in series and in parallel',
      can: 'I can find the voltage and current of an array from one module.',
      source: 'Lecture 1, slides 42 and 43.',
      project: 'Modules per string and strings per MPPT input are the first design choices you enter in the PV Design Tool and show on the single line diagram.',
      q: {
        text: 'The module proposed for the roof has V<sub>mp</sub> = 41.0 V and I<sub>mp</sub> = 13.0 A. Ten modules form a string, and two strings are connected in parallel. What are the array’s voltage and current at maximum power?',
        parts: [choice([
          right('410 V and 26 A'),
          wrong('820 V and 13 A', 'The two strings are side by side, so their voltages do not add.'),
          wrong('410 V and 13 A', 'The second string adds its current.'),
          wrong('41 V and 260 A', 'That is all twenty modules in parallel.'),
        ])],
      },
      right: 'Series adds voltage. Parallel adds current.',
      breakdown: [
        'In series the current is the same and the voltages add: 10 × 41.0 V = 410 V at 13.0 A.',
        'In parallel the voltage is the same and the currents add: 2 × 13.0 A = 26 A at 410 V.',
      ],
      retry: {
        text: 'The same module, in three strings of eight.',
        parts: [
          number(328, 'V', [327.9, 328.1], [
            near(984, 1, 'That is all 24 modules in series. Only the eight in a string add their voltage.'),
            near(41, 0.1, 'That is one module. Eight in series add their voltages.'),
          ], 'Voltage'),
          number(39, 'A', [38.9, 39.1], [
            near(13, 0.1, 'That is one string. Three strings in parallel add their currents.'),
            near(104, 1, 'Only the three strings add current, not the eight modules in each.'),
          ], 'Current'),
        ],
        solution: ['Eight in series: 8 × 41.0 V = 328 V.', 'Three strings in parallel: 3 × 13.0 A = 39 A.'],
      },
    },

    {
      id: 'temperature',
      title: 'Say what temperature does to a module',
      can: 'I can predict how a crystalline silicon module behaves away from STC.',
      source: 'Lecture 1, slides 44 and 45.',
      project: 'Your string voltage has to stay inside the inverter’s limits on the coldest and the hottest day. Studio 2 turns this into the voltage window check.',
      q: {
        text: 'A 550 W module sits on the warehouse roof at 1000 W/m² with its cells at 65 °C. What does it produce?',
        parts: [choice([
          right('Less than 550 W, because voltage falls with temperature more than current rises.'),
          wrong('550 W, because the irradiance equals STC.', 'STC also fixes the cell temperature at 25 °C. These cells are 40 °C hotter.'),
          wrong('More than 550 W, because current rises with temperature.', 'I<sub>sc</sub> does rise a little, but V<sub>oc</sub> falls much more, so power drops.'),
          wrong('Nothing, because 65 °C is outside its operating range.', 'Modules work normally at this temperature, at reduced output.'),
        ])],
      },
      right: 'The rating is for a cell at 25 °C. A working module is almost never that cool.',
      breakdown: [
        'STC is 1000 W/m² with the cell at 25 °C. The datasheet power is measured there.',
        'As a cell heats up, I<sub>sc</sub> rises slightly and V<sub>oc</sub> falls markedly.',
        'Power is voltage times current, so the net effect is a loss.',
      ],
      retry: {
        text: 'When does a string reach its highest open-circuit voltage?',
        parts: [choice([
          right('On a cold, clear winter morning'),
          wrong('On a hot, clear summer afternoon', 'Hot cells have the lowest voltage.'),
          wrong('On a warm, overcast day', 'Warm cells and little light both keep the voltage down.'),
          wrong('It is the same every day', 'Voltage moves with cell temperature.'),
        ])],
        solution: ['Voltage rises as the cells get colder.', 'The coldest cells in full light are on a clear winter morning, before the sun has warmed the array.'],
      },
    },

    {
      id: 'shading',
      title: 'Predict the effect of shade',
      can: 'I can say what a bypass diode does when part of a module is shaded.',
      source: 'Lecture 1, slides 46 to 49. Studio 1, slides 31 to 33.',
      project: 'Your report has to deal with shade from roof objects, and with the choice between portrait and landscape mounting.',
      q: {
        text: 'A 60-cell module has three bypass diodes. A leaf covers one cell completely. What happens?',
        parts: [choice([
          right('The module loses about one third of its output.'),
          wrong('The module loses 1/60 of its output.', 'Cells in series carry the same current, so one shaded cell holds back every cell in its group.'),
          wrong('The module and its whole string produce nothing.', 'That is what would happen with no bypass diodes.'),
          wrong('Nothing changes, because the diode replaces the cell.', 'The diode carries the current around its group. Those 20 cells stop contributing.'),
        ])],
      },
      right: 'The diode takes out the 20 cells it protects, and the rest keep working.',
      breakdown: [
        'Cells in a module are in series, so the weakest cell limits the current.',
        'A shaded cell would be forced to carry current it cannot make. It heats up: a hot spot.',
        'Each bypass diode spans 20 cells. When one of them is shaded, the current goes through the diode instead.',
        'The module keeps two thirds of its voltage, and the string current is not held back.',
      ],
      retry: {
        text: 'In a conventional 60-cell module the three diode groups run side by side along the long edge. Morning shade covers the bottom row of cells. Which mounting loses less?',
        parts: [choice([
          right('Landscape'),
          wrong('Portrait', 'In portrait the bottom row crosses all three groups, so the whole module is bypassed.'),
          wrong('It makes no difference', 'The shaded row touches one group in landscape and all three in portrait.'),
        ])],
        solution: ['In landscape the bottom row lies inside one diode group, so one third of the module is lost.', 'In portrait the bottom row crosses all three groups, so the whole module is bypassed.'],
      },
    },

    {
      id: 'performance-ratio',
      title: 'Calculate the performance ratio',
      can: 'I can compare what a system produced with what the sun offered.',
      source: 'Lecture 1, slides 52 to 54.',
      project: 'The PV Design Tool reports a performance ratio for every month, and your report compares it with the simulation.',
      q: {
        text: 'The 100 kWp system receives 4.8 kWh/m² per day on the plane of the array. Over the year it delivers 143,000 kWh. What is its performance ratio?',
        parts: [number(0.82, '', [[0.81, 0.825], [81, 82.5]], [
          near(1.225, 0.006, 'The ratio is upside down. PR is actual over ideal, and it cannot exceed 1.'),
          near(0.163, 0.002, 'Dividing by 8760 hours gives the capacity factor.'),
          near(1430, 1, 'Dividing by the array size gives the specific yield.'),
          near(298, 1, 'The 365 days are missing from the ideal energy.'),
        ])],
      },
      right: '18% of the available energy went to temperature, soiling, mismatch, cables and the inverter.',
      breakdown: [
        'Ideal energy = P<sub>array</sub> at STC × H<sub>tilt</sub> = 100 kW × 4.8 h/day × 365 days = 175,200 kWh.',
        'PR = E<sub>sys</sub> / E<sub>ideal</sub> = 143,000 / 175,200 = 0.82.',
        'PR collects every loss in the system. It does not depend on how sunny the site is.',
      ],
      retry: {
        text: 'A 250 kWp system receives 5.0 kWh/m² per day and delivers 365,000 kWh in the year. What is its performance ratio?',
        parts: [number('0.80', '', [[0.795, 0.805], [79.5, 80.5]], [
          near(1.25, 0.006, 'The ratio is upside down. PR is actual over ideal.'),
          near(0.167, 0.002, 'Dividing by 8760 hours gives the capacity factor.'),
          near(1460, 1, 'Dividing by the array size gives the specific yield.'),
        ])],
        solution: ['Ideal energy = 250 kW × 5.0 h/day × 365 days = 456,250 kWh.', 'PR = 365,000 / 456,250 = 0.80.'],
      },
    },

    {
      id: 'yield-metrics',
      title: 'Calculate specific yield and capacity factor',
      can: 'I can turn annual energy into the two figures used to compare systems.',
      source: 'Lecture 1, slides 55 to 58.',
      project: 'Specific yield goes in the estimated performance section of your report, and it is the quickest sanity check on a simulation result.',
      q: {
        text: 'For the same system (100 kWp, 143,000 kWh per year), what are the specific yield and the capacity factor?',
        parts: [
          number(1430, 'kWh/kWp per year', [1429, 1431], [
            near(1752, 1, 'That comes from the ideal energy, before losses. Use the 143,000 kWh delivered.'),
            near(143000, 1, 'Specific yield is per kWp, so divide by the 100 kWp.'),
          ], 'Specific yield'),
          number(16.3, '%', [[16.3, 16.4], [0.163, 0.164]], [
            near(81.6, 0.9, 'That is the performance ratio. Capacity factor divides by all 8760 hours of the year.'),
            near(20, 0.1, 'That comes from the ideal energy, before losses.'),
          ], 'Capacity factor'),
        ],
      },
      right: 'PR is 0.82 but the capacity factor is 16%, because it counts every hour of the year, night included.',
      breakdown: [
        'SY = E<sub>sys</sub> / P<sub>array</sub> = 143,000 / 100 = 1,430 kWh/kWp per year.',
        'CF = E<sub>sys</sub> / (P<sub>array</sub> × 8760 h) = 1,430 / 8760 = 16.3%.',
        'A shortcut: SY = H<sub>tilt</sub> × PR = 4.8 × 365 × 0.816.',
      ],
      retry: {
        text: 'A site has 5.0 kWh/m² per day and the system’s PR is 0.80. What are the specific yield and the capacity factor?',
        parts: [
          number(1460, 'kWh/kWp per year', [1459, 1461], [
            near(1825, 1, 'The PR was left out.'),
            near(4, 0.01, 'That is one day. Multiply by 365.'),
          ], 'Specific yield'),
          number(16.7, '%', [[16.6, 16.7], [0.166, 0.167]], [
            near(80, 0.5, 'That is the performance ratio. Capacity factor divides by all 8760 hours.'),
            near(20.8, 0.1, 'The PR was left out.'),
          ], 'Capacity factor'),
        ],
        solution: ['SY = H<sub>tilt</sub> × PR = 5.0 × 365 × 0.80 = 1,460 kWh/kWp per year.', 'CF = 1,460 / 8760 = 16.7%.'],
      },
    },

    {
      id: 'limiting-criterion',
      title: 'Find the criterion that limits the design',
      can: 'I can tell which constraint sets the size of a grid-connected system.',
      source: 'Studio 1, slides 27 and 28.',
      project: 'The Viability Check asks for your project objective and a preliminary array size. Your system must not export, so the building’s load can be the limit even when the roof has room.',
      q: {
        text: 'The roof has room for 180 kWp. The client’s budget covers 120 kWp. Matching their annual energy use without export would take 165 kWp. What size do you design for?',
        parts: [choice([
          right('120 kWp'),
          wrong('180 kWp', 'The roof allows it, but the client cannot pay for it.'),
          wrong('165 kWp', 'The load would use it, but the budget stops at 120 kWp.'),
          wrong('155 kWp, the average', 'A design has to satisfy every limit, so it follows the smallest one.'),
        ])],
      },
      right: 'The tightest of the three limits sets the size. Here it is the budget.',
      breakdown: [
        'A grid-connected system is sized by one of three limits: annual energy use, budget, or available area.',
        'Work out the size each limit allows.',
        'The smallest is the one that binds.',
      ],
      retry: {
        text: 'The roof has room for 90 kWp, the budget covers 140 kWp, and the energy use would take 110 kWp. What size do you design for?',
        parts: [number(90, 'kWp', [89.9, 90.1], [
          near(110, 0.1, 'The load would use it, but only 90 kWp fits on the roof.'),
          near(140, 0.1, 'The budget allows it, but only 90 kWp fits on the roof.'),
        ])],
        solution: ['The three limits allow 90, 140 and 110 kWp.', 'The smallest binds: 90 kWp, set by the roof area.'],
      },
    },

    {
      id: 'design-process',
      title: 'Place each task in the design process',
      can: 'I can say which of the five design steps a task belongs to.',
      source: 'Studio 1, slides 26 and 29 to 42.',
      project: 'The Viability Check covers steps 1 and 2 and a first pass at step 3. The tender report follows the same five steps.',
      q: {
        text: 'Put each task under its design step.',
        example: 'Seven tasks, each under its design step.',
        parts: [sort(
          ['1. Design criteria', '2. Site audit', '3. Sizing and matching', '4. Estimating cost', '5. Reviewing and optimising'],
          [
            { t: 'Measure the usable roof area and note the roof material', g: 1, why: 'The roof area and material are facts about the site: site audit.' },
            { t: 'Choose the number of modules per string', g: 2, why: 'Modules per string is sizing and matching.' },
            { t: 'Decide whether the roof, the budget or the load sets the size', g: 0, why: 'Which limit sets the size is a design criterion, settled first.' },
            { t: 'Compare LCOE for two tilt angles', g: 4, why: 'Comparing LCOE between options is reviewing and optimising.' },
            { t: 'Mark the cable route from the inverters to the main switchboard', g: 1, why: 'The cable route is found on site: site audit. You cannot size a cable without its length.' },
            { t: 'Work out the installed cost per watt', g: 3, why: 'Cost per watt is estimating cost.' },
            { t: 'Find the wind region', g: 1, why: 'The wind region belongs to the site: site audit.' },
          ],
        )],
      },
      right: 'The audit gathers the facts about the site. Sizing, costing and review build on them.',
      breakdown: [
        'Establish the design criteria.',
        'Audit the site: resource, shading, roof, wind, equipment locations, cable routes.',
        'Size and match the components.',
        'Estimate the cost.',
        'Review, optimise and iterate.',
      ],
      retry: {
        text: 'You find that the cable run to the main switchboard is 80 m, twice what you assumed. Which steps do you revisit?',
        parts: [choice([
          right('Steps 3, 4 and 5'),
          wrong('None, because the audit is finished', 'The design is iterative. A changed site fact flows through everything built on it.'),
          wrong('Step 1 only', 'The criteria have not changed. The sizing that used the cable length has.'),
        ])],
        solution: ['The cable is resized for the longer run: step 3.', 'A larger or longer cable changes the cost: step 4.', 'The design is reviewed again with the new figures: step 5.'],
      },
    },

    {
      id: 'load-scaling',
      title: 'Scale the building load',
      can: 'I can scale the load data I was given to the energy intensity the brief requires.',
      source: 'Studio 1, slides 43 and 44. Commercial PV Project Brief, section 3.',
      project: 'This is the first thing to do with your load file, and the Viability Check asks for the annual consumption that results.',
      q: {
        text: 'Your warehouse has a floor area of 6,000 m². The load file adds up to 960,000 kWh over the year. The brief requires 240 kWh/m² per year. By what factor do you multiply every interval?',
        parts: [number(1.5, '', [1.49, 1.51], [
          near(0.667, 0.007, 'The ratio is upside down. The target is above the present load, so the factor is above 1.'),
          near(160, 1, 'That is the present intensity, 960,000 / 6,000.'),
          near(1440000, 10, 'That is the target annual energy. Divide it by the present 960,000 kWh.'),
        ])],
      },
      right: 'Every interval is multiplied by the same factor, so the shape of the day stays and only its size changes.',
      breakdown: [
        'Target annual energy = 240 kWh/m² × 6,000 m² = 1,440,000 kWh.',
        'Scale factor = target / present = 1,440,000 / 960,000 = 1.5.',
        'Fill any missing intervals first, then multiply every interval by 1.5.',
      ],
      retry: {
        text: 'A floor area of 4,500 m² and a load file total of 1,350,000 kWh. By what factor do you multiply every interval?',
        parts: [number(0.8, '', [0.79, 0.81], [
          near(1.25, 0.01, 'The ratio is upside down. This building uses more than the target, so the factor is below 1.'),
          near(300, 1, 'That is the present intensity, 1,350,000 / 4,500.'),
          near(1080000, 10, 'That is the target annual energy. Divide it by the present 1,350,000 kWh.'),
        ])],
        solution: ['Target annual energy = 240 kWh/m² × 4,500 m² = 1,080,000 kWh.', 'Scale factor = 1,080,000 / 1,350,000 = 0.8.'],
      },
    },
  ],
};
