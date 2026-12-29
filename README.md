# Liwa Waterline

What do ten extra minutes at the pump look like?

Liwa Waterline is a free weekly irrigation message for date farms in Liwa Oasis, Al Dhafra. A 3D exhibit lets anyone turn the pump dial and see the water behind that advice.

Built for the Tatweer Hackathon, Track 1 (Environment), December 2026.......

**Live:** https://liwa-waterline.vercel.app

## The four screens

| Screen | Address | What it does |
| --- | --- | --- |
| Waterline | `#/waterline` | The stage. A small date farm with a glass tank on a 1 m² footprint. Turn the pump dial, or run the pump and stop it, and the tank shows the volume of that run next to a 1.70 m person. Reveal the farm plan and the difference lifts out as a slab. |
| Message | `#/message` | The weekly message the operator receives: block, days, minutes per run and litres per palm. English, Arabic and Urdu, with a spoken version and a manual WhatsApp handoff. |
| Minutes | `#/minutes` | How the minutes are worked out, line by line, with the block record open for editing. Change a value and the plan, the tank and the message all follow. |
| Pump log | `#/log` | The field evidence: what actually ran, day by day and as two periods compared like with like, what the owner and operator said, and one file to hand to the judges. |

The weekly message links to one more page, made for the operator's phone:

| Page | Address | What it does |
| --- | --- | --- |
| Run page | `#/run` | Speaks first, with little text. Plays the message in English, Arabic or Urdu and shows the minutes in large type. Start when the water opens; the phone says when to close it, then asks whether the water reached every palm. The answer goes into the pump log, and a "no" holds any cut. "Tell the owner" then opens WhatsApp with the result ready to send: minutes run against the plan and whether every palm got water, in Arabic and the operator's language. |

Everything on screen is driven by one block record. There is no second copy of the numbers for the 3D scene.

## On the stage

The Waterline screen is there to be handled, and none of this needs the room or a phone.

- **Run the pump.** The button under the dial runs the pump for the minutes on the dial. The pipes fill, water comes up in each palm's basin and the tank climbs. A strip under the scene counts the minute on the timer, the litres pumped and each palm's equal share of them. **Stop here** ends the run on the last whole minute and turns the dial back to it, so "where would you stop it?" can be answered by watching the water instead of reading a number. The pump also starts from its label in the scene, or by pressing the pump itself.
- **Five places to stand.** Dunes, Block, Grove, Pump and Tank, on the bar under the scene. During a run the camera goes over the block and then to the tank on its own, until a shot is picked by hand.
- **Look around.** Drag to turn the view, and scroll or pinch to zoom. Double-click the scene, or press the same shot again, to put the camera back where it was framed. A hint says so once and goes when the view is first moved.
- **Ask a palm.** Point at a palm, or tap it on a touch screen, and a note gives its share of the run on the dial, of the usual run and of a run in progress. The plan's share joins them only after the reveal.
- **Press the slab.** Once the dial is off the usual run, the slab opens the calculation behind the two runtimes.

## What testers told us

Two people outside the team tried Liwa Waterline for Milestone 3. An electrical engineer asked for graphs, so the Minutes and Pump log screens now have them. An imam in Al Ain Oasis told us the operator there had to open the water, walk off to check every tree and come back to close it, and that he wants the app to speak in his own language with little text. That became the run page. What each one said, what we changed and what we did not are in [docs/USER_TESTS.md](docs/USER_TESTS.md).

Before a farm test we also ran a simulated survey: 50 personas written by an AI model, not real people, answering from the text of the live screens. It is a rehearsal that ranks likely problems, not evidence of use. The results and where the simulation got it wrong are in [docs/SIMULATED_SURVEY.md](docs/SIMULATED_SURVEY.md).

## The room

The stage can take guesses from the audience and be driven from the presenter's phone. Press **Invite the room** on the Waterline screen, then **Open the room**.

- **Guessing.** The stage shows a QR code and a six-character code. A phone that scans it gets one slider and one button. Each phone holds one guess, which it can change until voting closes or the plan is revealed. No name and no account: a phone is a random id that lives for the tab.
- **On the stage.** Guesses are charted along the dial with the middle guess, and the most common ones are drawn as lines on the tank. The plan's minutes are not sent to any phone until the reveal, and then each phone is told how far its own guess sat from the plan.
- **Presenter phone.** **Pair my phone** swaps the QR code for a private one. The phone that scans it can turn the dial, run the pump and stop it, move the camera, reveal the plan, close voting and ask the room again. Pair before the laptop goes on the projector, since anyone who scans that code gets the same controls.
- **Without it.** The dial, the slider under it and locking in a guess on the stage work exactly as before. The room is an extra, not a dependency.

How the phones reach the laptop: there is still no backend of our own. Phones and the stage talk browser to browser over WebRTC, and the free public PeerJS broker (`0.peerjs.com`) introduces them. A second window of the same browser connects with no network at all. If the broker cannot be reached the stage says so and only same-browser windows can join. Venue Wi-Fi that blocks peer-to-peer traffic can stop phones from connecting, so test in the room beforehand. A room holds up to 500 guesses and ends when the stage tab is closed or reloaded.

The stage has to be opened from an address phones can reach, which means the deployed site rather than `localhost`. The panel warns when it is on an address phones cannot open.

## Run it

Needs Node 22.12 or newer.

```sh
npm install
npm run dev
```

Then open the address Vite prints, usually `http://localhost:5173`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm test` | Run the unit tests once |
| `npm run test:watch` | Run the tests on every change |
| `npm run typecheck` | Check types without building |
| `npm run build` | Type-check, then build to `dist/` |
| `npm run preview` | Serve the built `dist/` folder |

The build uses relative paths, so `dist/` can be opened from any static host or copied to the demo laptop and served without a network.

### If the 3D view will not run

The stage checks for WebGL 2 before loading the scene. Without it, or if the scene fails to load, the tank is drawn flat from the same record, and the dial and the pump run keep working. Add `?view=flat` to the address to force the flat tank on a laptop that struggles with 3D:

```
http://localhost:5173/?view=flat#/waterline
```

### Less motion, smaller screens

With the system's reduce-motion setting on, the camera cuts between shots instead of flying, and the opening descent, the idle sway, the birds and the dust are left out. Numbers change without counting. A pump run still plays, because the water is the content.

Below 980 px wide the stage stacks: the headline, the scene, the run strip and the camera bar, then the dial, the readout and the room panel. Starting the pump or revealing the plan from further down the page scrolls back up to the scene.

## Where the minutes come from

The brief's example block, worked by hand. The Minutes screen shows the same steps with live values.

| Step | Working | Result |
| --- | --- | --- |
| Crop coefficient from ground cover | 0.78 × 0.50 − 0.08 | 0.31 |
| Demand per palm per day | 0.31 × 4 mm × (8 m × 8 m) | 79.36 L |
| With the 1.5 study allowance | 79.36 × 1.5 | 119.04 L |
| Runtime for the valve | 119.04 L × 20 palms ÷ 60 L/min | 39.68 → 40 min |
| Against the usual run | (50 − 40) min × 60 L/min | 600 L |

On a 1 m² footprint 1,000 L stands one metre tall, so the usual 50-minute run is a 3 m column and the 600 L difference is a 60 cm slab.

The plan is built from seven dated ET0 values rather than one average day, then reviewed before it becomes a message. If the well-water salinity reading is missing or drainage has not been checked, a reduction is held and the worker keeps the usual run until someone checks. Too little water can leave salt around the roots.

The model lives in `src/model/` as plain functions with unit tests. It has no knowledge of React or three.js.

## What is real and what is not

This is a hackathon prototype. Read the numbers with that in mind.

- **The block is an illustration.** Block A's palms, spacing, flow and salinity readings are storyboard values from the brief, not measurements. The header and the Minutes screen say so until someone ticks that the values were measured on the pilot block.
- **The scene is the record, dressed.** The orchard has the block's palm count, up to 160 drawn, at its spacing, with crowns sized to its ground cover, and the water follows its flow and minutes. The dunes, the farmyard, the birds and the dust are scenery.
- **A pump run on the stage is a time-lapse.** It plays four pump minutes a second and counts litres as runtime × flow. No pump is switched and nothing is written to the pump log.
- **A palm's share is arithmetic.** The note on a palm is one run divided equally across the palms on the valve. It is not a measurement of what any one palm receives.
- **The rehearsal log is synthetic.** The Pump log screen starts empty. The ten example entries load only when asked for and every one carries a Synthetic tag, on screen and in the CSV.
- **Runtime × flow is an estimate.** A run logged without a meter reading is marked as an estimate. Meter readings are preferred when they exist.
- **Incomplete periods are not compared.** If any day in either period has no entry, the screen shows no difference at all rather than a flattering one. A day with no pumping must be logged as zero.
- **The slab is not a saving.** It is the difference between two schedules. A short before/after comparison has limited causal power, and water reduction remains unverified.
- **The Arabic and Urdu have been read through once.** On 19 December we went through both, in the weekly message and on the run page, and found them clear. No pump operator in Liwa has used them yet, and an operator's own words may differ.
- **The run page keeps its log on its own phone.** There is no server, so a run logged on the operator's phone stays in that phone's browser. The owner sees the log itself only on the same device or in an evidence file sent from it; what reaches the owner's phone is the result the operator sends with "Tell the owner". The alarm needs the page left open, and the spoken message needs the phone to have a voice for that language.
- **The farm record is sent nowhere.** There is no server of our own. The block record, pump log and feedback notes stay in the browser's local storage until the owner downloads them. The WhatsApp handoff opens WhatsApp with the text filled in. A person presses send.
- **The room is the one thing that crosses the network.** While a room is open, phones and the stage exchange the dial position, the block's name and usual minutes, and each phone's guess. Nothing from the pump log or the feedback notes is included, and none of it is stored anywhere. The PeerJS broker sees the room code in order to connect the two sides, and its relay may carry the messages when a direct connection is not possible.
- **Room guesses are not evidence.** They are a way to get an audience to commit before the reveal. They are not saved and never enter the pump log or the evidence file.

## Field protocol

The Pump log screen follows the brief's plan for one block, one owner and one operator.

1. **9–13 December, usual routine.** Log each start, stop, active valve, palm count and any missed run. Measure the block's flow under its usual valve settings.
2. **14–18 December, reviewed plan.** The owner checks the proposed schedule. The operator explains it back, then runs, changes or declines it.
3. **19 December, compare.** Report litres per palm per day for each complete period, with both totals, the signed difference and the date range.

Alongside the log, two questions are asked and the answers recorded by role, never by name. Owner: "Would you approve this run?" Operator: "Which block, for how long?"

The evidence file downloads all of it as JSON with the caveats written inside, so a figure cannot be lifted out without the conditions it was measured under.

## Project layout

```
src/
  model/        Irrigation maths, review rules, pump log, evidence file. Pure and tested.
  data/         The brief's example block, week of ET0, periods, rehearsal log, sources.
  i18n/         Message languages, the run page's words and Arabic plural forms.
  state/        One small store, its actions, the route, the saved record and the pump run's clock.
  remote/       The room: codes, votes, the phone-to-stage messages and both links.
  scene/        The 3D farm: dunes, palms, pipes and basins, pump, tank, birds, dust, camera.
  components/   Dial, readout, run strip, receipt, room panel, message preview, forms, tables.
  views/        The four screens and the two phone pages: joining the room, and the run page.
  lib/          Speech, the close-the-water alarm, downloads, easing, WebGL check.
  styles/       Colour and type tokens, shared controls, page layout.
```

The scene's geometry, camera and flight maths are plain functions with tests as well. The components only draw them.

Built with React, TypeScript, Vite, three.js through `@react-three/fiber`, and Vitest. The room uses PeerJS for the phone link and `uqr` for the QR code.

## Deploying

The site is a static build with no environment variables. The live copy is on Vercel, which detects Vite on its own. The repository is connected to the Vercel project, so every push to `main` rebuilds and replaces the live site, usually within a minute.

To deploy by hand from a linked checkout:

```sh
npx vercel --prod
```

Any static host works the same way: run `npm run build` and serve `dist/`.

## Suggesting a change

Open an issue at https://github.com/bilal-feroz/Liwa-WaterLine/issues and say which screen it is about. A screenshot helps.

## Sources

Numbered as in the concept brief and on the Minutes screen.

1. [Tatweer Hackathon, Edition 2](https://tatweerhackathon.com/hackathon). The environment challenge, official dates and two-person test.
2. [Al-Muaini et al. (2019), *Agricultural Water Management*](https://www.sciencedirect.com/science/article/pii/S0378377419305438). Commercial date farms in Abu Dhabi, canopy light interception and the 1.5 irrigation allowance.
3. [Al-Muaini et al. (2019), *Chronica Horticulturae* 59(4), p. 33](https://www.biosaline.org/sites/default/files/publicationsfile/ch5904.pdf#page=4). The relationship between fractional ground cover and the crop coefficient.
4. [Copernicus Sentinel-2 Products Specification, issue 15.1](https://sentinels.copernicus.eu/documents/d/sentinel/sentinel-2-products-specification-document-15_1). Spatial resolution of the visible and near-infrared bands.
5. [FAO, *Date Palm Cultivation*, chapter VII](https://www.fao.org/4/Y4360E/y4360e0b.htm). Irrigation scheduling and the distinction between well-water and soil salinity.
