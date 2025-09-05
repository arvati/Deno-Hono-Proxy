export const env = (c, runtime)=>{
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const global = globalThis;
  const globalEnv = global?.process?.env;
  runtime ??= getRuntimeKey();
  const runtimeEnvHandlers = {
    bun: ()=>globalEnv,
    node: ()=>globalEnv,
    'edge-light': ()=>globalEnv,
    deno: ()=>{
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      return Deno.env.toObject();
    },
    workerd: ()=>c.env,
    // On Fastly Compute, you can use the ConfigStore to manage user-defined data.
    fastly: ()=>({}),
    other: ()=>({})
  };
  return runtimeEnvHandlers[runtime]();
};
export const getRuntimeKey = ()=>{
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const global = globalThis;
  if (global?.Deno !== undefined) {
    return 'deno';
  }
  if (global?.Bun !== undefined) {
    return 'bun';
  }
  if (typeof global?.WebSocketPair === 'function') {
    return 'workerd';
  }
  if (typeof global?.EdgeRuntime === 'string') {
    return 'edge-light';
  }
  if (global?.fastly !== undefined) {
    return 'fastly';
  }
  if (global?.process?.release?.name === 'node') {
    return 'node';
  }
  return 'other';
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL2hlbHBlci9hZGFwdGVyL2luZGV4LnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB0eXBlIHsgQ29udGV4dCB9IGZyb20gJy4uLy4uL2NvbnRleHQudHMnXG5cbmV4cG9ydCB0eXBlIFJ1bnRpbWUgPSAnbm9kZScgfCAnZGVubycgfCAnYnVuJyB8ICd3b3JrZXJkJyB8ICdmYXN0bHknIHwgJ2VkZ2UtbGlnaHQnIHwgJ290aGVyJ1xuXG5leHBvcnQgY29uc3QgZW52ID0gPFQgZXh0ZW5kcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiwgQyBleHRlbmRzIENvbnRleHQgPSBDb250ZXh0PHt9Pj4oXG4gIGM6IEMsXG4gIHJ1bnRpbWU/OiBSdW50aW1lXG4pOiBUICYgQ1snZW52J10gPT4ge1xuICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICBjb25zdCBnbG9iYWwgPSBnbG9iYWxUaGlzIGFzIGFueVxuICBjb25zdCBnbG9iYWxFbnYgPSBnbG9iYWw/LnByb2Nlc3M/LmVudiBhcyBUXG5cbiAgcnVudGltZSA/Pz0gZ2V0UnVudGltZUtleSgpXG5cbiAgY29uc3QgcnVudGltZUVudkhhbmRsZXJzOiBSZWNvcmQ8c3RyaW5nLCAoKSA9PiBUPiA9IHtcbiAgICBidW46ICgpID0+IGdsb2JhbEVudixcbiAgICBub2RlOiAoKSA9PiBnbG9iYWxFbnYsXG4gICAgJ2VkZ2UtbGlnaHQnOiAoKSA9PiBnbG9iYWxFbnYsXG4gICAgZGVubzogKCkgPT4ge1xuICAgICAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9iYW4tdHMtY29tbWVudFxuICAgICAgLy8gQHRzLWlnbm9yZVxuICAgICAgcmV0dXJuIERlbm8uZW52LnRvT2JqZWN0KCkgYXMgVFxuICAgIH0sXG4gICAgd29ya2VyZDogKCkgPT4gYy5lbnYsXG4gICAgLy8gT24gRmFzdGx5IENvbXB1dGUsIHlvdSBjYW4gdXNlIHRoZSBDb25maWdTdG9yZSB0byBtYW5hZ2UgdXNlci1kZWZpbmVkIGRhdGEuXG4gICAgZmFzdGx5OiAoKSA9PiAoe30gYXMgVCksXG4gICAgb3RoZXI6ICgpID0+ICh7fSBhcyBUKSxcbiAgfVxuXG4gIHJldHVybiBydW50aW1lRW52SGFuZGxlcnNbcnVudGltZV0oKVxufVxuXG5leHBvcnQgY29uc3QgZ2V0UnVudGltZUtleSA9ICgpOiBSdW50aW1lID0+IHtcbiAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbiAgY29uc3QgZ2xvYmFsID0gZ2xvYmFsVGhpcyBhcyBhbnlcblxuICBpZiAoZ2xvYmFsPy5EZW5vICE9PSB1bmRlZmluZWQpIHtcbiAgICByZXR1cm4gJ2Rlbm8nXG4gIH1cbiAgaWYgKGdsb2JhbD8uQnVuICE9PSB1bmRlZmluZWQpIHtcbiAgICByZXR1cm4gJ2J1bidcbiAgfVxuICBpZiAodHlwZW9mIGdsb2JhbD8uV2ViU29ja2V0UGFpciA9PT0gJ2Z1bmN0aW9uJykge1xuICAgIHJldHVybiAnd29ya2VyZCdcbiAgfVxuICBpZiAodHlwZW9mIGdsb2JhbD8uRWRnZVJ1bnRpbWUgPT09ICdzdHJpbmcnKSB7XG4gICAgcmV0dXJuICdlZGdlLWxpZ2h0J1xuICB9XG4gIGlmIChnbG9iYWw/LmZhc3RseSAhPT0gdW5kZWZpbmVkKSB7XG4gICAgcmV0dXJuICdmYXN0bHknXG4gIH1cbiAgaWYgKGdsb2JhbD8ucHJvY2Vzcz8ucmVsZWFzZT8ubmFtZSA9PT0gJ25vZGUnKSB7XG4gICAgcmV0dXJuICdub2RlJ1xuICB9XG5cbiAgcmV0dXJuICdvdGhlcidcbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFJQSxPQUFPLE1BQU0sTUFBTSxDQUNqQixHQUNBO0VBRUEsOERBQThEO0VBQzlELE1BQU0sU0FBUztFQUNmLE1BQU0sWUFBWSxRQUFRLFNBQVM7RUFFbkMsWUFBWTtFQUVaLE1BQU0scUJBQThDO0lBQ2xELEtBQUssSUFBTTtJQUNYLE1BQU0sSUFBTTtJQUNaLGNBQWMsSUFBTTtJQUNwQixNQUFNO01BQ0osNkRBQTZEO01BQzdELGFBQWE7TUFDYixPQUFPLEtBQUssR0FBRyxDQUFDLFFBQVE7SUFDMUI7SUFDQSxTQUFTLElBQU0sRUFBRSxHQUFHO0lBQ3BCLDhFQUE4RTtJQUM5RSxRQUFRLElBQU0sQ0FBQyxDQUFDLENBQU07SUFDdEIsT0FBTyxJQUFNLENBQUMsQ0FBQyxDQUFNO0VBQ3ZCO0VBRUEsT0FBTyxrQkFBa0IsQ0FBQyxRQUFRO0FBQ3BDLEVBQUM7QUFFRCxPQUFPLE1BQU0sZ0JBQWdCO0VBQzNCLDhEQUE4RDtFQUM5RCxNQUFNLFNBQVM7RUFFZixJQUFJLFFBQVEsU0FBUyxXQUFXO0lBQzlCLE9BQU87RUFDVDtFQUNBLElBQUksUUFBUSxRQUFRLFdBQVc7SUFDN0IsT0FBTztFQUNUO0VBQ0EsSUFBSSxPQUFPLFFBQVEsa0JBQWtCLFlBQVk7SUFDL0MsT0FBTztFQUNUO0VBQ0EsSUFBSSxPQUFPLFFBQVEsZ0JBQWdCLFVBQVU7SUFDM0MsT0FBTztFQUNUO0VBQ0EsSUFBSSxRQUFRLFdBQVcsV0FBVztJQUNoQyxPQUFPO0VBQ1Q7RUFDQSxJQUFJLFFBQVEsU0FBUyxTQUFTLFNBQVMsUUFBUTtJQUM3QyxPQUFPO0VBQ1Q7RUFFQSxPQUFPO0FBQ1QsRUFBQyJ9