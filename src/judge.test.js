import assert from "node:assert/strict";
import test from "node:test";
import { judge } from "./judge.js";

test("exact fare is accepted and only the fee is kept", () => {
  const verdict = judge(15, 15, "accept");
  assert.equal(verdict.ok, true);
  assert.equal(verdict.tillAdd, 15);
  assert.equal(verdict.giveBack, 0);
});

test("overpay keeps the fee and names the change", () => {
  const verdict = judge(15, 25, "change");
  assert.equal(verdict.ok, true);
  assert.equal(verdict.tillAdd, 15);
  assert.equal(verdict.giveBack, 10);
});

test("short fare is sent back and the till stays put", () => {
  const verdict = judge(40, 15, "return");
  assert.equal(verdict.ok, true);
  assert.equal(verdict.tillAdd, 0);
  assert.equal(verdict.returnOffer, true);
});

test("every wrong check returns the money and scores a miss", () => {
  for (const [fee, offer, action] of [
    [15, 15, "change"],
    [15, 15, "return"],
    [15, 25, "accept"],
    [15, 25, "return"],
    [40, 15, "accept"],
    [40, 15, "change"],
  ]) {
    const verdict = judge(fee, offer, action);
    assert.equal(verdict.ok, false);
    assert.equal(verdict.tillAdd, 0);
    assert.equal(verdict.returnOffer, true);
  }
});
