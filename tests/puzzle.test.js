import assert from "node:assert/strict";
import test from "node:test";
import { layouts, rotate, trace } from "../src/puzzle-model.js";

test("ports rotate clockwise and return to their starting positions", () => {
  assert.equal(rotate(1), 2);
  assert.equal(rotate(8), 1);
  assert.equal(rotate(3), 6);
  assert.equal(rotate(13, 4), 13);
});

test("a connection needs matching ports and stays within the board", () => {
  assert.deepEqual(trace([2, 8, 0, 0], 2, 0, 1).path, [0, 1]);
  assert.deepEqual(trace([2, 2, 0, 0], 2, 0, 1).path, []);
  assert.deepEqual(trace([0, 2, 8, 0], 2, 1, 2).path, []);
});

for (const level of layouts) {
  test(`${level.name} starts disconnected and can be solved by rotating tiles`, () => {
    const { start, end, initial, size, solution } = level;
    assert.deepEqual(trace(initial, size, start, end).path, []);
    assert.equal(initial[start], solution[start]);
    assert.equal(initial[end], solution[end]);
    for (const [index, target] of solution.entries()) {
      assert.ok([0, 1, 2, 3].some((turns) => rotate(initial[index], turns) === target));
    }
    assert.deepEqual(trace(solution, size, start, end).path, level.path);
  });
}
