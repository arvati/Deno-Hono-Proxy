import { Node } from './node.ts';
export class Trie {
  context = {
    varIndex: 0
  };
  root = new Node();
  insert(path, index, pathErrorCheckOnly) {
    const paramMap = [];
    const groups = [] // [mark, original string]
    ;
    for(let i = 0;;){
      let replaced = false;
      path = path.replace(/\{[^}]+\}/g, (m)=>{
        const mark = `@\\${i}`;
        groups[i] = [
          mark,
          m
        ];
        i++;
        replaced = true;
        return mark;
      });
      if (!replaced) {
        break;
      }
    }
    /**
     *  - pattern (:label, :label{0-9]+}, ...)
     *  - /* wildcard
     *  - character
     */ const tokens = path.match(/(?::[^\/]+)|(?:\/\*$)|./g) || [];
    for(let i = groups.length - 1; i >= 0; i--){
      const [mark] = groups[i];
      for(let j = tokens.length - 1; j >= 0; j--){
        if (tokens[j].indexOf(mark) !== -1) {
          tokens[j] = tokens[j].replace(mark, groups[i][1]);
          break;
        }
      }
    }
    this.root.insert(tokens, index, paramMap, this.context, pathErrorCheckOnly);
    return paramMap;
  }
  buildRegExp() {
    let regexp = this.root.buildRegExpStr();
    if (regexp === '') {
      return [
        /^$/,
        [],
        []
      ] // never match
      ;
    }
    let captureIndex = 0;
    const indexReplacementMap = [];
    const paramReplacementMap = [];
    regexp = regexp.replace(/#(\d+)|@(\d+)|\.\*\$/g, (_, handlerIndex, paramIndex)=>{
      if (typeof handlerIndex !== 'undefined') {
        indexReplacementMap[++captureIndex] = Number(handlerIndex);
        return '$()';
      }
      if (typeof paramIndex !== 'undefined') {
        paramReplacementMap[Number(paramIndex)] = ++captureIndex;
        return '';
      }
      return '';
    });
    return [
      new RegExp(`^${regexp}`),
      indexReplacementMap,
      paramReplacementMap
    ];
  }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2My4xLjYvcm91dGVyL3JlZy1leHAtcm91dGVyL3RyaWUudHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHR5cGUgeyBQYXJhbU1hcCwgQ29udGV4dCB9IGZyb20gJy4vbm9kZS50cydcbmltcG9ydCB7IE5vZGUgfSBmcm9tICcuL25vZGUudHMnXG5cbmV4cG9ydCB0eXBlIHsgUGFyYW1NYXAgfSBmcm9tICcuL25vZGUudHMnXG5leHBvcnQgdHlwZSBSZXBsYWNlbWVudE1hcCA9IG51bWJlcltdXG5cbmV4cG9ydCBjbGFzcyBUcmllIHtcbiAgY29udGV4dDogQ29udGV4dCA9IHsgdmFySW5kZXg6IDAgfVxuICByb290OiBOb2RlID0gbmV3IE5vZGUoKVxuXG4gIGluc2VydChwYXRoOiBzdHJpbmcsIGluZGV4OiBudW1iZXIsIHBhdGhFcnJvckNoZWNrT25seTogYm9vbGVhbik6IFBhcmFtTWFwIHtcbiAgICBjb25zdCBwYXJhbU1hcDogUGFyYW1NYXAgPSBbXVxuXG4gICAgY29uc3QgZ3JvdXBzOiBbc3RyaW5nLCBzdHJpbmddW10gPSBbXSAvLyBbbWFyaywgb3JpZ2luYWwgc3RyaW5nXVxuICAgIGZvciAobGV0IGkgPSAwOyA7ICkge1xuICAgICAgbGV0IHJlcGxhY2VkID0gZmFsc2VcbiAgICAgIHBhdGggPSBwYXRoLnJlcGxhY2UoL1xce1tefV0rXFx9L2csIChtKSA9PiB7XG4gICAgICAgIGNvbnN0IG1hcmsgPSBgQFxcXFwke2l9YFxuICAgICAgICBncm91cHNbaV0gPSBbbWFyaywgbV1cbiAgICAgICAgaSsrXG4gICAgICAgIHJlcGxhY2VkID0gdHJ1ZVxuICAgICAgICByZXR1cm4gbWFya1xuICAgICAgfSlcbiAgICAgIGlmICghcmVwbGFjZWQpIHtcbiAgICAgICAgYnJlYWtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiAgLSBwYXR0ZXJuICg6bGFiZWwsIDpsYWJlbHswLTldK30sIC4uLilcbiAgICAgKiAgLSAvKiB3aWxkY2FyZFxuICAgICAqICAtIGNoYXJhY3RlclxuICAgICAqL1xuICAgIGNvbnN0IHRva2VucyA9IHBhdGgubWF0Y2goLyg/OjpbXlxcL10rKXwoPzpcXC9cXCokKXwuL2cpIHx8IFtdXG4gICAgZm9yIChsZXQgaSA9IGdyb3Vwcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgW21hcmtdID0gZ3JvdXBzW2ldXG4gICAgICBmb3IgKGxldCBqID0gdG9rZW5zLmxlbmd0aCAtIDE7IGogPj0gMDsgai0tKSB7XG4gICAgICAgIGlmICh0b2tlbnNbal0uaW5kZXhPZihtYXJrKSAhPT0gLTEpIHtcbiAgICAgICAgICB0b2tlbnNbal0gPSB0b2tlbnNbal0ucmVwbGFjZShtYXJrLCBncm91cHNbaV1bMV0pXG4gICAgICAgICAgYnJlYWtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMucm9vdC5pbnNlcnQodG9rZW5zLCBpbmRleCwgcGFyYW1NYXAsIHRoaXMuY29udGV4dCwgcGF0aEVycm9yQ2hlY2tPbmx5KVxuXG4gICAgcmV0dXJuIHBhcmFtTWFwXG4gIH1cblxuICBidWlsZFJlZ0V4cCgpOiBbUmVnRXhwLCBSZXBsYWNlbWVudE1hcCwgUmVwbGFjZW1lbnRNYXBdIHtcbiAgICBsZXQgcmVnZXhwID0gdGhpcy5yb290LmJ1aWxkUmVnRXhwU3RyKClcbiAgICBpZiAocmVnZXhwID09PSAnJykge1xuICAgICAgcmV0dXJuIFsvXiQvLCBbXSwgW11dIC8vIG5ldmVyIG1hdGNoXG4gICAgfVxuXG4gICAgbGV0IGNhcHR1cmVJbmRleCA9IDBcbiAgICBjb25zdCBpbmRleFJlcGxhY2VtZW50TWFwOiBSZXBsYWNlbWVudE1hcCA9IFtdXG4gICAgY29uc3QgcGFyYW1SZXBsYWNlbWVudE1hcDogUmVwbGFjZW1lbnRNYXAgPSBbXVxuXG4gICAgcmVnZXhwID0gcmVnZXhwLnJlcGxhY2UoLyMoXFxkKyl8QChcXGQrKXxcXC5cXCpcXCQvZywgKF8sIGhhbmRsZXJJbmRleCwgcGFyYW1JbmRleCkgPT4ge1xuICAgICAgaWYgKHR5cGVvZiBoYW5kbGVySW5kZXggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIGluZGV4UmVwbGFjZW1lbnRNYXBbKytjYXB0dXJlSW5kZXhdID0gTnVtYmVyKGhhbmRsZXJJbmRleClcbiAgICAgICAgcmV0dXJuICckKCknXG4gICAgICB9XG4gICAgICBpZiAodHlwZW9mIHBhcmFtSW5kZXggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHBhcmFtUmVwbGFjZW1lbnRNYXBbTnVtYmVyKHBhcmFtSW5kZXgpXSA9ICsrY2FwdHVyZUluZGV4XG4gICAgICAgIHJldHVybiAnJ1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gJydcbiAgICB9KVxuXG4gICAgcmV0dXJuIFtuZXcgUmVnRXhwKGBeJHtyZWdleHB9YCksIGluZGV4UmVwbGFjZW1lbnRNYXAsIHBhcmFtUmVwbGFjZW1lbnRNYXBdXG4gIH1cbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFDQSxTQUFTLElBQUksUUFBUSxZQUFXO0FBS2hDLE9BQU8sTUFBTTtFQUNYLFVBQW1CO0lBQUUsVUFBVTtFQUFFLEVBQUM7RUFDbEMsT0FBYSxJQUFJLE9BQU07RUFFdkIsT0FBTyxJQUFZLEVBQUUsS0FBYSxFQUFFLGtCQUEyQixFQUFZO0lBQ3pFLE1BQU0sV0FBcUIsRUFBRTtJQUU3QixNQUFNLFNBQTZCLEVBQUUsQ0FBQywwQkFBMEI7O0lBQ2hFLElBQUssSUFBSSxJQUFJLElBQU87TUFDbEIsSUFBSSxXQUFXO01BQ2YsT0FBTyxLQUFLLE9BQU8sQ0FBQyxjQUFjLENBQUM7UUFDakMsTUFBTSxPQUFPLENBQUMsR0FBRyxFQUFFLEVBQUUsQ0FBQztRQUN0QixNQUFNLENBQUMsRUFBRSxHQUFHO1VBQUM7VUFBTTtTQUFFO1FBQ3JCO1FBQ0EsV0FBVztRQUNYLE9BQU87TUFDVDtNQUNBLElBQUksQ0FBQyxVQUFVO1FBQ2I7TUFDRjtJQUNGO0lBRUE7Ozs7S0FJQyxHQUNELE1BQU0sU0FBUyxLQUFLLEtBQUssQ0FBQywrQkFBK0IsRUFBRTtJQUMzRCxJQUFLLElBQUksSUFBSSxPQUFPLE1BQU0sR0FBRyxHQUFHLEtBQUssR0FBRyxJQUFLO01BQzNDLE1BQU0sQ0FBQyxLQUFLLEdBQUcsTUFBTSxDQUFDLEVBQUU7TUFDeEIsSUFBSyxJQUFJLElBQUksT0FBTyxNQUFNLEdBQUcsR0FBRyxLQUFLLEdBQUcsSUFBSztRQUMzQyxJQUFJLE1BQU0sQ0FBQyxFQUFFLENBQUMsT0FBTyxDQUFDLFVBQVUsQ0FBQyxHQUFHO1VBQ2xDLE1BQU0sQ0FBQyxFQUFFLEdBQUcsTUFBTSxDQUFDLEVBQUUsQ0FBQyxPQUFPLENBQUMsTUFBTSxNQUFNLENBQUMsRUFBRSxDQUFDLEVBQUU7VUFDaEQ7UUFDRjtNQUNGO0lBQ0Y7SUFFQSxJQUFJLENBQUMsSUFBSSxDQUFDLE1BQU0sQ0FBQyxRQUFRLE9BQU8sVUFBVSxJQUFJLENBQUMsT0FBTyxFQUFFO0lBRXhELE9BQU87RUFDVDtFQUVBLGNBQXdEO0lBQ3RELElBQUksU0FBUyxJQUFJLENBQUMsSUFBSSxDQUFDLGNBQWM7SUFDckMsSUFBSSxXQUFXLElBQUk7TUFDakIsT0FBTztRQUFDO1FBQU0sRUFBRTtRQUFFLEVBQUU7T0FBQyxDQUFDLGNBQWM7O0lBQ3RDO0lBRUEsSUFBSSxlQUFlO0lBQ25CLE1BQU0sc0JBQXNDLEVBQUU7SUFDOUMsTUFBTSxzQkFBc0MsRUFBRTtJQUU5QyxTQUFTLE9BQU8sT0FBTyxDQUFDLHlCQUF5QixDQUFDLEdBQUcsY0FBYztNQUNqRSxJQUFJLE9BQU8saUJBQWlCLGFBQWE7UUFDdkMsbUJBQW1CLENBQUMsRUFBRSxhQUFhLEdBQUcsT0FBTztRQUM3QyxPQUFPO01BQ1Q7TUFDQSxJQUFJLE9BQU8sZUFBZSxhQUFhO1FBQ3JDLG1CQUFtQixDQUFDLE9BQU8sWUFBWSxHQUFHLEVBQUU7UUFDNUMsT0FBTztNQUNUO01BRUEsT0FBTztJQUNUO0lBRUEsT0FBTztNQUFDLElBQUksT0FBTyxDQUFDLENBQUMsRUFBRSxPQUFPLENBQUM7TUFBRztNQUFxQjtLQUFvQjtFQUM3RTtBQUNGIn0=