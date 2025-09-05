/* eslint-disable @typescript-eslint/ban-ts-comment */ import { UnsupportedPathError } from '../../router.ts';
export class SmartRouter {
  routers = [];
  routes = [];
  constructor(init){
    Object.assign(this, init);
  }
  add(method, path, handler) {
    if (!this.routes) {
      throw new Error('Can not add a route since the matcher is already built.');
    }
    this.routes.push([
      method,
      path,
      handler
    ]);
  }
  match(method, path) {
    if (!this.routes) {
      throw new Error('Fatal error');
    }
    const { routers, routes } = this;
    const len = routers.length;
    let i = 0;
    let res;
    for(; i < len; i++){
      const router = routers[i];
      try {
        routes.forEach((args)=>{
          router.add(...args);
        });
        res = router.match(method, path);
      } catch (e) {
        if (e instanceof UnsupportedPathError) {
          continue;
        }
        throw e;
      }
      this.match = router.match.bind(router);
      this.routers = [
        router
      ];
      this.routes = undefined;
      break;
    }
    if (i === len) {
      // not found
      throw new Error('Fatal error');
    }
    return res || null;
  }
  get activeRouter() {
    if (this.routes || this.routers.length !== 1) {
      throw new Error('No active router has been determined yet.');
    }
    return this.routers[0];
  }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2My4xLjYvcm91dGVyL3NtYXJ0LXJvdXRlci9yb3V0ZXIudHMiXSwic291cmNlc0NvbnRlbnQiOlsiLyogZXNsaW50LWRpc2FibGUgQHR5cGVzY3JpcHQtZXNsaW50L2Jhbi10cy1jb21tZW50ICovXG5pbXBvcnQgdHlwZSB7IFJvdXRlciwgUmVzdWx0IH0gZnJvbSAnLi4vLi4vcm91dGVyLnRzJ1xuaW1wb3J0IHsgVW5zdXBwb3J0ZWRQYXRoRXJyb3IgfSBmcm9tICcuLi8uLi9yb3V0ZXIudHMnXG5cbmV4cG9ydCBjbGFzcyBTbWFydFJvdXRlcjxUPiBpbXBsZW1lbnRzIFJvdXRlcjxUPiB7XG4gIHJvdXRlcnM6IFJvdXRlcjxUPltdID0gW11cbiAgcm91dGVzPzogW3N0cmluZywgc3RyaW5nLCBUXVtdID0gW11cblxuICBjb25zdHJ1Y3Rvcihpbml0OiBQaWNrPFNtYXJ0Um91dGVyPFQ+LCAncm91dGVycyc+KSB7XG4gICAgT2JqZWN0LmFzc2lnbih0aGlzLCBpbml0KVxuICB9XG5cbiAgYWRkKG1ldGhvZDogc3RyaW5nLCBwYXRoOiBzdHJpbmcsIGhhbmRsZXI6IFQpIHtcbiAgICBpZiAoIXRoaXMucm91dGVzKSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NhbiBub3QgYWRkIGEgcm91dGUgc2luY2UgdGhlIG1hdGNoZXIgaXMgYWxyZWFkeSBidWlsdC4nKVxuICAgIH1cblxuICAgIHRoaXMucm91dGVzLnB1c2goW21ldGhvZCwgcGF0aCwgaGFuZGxlcl0pXG4gIH1cblxuICBtYXRjaChtZXRob2Q6IHN0cmluZywgcGF0aDogc3RyaW5nKTogUmVzdWx0PFQ+IHwgbnVsbCB7XG4gICAgaWYgKCF0aGlzLnJvdXRlcykge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdGYXRhbCBlcnJvcicpXG4gICAgfVxuXG4gICAgY29uc3QgeyByb3V0ZXJzLCByb3V0ZXMgfSA9IHRoaXNcbiAgICBjb25zdCBsZW4gPSByb3V0ZXJzLmxlbmd0aFxuICAgIGxldCBpID0gMFxuICAgIGxldCByZXNcbiAgICBmb3IgKDsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBjb25zdCByb3V0ZXIgPSByb3V0ZXJzW2ldXG4gICAgICB0cnkge1xuICAgICAgICByb3V0ZXMuZm9yRWFjaCgoYXJncykgPT4ge1xuICAgICAgICAgIHJvdXRlci5hZGQoLi4uYXJncylcbiAgICAgICAgfSlcbiAgICAgICAgcmVzID0gcm91dGVyLm1hdGNoKG1ldGhvZCwgcGF0aClcbiAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgaWYgKGUgaW5zdGFuY2VvZiBVbnN1cHBvcnRlZFBhdGhFcnJvcikge1xuICAgICAgICAgIGNvbnRpbnVlXG4gICAgICAgIH1cbiAgICAgICAgdGhyb3cgZVxuICAgICAgfVxuXG4gICAgICB0aGlzLm1hdGNoID0gcm91dGVyLm1hdGNoLmJpbmQocm91dGVyKVxuICAgICAgdGhpcy5yb3V0ZXJzID0gW3JvdXRlcl1cbiAgICAgIHRoaXMucm91dGVzID0gdW5kZWZpbmVkXG4gICAgICBicmVha1xuICAgIH1cblxuICAgIGlmIChpID09PSBsZW4pIHtcbiAgICAgIC8vIG5vdCBmb3VuZFxuICAgICAgdGhyb3cgbmV3IEVycm9yKCdGYXRhbCBlcnJvcicpXG4gICAgfVxuXG4gICAgcmV0dXJuIHJlcyB8fCBudWxsXG4gIH1cblxuICBnZXQgYWN0aXZlUm91dGVyKCkge1xuICAgIGlmICh0aGlzLnJvdXRlcyB8fCB0aGlzLnJvdXRlcnMubGVuZ3RoICE9PSAxKSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ05vIGFjdGl2ZSByb3V0ZXIgaGFzIGJlZW4gZGV0ZXJtaW5lZCB5ZXQuJylcbiAgICB9XG5cbiAgICByZXR1cm4gdGhpcy5yb3V0ZXJzWzBdXG4gIH1cbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQSxvREFBb0QsR0FFcEQsU0FBUyxvQkFBb0IsUUFBUSxrQkFBaUI7QUFFdEQsT0FBTyxNQUFNO0VBQ1gsVUFBdUIsRUFBRSxDQUFBO0VBQ3pCLFNBQWlDLEVBQUUsQ0FBQTtFQUVuQyxZQUFZLElBQXFDLENBQUU7SUFDakQsT0FBTyxNQUFNLENBQUMsSUFBSSxFQUFFO0VBQ3RCO0VBRUEsSUFBSSxNQUFjLEVBQUUsSUFBWSxFQUFFLE9BQVUsRUFBRTtJQUM1QyxJQUFJLENBQUMsSUFBSSxDQUFDLE1BQU0sRUFBRTtNQUNoQixNQUFNLElBQUksTUFBTTtJQUNsQjtJQUVBLElBQUksQ0FBQyxNQUFNLENBQUMsSUFBSSxDQUFDO01BQUM7TUFBUTtNQUFNO0tBQVE7RUFDMUM7RUFFQSxNQUFNLE1BQWMsRUFBRSxJQUFZLEVBQW9CO0lBQ3BELElBQUksQ0FBQyxJQUFJLENBQUMsTUFBTSxFQUFFO01BQ2hCLE1BQU0sSUFBSSxNQUFNO0lBQ2xCO0lBRUEsTUFBTSxFQUFFLE9BQU8sRUFBRSxNQUFNLEVBQUUsR0FBRyxJQUFJO0lBQ2hDLE1BQU0sTUFBTSxRQUFRLE1BQU07SUFDMUIsSUFBSSxJQUFJO0lBQ1IsSUFBSTtJQUNKLE1BQU8sSUFBSSxLQUFLLElBQUs7TUFDbkIsTUFBTSxTQUFTLE9BQU8sQ0FBQyxFQUFFO01BQ3pCLElBQUk7UUFDRixPQUFPLE9BQU8sQ0FBQyxDQUFDO1VBQ2QsT0FBTyxHQUFHLElBQUk7UUFDaEI7UUFDQSxNQUFNLE9BQU8sS0FBSyxDQUFDLFFBQVE7TUFDN0IsRUFBRSxPQUFPLEdBQUc7UUFDVixJQUFJLGFBQWEsc0JBQXNCO1VBQ3JDO1FBQ0Y7UUFDQSxNQUFNO01BQ1I7TUFFQSxJQUFJLENBQUMsS0FBSyxHQUFHLE9BQU8sS0FBSyxDQUFDLElBQUksQ0FBQztNQUMvQixJQUFJLENBQUMsT0FBTyxHQUFHO1FBQUM7T0FBTztNQUN2QixJQUFJLENBQUMsTUFBTSxHQUFHO01BQ2Q7SUFDRjtJQUVBLElBQUksTUFBTSxLQUFLO01BQ2IsWUFBWTtNQUNaLE1BQU0sSUFBSSxNQUFNO0lBQ2xCO0lBRUEsT0FBTyxPQUFPO0VBQ2hCO0VBRUEsSUFBSSxlQUFlO0lBQ2pCLElBQUksSUFBSSxDQUFDLE1BQU0sSUFBSSxJQUFJLENBQUMsT0FBTyxDQUFDLE1BQU0sS0FBSyxHQUFHO01BQzVDLE1BQU0sSUFBSSxNQUFNO0lBQ2xCO0lBRUEsT0FBTyxJQUFJLENBQUMsT0FBTyxDQUFDLEVBQUU7RUFDeEI7QUFDRiJ9