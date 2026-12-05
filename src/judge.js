export function relation(fee, offer) {
  if (offer === fee) return "exact";
  if (offer > fee) return "over";
  return "short";
}

export function judge(fee, offer, action) {
  const how = relation(fee, offer);
  const shortBy = fee - offer;
  const extra = offer - fee;

  if (how === "exact" && action === "accept") {
    return { ok: true, tillAdd: fee, giveBack: 0, returnOffer: false, title: "Exact fare", detail: `$${fee} in the till.` };
  }
  if (how === "over" && action === "change") {
    return { ok: true, tillAdd: fee, giveBack: extra, returnOffer: false, title: "Change returned", detail: `$${extra} back to the driver. $${fee} kept.` };
  }
  if (how === "short" && action === "return") {
    return { ok: true, tillAdd: 0, giveBack: 0, returnOffer: true, title: "Short fare refused", detail: `$${offer} is $${shortBy} under the $${fee} board. Sent back.` };
  }
  if (how === "exact" && action === "change") return fail("It was exact", "Nothing is owed back. Accept it.");
  if (how === "exact" && action === "return") return fail("That fare was right", `$${offer} matches the board. You sent a good fare away.`);
  if (how === "over" && action === "accept") return fail("Change was due", `They paid $${offer}. The fare is $${fee}. $${extra} goes back.`);
  if (how === "over" && action === "return") return fail("They paid enough", `$${offer} covers $${fee}. Give $${extra} change, do not refuse the car.`);
  if (how === "short" && action === "accept") return fail("Short", `$${offer} does not cover $${fee}. Send it back.`);
  return fail("Nothing to give back", `They are $${shortBy} short. Send the stack back.`);
}

function fail(title, detail) {
  return { ok: false, tillAdd: 0, giveBack: 0, returnOffer: true, title, detail };
}
