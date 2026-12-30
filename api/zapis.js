"use strict";
/* Odsyła cookies z postępem z nową datą ważności. Niczego nie przechowuje.
   Potrzebne, bo Safari kasuje po 7 dniach cookies ustawione przez JavaScript,
   a ustawionych przez serwer to nie dotyczy. */
const MAX_AGE = 400 * 24 * 60 * 60; // najwięcej, na ile pozwala Chrome

module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.statusCode = 405;
    res.setHeader("Allow", "POST");
    return res.end();
  }
  const out = (req.headers.cookie || "")
    .split(/; */)
    .filter(c => /^ak_[a-z]\d?=[\w.~!-]+$/.test(c))
    .map(c => `${c}; Path=/; Max-Age=${MAX_AGE}; SameSite=Lax; Secure`);
  if (out.length) res.setHeader("Set-Cookie", out);
  res.statusCode = 204;
  res.end();
};
