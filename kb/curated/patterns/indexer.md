<!-- kb: {"kind": "indexer", "references": [{"robot": "1987-2026"}, {"robot": "4946-2026"}, {"robot": "359-2026"}, {"robot": "2910-2026-reblitz"}, {"robot": "469-2026"}]} -->
# Indexer: hopper to shooter

## What it is

The indexer moves stored game pieces from the hopper to the shooter, about as fast as the shooter can fire them. For many balls (2026 REBUILT fuel), studied robots use two archetypes.

- **Dye rotor.** Named after the Dye Rotor paintball loader; teams also say "spindexer". A ring or disc turns under a round hopper inside a fixed circular wall. A hook or spinner riding on it pushes balls into a centre column, and they go up the column to a turret on the robot's vertical axis. Balls queue in parallel round the ring and don't have to form one file, so it is the fastest option, but also the most complex. 4946 and 1987 both credit 125's 2017 robot.
- **Roller floor and feeder.** A floor of rollers carries balls to one side. A conveyor, tunnel or row of wheels then lifts them into a fixed or turreted shooter (359, 2910, 469). It is simpler, and it suits a box frame and a wide shooter.

## Typical parts

- **Dye rotor:**
  - The rotor turns on a large thin-section or "lazy susan" bearing: 1987 on 7" and 3.5" ID X-Contact bearings, 4946 on a 10" ring.
  - It is driven from the drivetrain through chain or belt and a 20 DP stage: 1987 at 20.67:1 by a Kraken X60, 4946 through a 30T:140T HTD 15 mm belt.
  - **Hook or spinner feed wheels:** the 1987 feed wheels run at 95 rps, driven coaxially (#25 chain and enclosed 15t bevel gears up through the column). On 4946, two motors ride the rotor and are fed through a slip ring.
  - **Wall:** fixed, printed and modular (12 clock-numbered segments on 1987), bolted to the brainpan. Printed diverters funnel balls in, and printed shells cover gears and pulleys where balls jam.
  - **Centre column:** printed, reinforced with aluminium rods to carry the turret (1987). Print in ESD-safe material where balls rub: 1987 used PA612-ESD.
  - **Wiring:** a slip ring at the rotor's centre, or an umbilical up a single superstructure tube to the turret (1987's 1.5x1.5 "cell tower").
- **Roller floor:** polycarbonate or aluminium tube rollers, often "latheless" (printed HTD endcaps in cut tube, 359). Next comes either a kicker of 2–2.25" Stealth or compliant wheels (359, 2910) or a conveyor tunnel (359). Each stage gets a Kraken X44 or X60.

## Dimensions seen

- **Dye rotor diameter:** 22" (1987, "about as big as we could reasonably get" in a box frame); 35" hopper with an 11" turret (4946's round frame). The 11" leaves room for two balls between the hopper wall and the turret wall.
- **Throughput:**
  - 1987 rated 18 fuel/s at 2.5 rps, with 8 fuel in the ring, and saw 8–13 per second effective early in the season.
  - 4946 worked out the theory: a ball falls 6" in 0.2 s, so single file runs about 5 per second, against about 40 per second for roughly 8 rotor slots refilling in parallel.
- **Capacity:** 50 fuel in 1987's hopper.
- **Roller floors:** 23.875" polycarbonate rollers (359); 9 × 2.25" compliant wheels across a 23" drum (2910).

## Fit checklist

- **Size the hopper.** Work out the rotor or hopper diameter and the turret or column diameter from the ball size. Leave whole-ball gaps (two balls between the wall and the column on 4946); a gap of a ball and a half jams.
- **Keep structure out.** Nothing fixed may cross the rotor's sweep. The only superstructure behind it is one thin column, with the turret low (1987: 4.25"). Electronics go under the brainpan.
- **Every gear, sprocket and pulley near the ball path is covered.** Printed shells or walls.
- **Wire it.** Each motor that turns with the rotor gets power and CAN across the rotation through a slip ring, or the motors stay off the rotor and drive coaxially from below.
- **Reverse it.** The rotor can run backwards to clear jams; the hook is wedge-shaped (1987).
- **Pull it out.** The rotor assembly comes out as a unit on its own plate.
- **Check the feed rate.** The indexer's feed rate is at least the shooter's fire rate, and each stage can be stopped or reversed independently.

## Reference robots

- **1987-2026 ("Cyclone"), dye rotor in a box frame:**
  - `robot-top` shows the round hopper in the square frame;
  - `hopper-*` the centre column and the hook with its feed wheels;
  - `drive-train-assembly-*` the wall and the coaxial gearbox;
  - Chief Delphi release thread 524348 (tech book p.10, "Hopper & Dye Rotor").
- **4946-2026, dye rotor in a round frame:** a pocketed disc on a 10" bearing, with GAv3 as the spinner (`main-top`, `drivetrain-*`). The binder (p.7–8) has the sizing and throughput reasoning.
- **359-2026, roller floor:** latheless polycarbonate roller floor, bottom and top conveyors through a tunnel, and a kicker into a corner turret (`drivebase-assembly-*`).
- **2910-2026-reblitz, roller floor:** sprocket-hub roller floor, then a row of compliant wheels into a full-width drum (`32-r2-shooter-feeder-*`).
- **469-2026, roller floor:** SHT4000_V2 stub rollers into a turret.
