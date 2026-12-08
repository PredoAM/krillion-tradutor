function parse(d) {
  const text = (d[0] || []).map((p) => p[0]).join("");
  const alts = new Set();
  try { (d[1] || []).forEach((e) => (e[1] || []).forEach((w) => alts.add(w))); } catch {}
  try { (d[5] || []).forEach((s) => (s[2] || []).forEach((a) => alts.add(a[0]))); } catch {}
  alts.delete(text);
  return { text, alts: [...alts].filter((a) => typeof a === "string").slice(0, 6) };
}

chrome.runtime.onMessage.addListener((msg, _sender, send) => {
  if (msg.type !== "translate") return;
  const url =
    "https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&dt=bd&dt=at" +
    `&sl=${msg.from}&tl=${msg.to}&q=${encodeURIComponent(msg.text)}`;
  fetch(url)
    .then((r) => r.json())
    .then((d) => send({ ok: true, ...parse(d) }))
    .catch((e) => send({ ok: false, error: String(e) }));
  return true;
});
