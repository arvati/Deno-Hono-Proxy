import combining from "./combining.ts";
/*
 *  The following functions define the column width of an ISO 10646
 *  character as follows:
 *  - The null character (U+0000) has a column width of 0.
 *  - Other C0/C1 control characters and DEL will lead to a return value
 *    of -1.
 *  - Non-spacing and enclosing combining characters (general category
 *    code Mn or Me in the
 *    Unicode database) have a column width of 0.
 *  - SOFT HYPHEN (U+00AD) has a column width of 1.
 *  - Other format characters (general category code Cf in the Unicode
 *    database) and ZERO WIDTH
 *    SPACE (U+200B) have a column width of 0.
 *  - Hangul Jamo medial vowels and final consonants (U+1160-U+11FF)
 *    have a column width of 0.
 *  - Spacing characters in the East Asian Wide (W) or East Asian
 *    Full-width (F) category as
 *    defined in Unicode Technical Report #11 have a column width of 2.
 *  - All remaining characters (including all printable ISO 8859-1 and
 *    WGL4 characters, Unicode control characters, etc.) have a column
 *    width of 1.
 *  This implementation assumes that characters are encoded in ISO 10646.
 */ export function wcswidth(str, { nul = 0, control = 0 } = {}) {
  const opts = {
    nul,
    control
  };
  if (typeof str !== "string") return wcwidth(str, opts);
  let s = 0;
  for(let i = 0; i < str.length; i++){
    const n = wcwidth(str.charCodeAt(i), opts);
    if (n < 0) return -1;
    s += n;
  }
  return s;
}
function wcwidth(ucs, { nul = 0, control = 0 } = {}) {
  // test for 8-bit control characters
  if (ucs === 0) return nul;
  if (ucs < 32 || ucs >= 0x7f && ucs < 0xa0) return control;
  // binary search in table of non-spacing characters
  if (bisearch(ucs)) return 0;
  // if we arrive here, ucs is not a combining or C0/C1 control character
  return 1 + (ucs >= 0x1100 && (ucs <= 0x115f || // Hangul Jamo init. consonants
  ucs == 0x2329 || ucs == 0x232a || ucs >= 0x2e80 && ucs <= 0xa4cf && ucs != 0x303f || // CJK ... Yi
  ucs >= 0xac00 && ucs <= 0xd7a3 || // Hangul Syllables
  ucs >= 0xf900 && ucs <= 0xfaff || // CJK Compatibility Ideographs
  ucs >= 0xfe10 && ucs <= 0xfe19 || // Vertical forms
  ucs >= 0xfe30 && ucs <= 0xfe6f || // CJK Compatibility Forms
  ucs >= 0xff00 && ucs <= 0xff60 || // Fullwidth Forms
  ucs >= 0xffe0 && ucs <= 0xffe6 || ucs >= 0x20000 && ucs <= 0x2fffd || ucs >= 0x30000 && ucs <= 0x3fffd) ? 1 : 0);
}
function bisearch(ucs) {
  let min = 0;
  let max = combining.length - 1;
  let mid;
  if (ucs < combining[0][0] || ucs > combining[max][1]) return false;
  while(max >= min){
    mid = Math.floor((min + max) / 2);
    if (ucs > combining[mid][1]) min = mid + 1;
    else if (ucs < combining[mid][0]) max = mid - 1;
    else return true;
  }
  return false;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BkZW5vL2RlcGxveWN0bC8xLjEyLjAvdmVuZG9yL2Rlbm8ubGFuZC94L3R0eUAwLjEuNC93Y3dpZHRoLnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCBjb21iaW5pbmcgZnJvbSBcIi4vY29tYmluaW5nLnRzXCI7XG5cbmV4cG9ydCB0eXBlIERlZmF1bHRzID0ge1xuICBudWw/OiBudW1iZXI7XG4gIGNvbnRyb2w/OiBudW1iZXI7XG59O1xuXG4vKlxuICogIFRoZSBmb2xsb3dpbmcgZnVuY3Rpb25zIGRlZmluZSB0aGUgY29sdW1uIHdpZHRoIG9mIGFuIElTTyAxMDY0NlxuICogIGNoYXJhY3RlciBhcyBmb2xsb3dzOlxuICogIC0gVGhlIG51bGwgY2hhcmFjdGVyIChVKzAwMDApIGhhcyBhIGNvbHVtbiB3aWR0aCBvZiAwLlxuICogIC0gT3RoZXIgQzAvQzEgY29udHJvbCBjaGFyYWN0ZXJzIGFuZCBERUwgd2lsbCBsZWFkIHRvIGEgcmV0dXJuIHZhbHVlXG4gKiAgICBvZiAtMS5cbiAqICAtIE5vbi1zcGFjaW5nIGFuZCBlbmNsb3NpbmcgY29tYmluaW5nIGNoYXJhY3RlcnMgKGdlbmVyYWwgY2F0ZWdvcnlcbiAqICAgIGNvZGUgTW4gb3IgTWUgaW4gdGhlXG4gKiAgICBVbmljb2RlIGRhdGFiYXNlKSBoYXZlIGEgY29sdW1uIHdpZHRoIG9mIDAuXG4gKiAgLSBTT0ZUIEhZUEhFTiAoVSswMEFEKSBoYXMgYSBjb2x1bW4gd2lkdGggb2YgMS5cbiAqICAtIE90aGVyIGZvcm1hdCBjaGFyYWN0ZXJzIChnZW5lcmFsIGNhdGVnb3J5IGNvZGUgQ2YgaW4gdGhlIFVuaWNvZGVcbiAqICAgIGRhdGFiYXNlKSBhbmQgWkVSTyBXSURUSFxuICogICAgU1BBQ0UgKFUrMjAwQikgaGF2ZSBhIGNvbHVtbiB3aWR0aCBvZiAwLlxuICogIC0gSGFuZ3VsIEphbW8gbWVkaWFsIHZvd2VscyBhbmQgZmluYWwgY29uc29uYW50cyAoVSsxMTYwLVUrMTFGRilcbiAqICAgIGhhdmUgYSBjb2x1bW4gd2lkdGggb2YgMC5cbiAqICAtIFNwYWNpbmcgY2hhcmFjdGVycyBpbiB0aGUgRWFzdCBBc2lhbiBXaWRlIChXKSBvciBFYXN0IEFzaWFuXG4gKiAgICBGdWxsLXdpZHRoIChGKSBjYXRlZ29yeSBhc1xuICogICAgZGVmaW5lZCBpbiBVbmljb2RlIFRlY2huaWNhbCBSZXBvcnQgIzExIGhhdmUgYSBjb2x1bW4gd2lkdGggb2YgMi5cbiAqICAtIEFsbCByZW1haW5pbmcgY2hhcmFjdGVycyAoaW5jbHVkaW5nIGFsbCBwcmludGFibGUgSVNPIDg4NTktMSBhbmRcbiAqICAgIFdHTDQgY2hhcmFjdGVycywgVW5pY29kZSBjb250cm9sIGNoYXJhY3RlcnMsIGV0Yy4pIGhhdmUgYSBjb2x1bW5cbiAqICAgIHdpZHRoIG9mIDEuXG4gKiAgVGhpcyBpbXBsZW1lbnRhdGlvbiBhc3N1bWVzIHRoYXQgY2hhcmFjdGVycyBhcmUgZW5jb2RlZCBpbiBJU08gMTA2NDYuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiB3Y3N3aWR0aChcbiAgc3RyOiBzdHJpbmcsXG4gIHsgbnVsID0gMCwgY29udHJvbCA9IDAgfTogRGVmYXVsdHMgPSB7fSxcbik6IG51bWJlciB7XG4gIGNvbnN0IG9wdHMgPSB7IG51bCwgY29udHJvbCB9O1xuICBpZiAodHlwZW9mIHN0ciAhPT0gXCJzdHJpbmdcIikgcmV0dXJuIHdjd2lkdGgoc3RyLCBvcHRzKTtcblxuICBsZXQgcyA9IDA7XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgc3RyLmxlbmd0aDsgaSsrKSB7XG4gICAgY29uc3QgbiA9IHdjd2lkdGgoc3RyLmNoYXJDb2RlQXQoaSksIG9wdHMpO1xuICAgIGlmIChuIDwgMCkgcmV0dXJuIC0xO1xuICAgIHMgKz0gbjtcbiAgfVxuXG4gIHJldHVybiBzO1xufVxuXG5mdW5jdGlvbiB3Y3dpZHRoKHVjczogbnVtYmVyLCB7IG51bCA9IDAsIGNvbnRyb2wgPSAwIH06IERlZmF1bHRzID0ge30pOiBudW1iZXIge1xuICAvLyB0ZXN0IGZvciA4LWJpdCBjb250cm9sIGNoYXJhY3RlcnNcbiAgaWYgKHVjcyA9PT0gMCkgcmV0dXJuIG51bDtcbiAgaWYgKHVjcyA8IDMyIHx8ICh1Y3MgPj0gMHg3ZiAmJiB1Y3MgPCAweGEwKSkgcmV0dXJuIGNvbnRyb2w7XG5cbiAgLy8gYmluYXJ5IHNlYXJjaCBpbiB0YWJsZSBvZiBub24tc3BhY2luZyBjaGFyYWN0ZXJzXG4gIGlmIChiaXNlYXJjaCh1Y3MpKSByZXR1cm4gMDtcblxuICAvLyBpZiB3ZSBhcnJpdmUgaGVyZSwgdWNzIGlzIG5vdCBhIGNvbWJpbmluZyBvciBDMC9DMSBjb250cm9sIGNoYXJhY3RlclxuICByZXR1cm4gKFxuICAgIDEgK1xuICAgICh1Y3MgPj0gMHgxMTAwICYmXG4gICAgICAgICh1Y3MgPD0gMHgxMTVmIHx8IC8vIEhhbmd1bCBKYW1vIGluaXQuIGNvbnNvbmFudHNcbiAgICAgICAgICB1Y3MgPT0gMHgyMzI5IHx8XG4gICAgICAgICAgdWNzID09IDB4MjMyYSB8fFxuICAgICAgICAgICh1Y3MgPj0gMHgyZTgwICYmIHVjcyA8PSAweGE0Y2YgJiYgdWNzICE9IDB4MzAzZikgfHwgLy8gQ0pLIC4uLiBZaVxuICAgICAgICAgICh1Y3MgPj0gMHhhYzAwICYmIHVjcyA8PSAweGQ3YTMpIHx8IC8vIEhhbmd1bCBTeWxsYWJsZXNcbiAgICAgICAgICAodWNzID49IDB4ZjkwMCAmJiB1Y3MgPD0gMHhmYWZmKSB8fCAvLyBDSksgQ29tcGF0aWJpbGl0eSBJZGVvZ3JhcGhzXG4gICAgICAgICAgKHVjcyA+PSAweGZlMTAgJiYgdWNzIDw9IDB4ZmUxOSkgfHwgLy8gVmVydGljYWwgZm9ybXNcbiAgICAgICAgICAodWNzID49IDB4ZmUzMCAmJiB1Y3MgPD0gMHhmZTZmKSB8fCAvLyBDSksgQ29tcGF0aWJpbGl0eSBGb3Jtc1xuICAgICAgICAgICh1Y3MgPj0gMHhmZjAwICYmIHVjcyA8PSAweGZmNjApIHx8IC8vIEZ1bGx3aWR0aCBGb3Jtc1xuICAgICAgICAgICh1Y3MgPj0gMHhmZmUwICYmIHVjcyA8PSAweGZmZTYpIHx8XG4gICAgICAgICAgKHVjcyA+PSAweDIwMDAwICYmIHVjcyA8PSAweDJmZmZkKSB8fFxuICAgICAgICAgICh1Y3MgPj0gMHgzMDAwMCAmJiB1Y3MgPD0gMHgzZmZmZCkpXG4gICAgICA/IDFcbiAgICAgIDogMClcbiAgKTtcbn1cblxuZnVuY3Rpb24gYmlzZWFyY2godWNzOiBudW1iZXIpOiBib29sZWFuIHtcbiAgbGV0IG1pbiA9IDA7XG4gIGxldCBtYXggPSBjb21iaW5pbmcubGVuZ3RoIC0gMTtcbiAgbGV0IG1pZDtcblxuICBpZiAodWNzIDwgY29tYmluaW5nWzBdWzBdIHx8IHVjcyA+IGNvbWJpbmluZ1ttYXhdWzFdKSByZXR1cm4gZmFsc2U7XG5cbiAgd2hpbGUgKG1heCA+PSBtaW4pIHtcbiAgICBtaWQgPSBNYXRoLmZsb29yKChtaW4gKyBtYXgpIC8gMik7XG4gICAgaWYgKHVjcyA+IGNvbWJpbmluZ1ttaWRdWzFdKSBtaW4gPSBtaWQgKyAxO1xuICAgIGVsc2UgaWYgKHVjcyA8IGNvbWJpbmluZ1ttaWRdWzBdKSBtYXggPSBtaWQgLSAxO1xuICAgIGVsc2UgcmV0dXJuIHRydWU7XG4gIH1cblxuICByZXR1cm4gZmFsc2U7XG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsT0FBTyxlQUFlLGlCQUFpQjtBQU92Qzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztDQXNCQyxHQUNELE9BQU8sU0FBUyxTQUNkLEdBQVcsRUFDWCxFQUFFLE1BQU0sQ0FBQyxFQUFFLFVBQVUsQ0FBQyxFQUFZLEdBQUcsQ0FBQyxDQUFDO0VBRXZDLE1BQU0sT0FBTztJQUFFO0lBQUs7RUFBUTtFQUM1QixJQUFJLE9BQU8sUUFBUSxVQUFVLE9BQU8sUUFBUSxLQUFLO0VBRWpELElBQUksSUFBSTtFQUNSLElBQUssSUFBSSxJQUFJLEdBQUcsSUFBSSxJQUFJLE1BQU0sRUFBRSxJQUFLO0lBQ25DLE1BQU0sSUFBSSxRQUFRLElBQUksVUFBVSxDQUFDLElBQUk7SUFDckMsSUFBSSxJQUFJLEdBQUcsT0FBTyxDQUFDO0lBQ25CLEtBQUs7RUFDUDtFQUVBLE9BQU87QUFDVDtBQUVBLFNBQVMsUUFBUSxHQUFXLEVBQUUsRUFBRSxNQUFNLENBQUMsRUFBRSxVQUFVLENBQUMsRUFBWSxHQUFHLENBQUMsQ0FBQztFQUNuRSxvQ0FBb0M7RUFDcEMsSUFBSSxRQUFRLEdBQUcsT0FBTztFQUN0QixJQUFJLE1BQU0sTUFBTyxPQUFPLFFBQVEsTUFBTSxNQUFPLE9BQU87RUFFcEQsbURBQW1EO0VBQ25ELElBQUksU0FBUyxNQUFNLE9BQU87RUFFMUIsdUVBQXVFO0VBQ3ZFLE9BQ0UsSUFDQSxDQUFDLE9BQU8sVUFDSixDQUFDLE9BQU8sVUFBVSwrQkFBK0I7RUFDL0MsT0FBTyxVQUNQLE9BQU8sVUFDTixPQUFPLFVBQVUsT0FBTyxVQUFVLE9BQU8sVUFBVyxhQUFhO0VBQ2pFLE9BQU8sVUFBVSxPQUFPLFVBQVcsbUJBQW1CO0VBQ3RELE9BQU8sVUFBVSxPQUFPLFVBQVcsK0JBQStCO0VBQ2xFLE9BQU8sVUFBVSxPQUFPLFVBQVcsaUJBQWlCO0VBQ3BELE9BQU8sVUFBVSxPQUFPLFVBQVcsMEJBQTBCO0VBQzdELE9BQU8sVUFBVSxPQUFPLFVBQVcsa0JBQWtCO0VBQ3JELE9BQU8sVUFBVSxPQUFPLFVBQ3hCLE9BQU8sV0FBVyxPQUFPLFdBQ3pCLE9BQU8sV0FBVyxPQUFPLE9BQVEsSUFDcEMsSUFDQSxDQUFDO0FBRVQ7QUFFQSxTQUFTLFNBQVMsR0FBVztFQUMzQixJQUFJLE1BQU07RUFDVixJQUFJLE1BQU0sVUFBVSxNQUFNLEdBQUc7RUFDN0IsSUFBSTtFQUVKLElBQUksTUFBTSxTQUFTLENBQUMsRUFBRSxDQUFDLEVBQUUsSUFBSSxNQUFNLFNBQVMsQ0FBQyxJQUFJLENBQUMsRUFBRSxFQUFFLE9BQU87RUFFN0QsTUFBTyxPQUFPLElBQUs7SUFDakIsTUFBTSxLQUFLLEtBQUssQ0FBQyxDQUFDLE1BQU0sR0FBRyxJQUFJO0lBQy9CLElBQUksTUFBTSxTQUFTLENBQUMsSUFBSSxDQUFDLEVBQUUsRUFBRSxNQUFNLE1BQU07U0FDcEMsSUFBSSxNQUFNLFNBQVMsQ0FBQyxJQUFJLENBQUMsRUFBRSxFQUFFLE1BQU0sTUFBTTtTQUN6QyxPQUFPO0VBQ2Q7RUFFQSxPQUFPO0FBQ1QifQ==