# KUNG FU — 3D Air Balance Dojo

Walk a TRACE 3D Plus operating-room suite and download the air-balance skill the way Neo downloads kung fu.

Combined from:

- [AI4CAD-3D](https://github.com/ogu83/AI4CAD-3D) — walk-in-the-building camera, rooms, layers
- [Trane TRACE 3D Plus Air Balance VBA Spreadsheet](https://github.com/DerekEubanks/Trane-Trace-3D-Plus-Air-Balance-VBA-Spreadsheet) (MIT) — SA/RA/EA/OA, pressurization, ASHRAE 170, psychrometrics

The CAD app is the spatial metaphor. The spreadsheet is the knowledge pack. The product is a trainer that multiplies the senior commissioning engineer.

## Run

```bash
npm install
npm run dev
```

Read the floor plan, click **Walk the floor**, then follow the yellow tape.

| Key | Action |
| --- | --- |
| WASD or arrows | Walk |
| Click + drag / click to lock mouse | Look |
| Shift | Sprint |
| E | Check the box in this room |
| F / Alt+↑↓ / C | AHU on-off, setpoint, drain (at the air handler) |

## What the trainee checks

OR and corridor numbers are from the workbook `Air` sheet (`Operating Room Suite_Recovery_2025-01-16`, TRACE 3D Plus 7.00). Recovery and soiled holding are labeled curriculum extras.

1. **ORs push air out** — 4,300 SA / 4,145 RA / +155 CFM
2. **The hallway takes that extra air** — corridor −1,550 CFM
3. **Recovery is not an OR** — ~6 ACH, no +0.02
4. **Soiled holding pulls air in** — 400 SA / 550 EA, dirty exhaust
5. **The air handler conditions the whole floor** — 17% OA mixed at the unit, 44°F coil, 62°F reheat

When all five land: *I know kung fu. I know air balance.*

## Layout on disk

```
C:\Users\DPall\Downloads\test-3d\
  test\                 AI4CAD-3D (architect CAD)
  trane-air-balance\    TRACE air-balance VBA workbook
  kungfu-3d\            this trainer
```
