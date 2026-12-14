<!-- kb: {"kind": "elevator", "references": [{"robot": "1678-2025"}, {"robot": "5940-2025"}, {"robot": "5460-2025"}, {"robot": "3005-2025"}, {"robot": "3005-2025-block"}]} -->
# Elevator: a carriage raised on stages

## What it is

A vertical lift: a fixed tower and one or more stages sliding in it, raising a carriage that carries the scoring mechanism. In 2025 Reefscape it reached the REEF from L1 (trough front edge at 18") to L4 (top at 72"), and the NET (76"). Robots start at most 42" tall, so every studied robot extends in the match. All four studied Reefscape robots carry a pivoting or sliding end effector on the carriage:
- a wrist (1678, 5940);
- a long arm (5460);
- a side-to-side "laterator" (3005).

**Riggings seen:**
- **Continuous:** the carriage and the stages move together through one rope, belt or chain path, so one drive moves all stages. Used by:
  - 1678: Dyneema rope wound on a drum;
  - 5460: HTD belt;
  - 3005: #25 chain.
- **Cascade:** each stage is pulled up by the one below it. 5940 uses #25 chain for the first stage and Dyneema runs for the second. It is fast: full height in 0.5 s.

Rigging is a team preference: 3005 chose chain "mostly due to familiarity" (CD 504887 post 8).

## Typical parts

- **Stages:** two moving stages (1678, 5940, 5460), or a tower with three moving stages (3005). Most are 2x1 tube. 5460 makes its carriage of laser-cut sheet plates around a machined tube.
- **Bearings:** bought bearing blocks on every studied robot:
  - WCP inline clamping blocks (1678: 8);
  - WCP inline blocks (5460);
  - SDS blocks (5940);
  - REV MAXLift end-mount blocks (3005: 12).

  5460's advice: "Buy pre made bearing blocks when applicable."
- **Drive:**
  - two Kraken X60s at 3:1 to a rope drum (1678) or at 7:1 to #25 chain (5940);
  - two Kraken X60s (5460);
  - three NEO Vortex in a gearbox built into a 2x1 tube (3005).
- **Tension:**
  - a rolling spring tensioner on chain (5940);
  - fixed-length belts with no take-up spring (5460: the runs are parallel to the tubes, so the path never changes length);
  - a ratchet plate is 5460's choice where there's room;
  - 5940 tensions its cascade ropes with WCP ratchet blocks.
- **Counterbalance:** two 10 lb constant-force springs (5940). Or none, with low ballast instead: 5460 removed its springs and put weight plates in the bumpers (about 30 lb), to stay stable with a 20+ lb carriage and arm at full height.
- **Hard stops:**
  - a pocketed 7075 plate under the elevator (1678);
  - bearings that land on gussets, first Markforged Onyx, then MaxComposite to save weight (3005).
- **Sensing:** a magnetic limit switch at home (3005's "2M: Home Sensor") and an "Auto Carriage Stop".
- **Cable management:**
  - a cable chain up the tower: 5940's is modelled straight at full length and stands far above the robot in the CAD;
  - drag chains on the tower and the laterator (3005), with the wires themselves routed in CAD from the block stage on.

## Dimensions seen

- **Time to full height:** 0.5 s (5940, cascade).
- **Ratios:** 3:1 to a drum (1678); 7:1 to #25 chain (5940).
- **Chain:** 313 links of #25 (5940); two chain sweeps of about 853 and 885 links (3005).
- **Travel per stage:** 24" (3005's STAGE 1 MOTION slider limits, −24.25" to −0.25").
- **Bearing spacing:** 6" or more centre to centre on each stage (5460).
- **Carriage plus arm:** 20+ lb (5460).

## Fit checklist

- **Reach every target from the start envelope:** the stowed height is under 42", the top scoring height reaches L4 (72") with the end effector's offset, and the NET (76") if the robot scores algae.
- **Choose the rigging, then the drive:** continuous for one drive moving every stage, cascade for speed. Size the motors and ratio for time to height (5940: 0.5 s with two X60s at 7:1).
- **Bearings bought, spaced 6" or more per stage.** Brace the tower against racking into a parallelogram (5460's rear cross bar) and tie its base to the chassis with large gussets.
- **Tension that holds:**
  - Belts or chain parallel to the tubes need no take-up.
  - Otherwise fit a rolling tensioner (5940) or a ratchet plate.
  - Check that the hard stops can't rub the next stage (5460 had to sand theirs).
- **Hard stops at both ends,** and a home sensor.
- **Mass and centre of gravity:** counterbalance (constant-force springs) or ballast low. Check stability with the carriage and arm at full height.
- **Wires:** route a cable chain or drag chain up the tower. Model it in its real path, not straight at full length (5940).
- **Block CAD:** give every stage a limited slider in the block assembly, so reach and clearances are checked in motion (3005-2025-block).

## Reference robots

- **1678-2025, continuous rope on a drum:** `1678-2025-b-0700-elevator-and-pivot-*`, `robot-right` (the drum low in the base). CD thread 502199, posts 9–12.
- **5940-2025, cascade on chain and Dyneema:** `a-0200-elevator-*`, `main-right` (the cable chain standing straight). Binder p.7–8.
- **5460-2025, continuous belt, very stiff:** `5460-frc25-201-a01-*`, `main-iso`. CD thread 493541, posts 20, 30 and 39.
- **3005-2025, continuous chain on REV MAXLift, three stages:**
  - the detail: `2-elevator-*` and `robot-right` (the wires running down the tower);
  - the block: `block-cad-elevator-*` in 3005-2025-block, with limited sliders;
  - CD thread 504887, posts 8, 10 and 12.
