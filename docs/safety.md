# Safety guide

Read this before you build the machine or connect a printer. A converted printer moves by itself, and it contains a power supply that can kill.

> **This is a prototype.** The firmware has passed its tests in simulation, but it has not run on a real printer yet. Nobody has built the full set of parts. Expect surprises, and stay close.

## Electricity

- **Unplug the printer from the wall and wait a minute** before you open it or touch any wire. Switching it off is not enough.
- The metal power supply box carries **wall voltage** on some of its screw terminals. Never touch them, and never open the box itself.
- If you haven't wired a power supply before, ask someone who has, or a qualified electrician.
- Fit the 2 amp fuse shown in the [wiring guide](https://loopscript-one.vercel.app/#/build/wiring). It is there to stop a fault from starting a fire.
- **Installing with an Arduino (1.1.4 boards):** while the six wires are on, keep the printer unplugged from the wall and its own USB cable out. The Arduino must be the only thing that powers the board. Unplug the Arduino before you take the wires off.
- Put the covers back on before you plug the printer in.
- Stop using the machine if you smell burning, see smoke, or find a hot or damaged wire.

## Heat

Loopscript never heats anything, and the guide has you unplug both heaters. Until you have done that, treat the nozzle and the bed as hot. They can burn you long after a print.

If you put the printer's old firmware back, connect both heaters **and** both temperature sensors again before you heat anything.

## Moving parts

- Keep fingers, hair, jewelry, sleeves and cables away while it is on. The motors don't feel a hand in the way.
- **Know how to stop it.** Press **Stop** in Loopscript, or switch the printer off. Keep a hand near the power switch the first time.
- Try every new design with one card before you start a loop.
- **Don't leave it running alone.** That includes endless jobs, and jobs that run from the memory card.

## Small parts and materials

- The 8 mm magnets are strong. **Swallowed magnets can cause fatal injuries.** Keep them away from children and pets, and get medical help at once if one is swallowed.
- Keep strong magnets away from pacemakers and other medical implants.
- Wear eye protection when you cut or drill. Let soldering irons and heated inserts cool. Use glue with fresh air.
- Printed parts can crack. Check them now and then, and replace any that are damaged.

## Children

This is a machine for adults. Children should only be near it with an adult watching.

## If something goes wrong

1. Switch the printer off and pull the plug out of the wall.
2. For an injury or a fire, call your local emergency number.
3. Don't use the machine again until you have found the cause.
4. Tell us what happened on the [issues page](https://github.com/sahajp0618-pixel/loopscript/issues), so others can avoid it.

This guide can't cover every danger. If something doesn't look safe, stop.
