export const METHOD_NAME_ALL = 'ALL';
export const METHOD_NAME_ALL_LOWERCASE = 'all';
export const METHODS = [
  'get',
  'post',
  'put',
  'delete',
  'options',
  'patch'
];
export const MESSAGE_MATCHER_IS_ALREADY_BUILT = 'Can not add a route since the matcher is already built.';
/*
The router returns the result of `match` in either format.

[[handler, paramIndexMap][], paramArray]
e.g.
[
  [
    [middlewareA, {}],                     // '*'
    [funcA,       {'id': 0}],              // '/user/:id/*'
    [funcB,       {'id': 0, 'action': 1}], // '/user/:id/:action'
  ],
  ['123', 'abc']
]

[[handler, params][]]
e.g.
[
  [
    [middlewareA, {}],                             // '*'
    [funcA,       {'id': '123'}],                  // '/user/:id/*'
    [funcB,       {'id': '123', 'action': 'abc'}], // '/user/:id/:action'
  ]
]
*/ export class UnsupportedPathError extends Error {
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjYvcm91dGVyLnRzIl0sInNvdXJjZXNDb250ZW50IjpbImV4cG9ydCBjb25zdCBNRVRIT0RfTkFNRV9BTEwgPSAnQUxMJyBhcyBjb25zdFxuZXhwb3J0IGNvbnN0IE1FVEhPRF9OQU1FX0FMTF9MT1dFUkNBU0UgPSAnYWxsJyBhcyBjb25zdFxuZXhwb3J0IGNvbnN0IE1FVEhPRFMgPSBbJ2dldCcsICdwb3N0JywgJ3B1dCcsICdkZWxldGUnLCAnb3B0aW9ucycsICdwYXRjaCddIGFzIGNvbnN0XG5leHBvcnQgY29uc3QgTUVTU0FHRV9NQVRDSEVSX0lTX0FMUkVBRFlfQlVJTFQgPVxuICAnQ2FuIG5vdCBhZGQgYSByb3V0ZSBzaW5jZSB0aGUgbWF0Y2hlciBpcyBhbHJlYWR5IGJ1aWx0LidcblxuZXhwb3J0IGludGVyZmFjZSBSb3V0ZXI8VD4ge1xuICBuYW1lOiBzdHJpbmdcbiAgYWRkKG1ldGhvZDogc3RyaW5nLCBwYXRoOiBzdHJpbmcsIGhhbmRsZXI6IFQpOiB2b2lkXG4gIG1hdGNoKG1ldGhvZDogc3RyaW5nLCBwYXRoOiBzdHJpbmcpOiBSZXN1bHQ8VD5cbn1cblxuZXhwb3J0IHR5cGUgUGFyYW1JbmRleE1hcCA9IFJlY29yZDxzdHJpbmcsIG51bWJlcj5cbmV4cG9ydCB0eXBlIFBhcmFtU3Rhc2ggPSBzdHJpbmdbXVxuZXhwb3J0IHR5cGUgUGFyYW1zID0gUmVjb3JkPHN0cmluZywgc3RyaW5nPlxuZXhwb3J0IHR5cGUgUmVzdWx0PFQ+ID0gW1tULCBQYXJhbUluZGV4TWFwXVtdLCBQYXJhbVN0YXNoXSB8IFtbVCwgUGFyYW1zXVtdXVxuLypcblRoZSByb3V0ZXIgcmV0dXJucyB0aGUgcmVzdWx0IG9mIGBtYXRjaGAgaW4gZWl0aGVyIGZvcm1hdC5cblxuW1toYW5kbGVyLCBwYXJhbUluZGV4TWFwXVtdLCBwYXJhbUFycmF5XVxuZS5nLlxuW1xuICBbXG4gICAgW21pZGRsZXdhcmVBLCB7fV0sICAgICAgICAgICAgICAgICAgICAgLy8gJyonXG4gICAgW2Z1bmNBLCAgICAgICB7J2lkJzogMH1dLCAgICAgICAgICAgICAgLy8gJy91c2VyLzppZC8qJ1xuICAgIFtmdW5jQiwgICAgICAgeydpZCc6IDAsICdhY3Rpb24nOiAxfV0sIC8vICcvdXNlci86aWQvOmFjdGlvbidcbiAgXSxcbiAgWycxMjMnLCAnYWJjJ11cbl1cblxuW1toYW5kbGVyLCBwYXJhbXNdW11dXG5lLmcuXG5bXG4gIFtcbiAgICBbbWlkZGxld2FyZUEsIHt9XSwgICAgICAgICAgICAgICAgICAgICAgICAgICAgIC8vICcqJ1xuICAgIFtmdW5jQSwgICAgICAgeydpZCc6ICcxMjMnfV0sICAgICAgICAgICAgICAgICAgLy8gJy91c2VyLzppZC8qJ1xuICAgIFtmdW5jQiwgICAgICAgeydpZCc6ICcxMjMnLCAnYWN0aW9uJzogJ2FiYyd9XSwgLy8gJy91c2VyLzppZC86YWN0aW9uJ1xuICBdXG5dXG4qL1xuXG5leHBvcnQgY2xhc3MgVW5zdXBwb3J0ZWRQYXRoRXJyb3IgZXh0ZW5kcyBFcnJvciB7fVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLE9BQU8sTUFBTSxrQkFBa0IsTUFBYztBQUM3QyxPQUFPLE1BQU0sNEJBQTRCLE1BQWM7QUFDdkQsT0FBTyxNQUFNLFVBQVU7RUFBQztFQUFPO0VBQVE7RUFBTztFQUFVO0VBQVc7Q0FBUSxDQUFTO0FBQ3BGLE9BQU8sTUFBTSxtQ0FDWCwwREFBeUQ7QUFZM0Q7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBdUJBLEdBRUEsT0FBTyxNQUFNLDZCQUE2QjtBQUFPIn0=