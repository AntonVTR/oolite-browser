// Double-tap zoom guard, floating stick, debounce, button-column fit scale.
// Run: node tests/test-touch.mjs
import assert from 'node:assert';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { blocksDoubleTap, grabsStick, debounce, fitScale } = await import(join(root, 'web/src/touch.js'));

const control = { closest: () => ({}) };   // stands in for <button>/<a>/<input>
const surface = { closest: () => null };   // canvas, market background
const last = { t: 1000, x: 200, y: 300 };

// fast second tap in the same spot → the zoom must be swallowed
assert.equal(blocksDoubleTap(1150, last, 210, 310, surface), true);
// too slow, or a different part of the screen → leave the tap alone
assert.equal(blocksDoubleTap(1400, last, 210, 310, surface), false);
assert.equal(blocksDoubleTap(1150, last, 400, 300, surface), false);
// a second tap on a control keeps its click (market BUY, TAP TO START)
assert.equal(blocksDoubleTap(1150, last, 210, 310, control), false);

// Floating stick: a touch in the left half of empty space grabs it there.
const touchAt = (x, target = surface) => ({ pointerType: 'touch', clientX: x, clientY: 300, target });
assert.equal(grabsStick(touchAt(100), 800), true, 'left half grabs');
assert.equal(grabsStick(touchAt(700), 800), false, 'right half never grabs');
assert.equal(grabsStick(touchAt(100, control), 800), false, 'a control keeps its tap');
assert.equal(grabsStick({ pointerType: 'mouse', clientX: 100, clientY: 300, target: surface }, 800),
  false, 'mouse keeps steering through the canvas');
assert.equal(grabsStick(touchAt(100), 800, () => true), false, 'a radar tap zooms instead');
assert.equal(grabsStick(touchAt(100), 800, () => false), true, 'off-radar still grabs');

// Software debounce: one accepted press per window per control, so a ghost
// pointerdown cannot fire a one-shot (TGT, JUMP, LASER) twice.
let presses = 0;
const press = debounce(() => { presses++; }, 40);
press(); press(); press();
assert.equal(presses, 1, 'a ghost double-tap inside the window is swallowed');
await new Promise((r) => setTimeout(r, 60));
press();
assert.equal(presses, 2, 'a press after the window goes through');

// Fit-to-screen scale for the button column: shrink only when the stack is
// taller than the room above the HUD band, never grow.
assert.equal(fitScale(399, 500), 1, 'room to spare: full size');
assert.equal(fitScale(399, 0), 1, 'no measurement: full size, never NaN');
assert.equal(fitScale(0, 300), 1, 'no stack: full size');
const tight = fitScale(399, 280); // 667×375 landscape: 87 px band + 8 headroom
assert.ok(tight > 0.69 && tight < 0.71, `short screen scales down, got ${tight}`);
assert.equal(fitScale(399, 280), tight, 'pure: same inputs, same scale');

console.log('test-touch: ok');
