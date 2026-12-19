/** Cleans up typed input before parsing: case, unicode symbols, units, "x =" prefixes. */
export function normalise(raw: string): string {
  let s = raw
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u2212\u2013\u2014\u2012]/g, "-") // minus signs and dashes
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/\s+/g, " ")
    .trim();

  // "x = 4" or "a=7" -> "4"
  s = s.replace(/^[a-z]\s*=\s*/, "");
  // Currency and units the pupil might add.
  s = s.replace(/^£\s*/, "").replace(/^-\s*£\s*/, "-");
  s = s.replace(/\s*(cm\^?2|cm²|m\^?2|m²|cm|mm|km|m|°|degrees|degree|deg|pounds)$/, "");
  // Thousands separators: "12,000" or "12 000" (not mixed numbers like "1 1/2").
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, "");
  if (/^-?\d{1,3}( \d{3})+(\.\d+)?$/.test(s)) s = s.replace(/ /g, "");
  // Tidy spaces around operators so "- 5" reads as "-5".
  s = s.replace(/^([+-])\s+/, "$1");
  return s.trim();
}
