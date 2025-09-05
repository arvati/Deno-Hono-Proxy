// Copyright 2018-2024 the Deno authors. All rights reserved. MIT license.
import { comparatorIntersects } from "./_comparator_intersects.ts";
function rangesSatisfiable(ranges) {
  return ranges.every((r)=>{
    // For each OR at least one AND must be satisfiable
    return r.some((comparators)=>comparatorsSatisfiable(comparators));
  });
}
function comparatorsSatisfiable(comparators) {
  // Comparators are satisfiable if they all intersect with each other
  for(let i = 0; i < comparators.length - 1; i++){
    const c0 = comparators[i];
    for (const c1 of comparators.slice(i + 1)){
      if (!comparatorIntersects(c0, c1)) {
        return false;
      }
    }
  }
  return true;
}
/**
 * The ranges intersect every range of AND comparators intersects with a least one range of OR ranges.
 * @param r0 range 0
 * @param r1 range 1
 * @returns returns true if any
 */ export function rangeIntersects(r0, r1) {
  return rangesSatisfiable([
    r0,
    r1
  ]) && r0.some((r00)=>{
    return r1.some((r11)=>{
      return r00.every((c0)=>{
        return r11.every((c1)=>comparatorIntersects(c0, c1));
      });
    });
  });
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BzdGQvc2VtdmVyLzAuMjE3LjAvcmFuZ2VfaW50ZXJzZWN0cy50cyJdLCJzb3VyY2VzQ29udGVudCI6WyIvLyBDb3B5cmlnaHQgMjAxOC0yMDI0IHRoZSBEZW5vIGF1dGhvcnMuIEFsbCByaWdodHMgcmVzZXJ2ZWQuIE1JVCBsaWNlbnNlLlxuaW1wb3J0IHsgY29tcGFyYXRvckludGVyc2VjdHMgfSBmcm9tIFwiLi9fY29tcGFyYXRvcl9pbnRlcnNlY3RzLnRzXCI7XG5pbXBvcnQgdHlwZSB7IENvbXBhcmF0b3IsIFJhbmdlIH0gZnJvbSBcIi4vdHlwZXMudHNcIjtcblxuZnVuY3Rpb24gcmFuZ2VzU2F0aXNmaWFibGUocmFuZ2VzOiBSYW5nZVtdKTogYm9vbGVhbiB7XG4gIHJldHVybiByYW5nZXMuZXZlcnkoKHIpID0+IHtcbiAgICAvLyBGb3IgZWFjaCBPUiBhdCBsZWFzdCBvbmUgQU5EIG11c3QgYmUgc2F0aXNmaWFibGVcbiAgICByZXR1cm4gci5zb21lKChjb21wYXJhdG9ycykgPT4gY29tcGFyYXRvcnNTYXRpc2ZpYWJsZShjb21wYXJhdG9ycykpO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gY29tcGFyYXRvcnNTYXRpc2ZpYWJsZShjb21wYXJhdG9yczogQ29tcGFyYXRvcltdKTogYm9vbGVhbiB7XG4gIC8vIENvbXBhcmF0b3JzIGFyZSBzYXRpc2ZpYWJsZSBpZiB0aGV5IGFsbCBpbnRlcnNlY3Qgd2l0aCBlYWNoIG90aGVyXG4gIGZvciAobGV0IGkgPSAwOyBpIDwgY29tcGFyYXRvcnMubGVuZ3RoIC0gMTsgaSsrKSB7XG4gICAgY29uc3QgYzAgPSBjb21wYXJhdG9yc1tpXSE7XG4gICAgZm9yIChjb25zdCBjMSBvZiBjb21wYXJhdG9ycy5zbGljZShpICsgMSkpIHtcbiAgICAgIGlmICghY29tcGFyYXRvckludGVyc2VjdHMoYzAsIGMxKSkge1xuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICB9XG4gICAgfVxuICB9XG4gIHJldHVybiB0cnVlO1xufVxuXG4vKipcbiAqIFRoZSByYW5nZXMgaW50ZXJzZWN0IGV2ZXJ5IHJhbmdlIG9mIEFORCBjb21wYXJhdG9ycyBpbnRlcnNlY3RzIHdpdGggYSBsZWFzdCBvbmUgcmFuZ2Ugb2YgT1IgcmFuZ2VzLlxuICogQHBhcmFtIHIwIHJhbmdlIDBcbiAqIEBwYXJhbSByMSByYW5nZSAxXG4gKiBAcmV0dXJucyByZXR1cm5zIHRydWUgaWYgYW55XG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByYW5nZUludGVyc2VjdHMoXG4gIHIwOiBSYW5nZSxcbiAgcjE6IFJhbmdlLFxuKTogYm9vbGVhbiB7XG4gIHJldHVybiByYW5nZXNTYXRpc2ZpYWJsZShbcjAsIHIxXSkgJiZcbiAgICByMC5zb21lKChyMDApID0+IHtcbiAgICAgIHJldHVybiByMS5zb21lKChyMTEpID0+IHtcbiAgICAgICAgcmV0dXJuIHIwMC5ldmVyeSgoYzApID0+IHtcbiAgICAgICAgICByZXR1cm4gcjExLmV2ZXJ5KChjMSkgPT4gY29tcGFyYXRvckludGVyc2VjdHMoYzAsIGMxKSk7XG4gICAgICAgIH0pO1xuICAgICAgfSk7XG4gICAgfSk7XG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsMEVBQTBFO0FBQzFFLFNBQVMsb0JBQW9CLFFBQVEsOEJBQThCO0FBR25FLFNBQVMsa0JBQWtCLE1BQWU7RUFDeEMsT0FBTyxPQUFPLEtBQUssQ0FBQyxDQUFDO0lBQ25CLG1EQUFtRDtJQUNuRCxPQUFPLEVBQUUsSUFBSSxDQUFDLENBQUMsY0FBZ0IsdUJBQXVCO0VBQ3hEO0FBQ0Y7QUFFQSxTQUFTLHVCQUF1QixXQUF5QjtFQUN2RCxvRUFBb0U7RUFDcEUsSUFBSyxJQUFJLElBQUksR0FBRyxJQUFJLFlBQVksTUFBTSxHQUFHLEdBQUcsSUFBSztJQUMvQyxNQUFNLEtBQUssV0FBVyxDQUFDLEVBQUU7SUFDekIsS0FBSyxNQUFNLE1BQU0sWUFBWSxLQUFLLENBQUMsSUFBSSxHQUFJO01BQ3pDLElBQUksQ0FBQyxxQkFBcUIsSUFBSSxLQUFLO1FBQ2pDLE9BQU87TUFDVDtJQUNGO0VBQ0Y7RUFDQSxPQUFPO0FBQ1Q7QUFFQTs7Ozs7Q0FLQyxHQUNELE9BQU8sU0FBUyxnQkFDZCxFQUFTLEVBQ1QsRUFBUztFQUVULE9BQU8sa0JBQWtCO0lBQUM7SUFBSTtHQUFHLEtBQy9CLEdBQUcsSUFBSSxDQUFDLENBQUM7SUFDUCxPQUFPLEdBQUcsSUFBSSxDQUFDLENBQUM7TUFDZCxPQUFPLElBQUksS0FBSyxDQUFDLENBQUM7UUFDaEIsT0FBTyxJQUFJLEtBQUssQ0FBQyxDQUFDLEtBQU8scUJBQXFCLElBQUk7TUFDcEQ7SUFDRjtFQUNGO0FBQ0oifQ==