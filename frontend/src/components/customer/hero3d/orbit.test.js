import { expect, it } from 'vitest';
import { makeStage, drawStage, selectSlot } from './orbit';
it('exchanges positions continuously even after an interruption', () => {
  const stage = makeStage([{}, {}, {}]);
  const draw = (dt, reduced = false) =>
    drawStage(stage, 390, 380, dt, {
      speed: 0.35,
      playing: true,
      interval: 5,
      duration: 1,
      reduced,
    });
  draw(0);
  selectSlot(stage, 1);
  draw(0.5);
  const before = stage.slots.map((s) => [s.x, s.y, s.weight]);
  selectSlot(stage, 2);
  draw(0);
  stage.slots.forEach((s, i) => {
    expect(s.x).toBeCloseTo(before[i][0], 9);
    expect(s.y).toBeCloseTo(before[i][1], 9);
    expect(s.weight).toEqual(before[i][2]);
  });
  draw(1);
  expect(stage.slots.map((s) => s.weight)).toEqual([0, 0, 1]);
  expect(stage.slots[0].orbit).not.toBe(stage.slots[1].orbit);
  selectSlot(stage, 0);
  const time = stage.time;
  draw(2, true);
  expect(stage.time).toBe(time);
  expect(stage.slots[0].weight).toBe(1);
});
