# Liwa Waterline

What do ten extra minutes at the pump look like?

Liwa Waterline is a free weekly irrigation message for date farms in Liwa Oasis, Al Dhafra. A 3D exhibit lets anyone turn the pump dial and see the water behind that advice.

Built for the Tatweer Hackathon, Track 1 (Environment), December 2026.

## The four screens

| Screen | Address | What it does |
| --- | --- | --- |
| Waterline | `#/waterline` | The stage. A small date farm with a glass tank on a 1 m² footprint. Turn the pump dial and the tank shows the volume of that run next to a 1.70 m person. Reveal the farm plan and the difference lifts out as a slab. |
| Message | `#/message` | The weekly message the operator receives: block, days, minutes per run and litres per palm. English, Arabic and Urdu, with a spoken version and a manual WhatsApp handoff. |
| Minutes | `#/minutes` | How the minutes are worked out, line by line, with the block record open for editing. Change a value and the plan, the tank and the message all follow. |
| Pump log | `#/log` | The field evidence: what actually ran, two periods compared like with like, what the owner and operator said, and one file to hand to the judges. |

Everything on screen is driven by one block record. There is no second copy of the numbers for the 3D scene.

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

The stage checks for WebGL 2 before loading the scene. Without it, or if the scene fails to load, the tank is drawn flat from the same record and the dial keeps working. Add `?view=flat` to the address to force the flat tank on a laptop that struggles with 3D:

```
http://localhost:5173/?view=flat#/waterline
```
