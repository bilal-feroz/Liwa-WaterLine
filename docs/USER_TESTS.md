# User tests

Two people outside the team tried or reviewed Liwa Waterline for Milestone 3 (15 December 2026). This file records who they were, by role only, what they told us, and what we changed because of it. Nothing here is a field measurement, and no water saving has been measured.

## Tester 1: electrical engineer, 25, UAE national

**How:** he opened the live link and used it himself.

**What he asked for:**

- Visuals, such as pie charts or graphs.
- Information about the soil itself, such as pH, with AI deciding how much water is needed from it.
- Water temperature, if needed.

**What we changed:**

- The Minutes screen now shows one run as two bars: the usual run beside this week's message, in litres, with the difference a run and over the week. ([2b251ed](https://github.com/bilal-feroz/Liwa-WaterLine/commit/2b251ed))
- The Pump log screen now charts litres pumped each day, usual routine beside the reviewed plan. A day with no entry shows as an empty slot rather than a zero. ([95a7d08](https://github.com/bilal-feroz/Liwa-WaterLine/commit/95a7d08), [4f9c820](https://github.com/bilal-feroz/Liwa-WaterLine/commit/4f9c820))

We used bars rather than pie charts. Each chart compares amounts with each other, and bars on one baseline are easier to compare than slices.

**What we did not change, and why:**

- **Soil pH, with AI choosing the water.** The minutes come from a published model for date palms in Abu Dhabi: ground cover, reference evapotranspiration, a crop coefficient and an allowance. Every step is on screen so an owner can check it. We have no source that turns soil pH into minutes, so adding it would be a guess. The block record already takes a soil salinity reading (ECe) and asks for one when it is missing. Letting an AI pick the minutes would lose that line-by-line check, so it is a question for an agronomist rather than a code change.
- **Water temperature.** The model does not use it and we have no source that would, so it stays out.

## Tester 2: imam at a mosque in Al Ain Oasis, over 50

**How:** a phone call. He described how the water was run for the oasis trees near his mosque.

**What he told us, in our words:**

- An operator came to open the water, left, walked around to check that it had reached every tree, then came back to close it. It was too much manual work.
- He does not need much information. The app should speak to him in his own language, with little text.

**What we changed:**

- **A run page that speaks first** (`#/run`). It plays the weekly message out loud in English, Arabic or Urdu and shows the minutes in large type, with the rest of the text folded away. ([3c2ec4a](https://github.com/bilal-feroz/Liwa-WaterLine/commit/3c2ec4a))
- **It says when to close the water.** The operator presses Start when the water opens. The phone counts down from the start time, so the timer survives the screen sleeping or the page reloading. When time is up it says "Close the water now", beeps and vibrates until answered. ([b836ac5](https://github.com/bilal-feroz/Liwa-WaterLine/commit/b836ac5), [6c19e33](https://github.com/bilal-feroz/Liwa-WaterLine/commit/6c19e33))
- **It asks whether the water reached every palm.** The answer goes into the pump log with the minutes the water actually ran. ([4d2ebe4](https://github.com/bilal-feroz/Liwa-WaterLine/commit/4d2ebe4))
- **A "no" holds any cut.** If the newest answer says some palms stayed dry, the plan keeps the usual run and the message says the time stays until someone has checked the basins and the valve. A later "yes" clears it. ([8a9281a](https://github.com/bilal-feroz/Liwa-WaterLine/commit/8a9281a), [a1e78a2](https://github.com/bilal-feroz/Liwa-WaterLine/commit/a1e78a2))
- **The WhatsApp message links to the run page**, so the operator gets there in one tap. ([55415e0](https://github.com/bilal-feroz/Liwa-WaterLine/commit/55415e0))

**What we learned but have not solved:**

- The spoken message uses the phone's own voices. A phone with no Urdu or Arabic voice cannot speak it. The laptop we tested on has no Urdu voice, and the page says so in Urdu when that happens.
- His oasis is not a Liwa pump farm. The steps are the same (open, wait, check, close), but a Liwa operator still has to use the run page at a real valve.

## Still to test

- An owner and an operator on one real Liwa block, following the field protocol in the README.
- A Liwa operator using the Arabic or Urdu at a real valve. We read through both on 19 December and found them clear, but no operator has used them yet.
- The run page on an ordinary Android phone outdoors: whether the alarm is loud enough, and what happens when the screen locks.
