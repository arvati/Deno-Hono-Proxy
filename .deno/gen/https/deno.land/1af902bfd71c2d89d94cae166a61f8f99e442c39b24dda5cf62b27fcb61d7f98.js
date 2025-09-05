import { Node } from './node.ts';
export class Trie {
  context = {
    varIndex: 0
  };
  root = new Node();
  insert(path, index, pathErrorCheckOnly) {
    const paramAssoc = [];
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
    this.root.insert(tokens, index, paramAssoc, this.context, pathErrorCheckOnly);
    return paramAssoc;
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL3JvdXRlci9yZWctZXhwLXJvdXRlci90cmllLnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB0eXBlIHsgUGFyYW1Bc3NvY0FycmF5LCBDb250ZXh0IH0gZnJvbSAnLi9ub2RlLnRzJ1xuaW1wb3J0IHsgTm9kZSB9IGZyb20gJy4vbm9kZS50cydcblxuZXhwb3J0IHR5cGUgUmVwbGFjZW1lbnRNYXAgPSBudW1iZXJbXVxuXG5leHBvcnQgY2xhc3MgVHJpZSB7XG4gIGNvbnRleHQ6IENvbnRleHQgPSB7IHZhckluZGV4OiAwIH1cbiAgcm9vdDogTm9kZSA9IG5ldyBOb2RlKClcblxuICBpbnNlcnQocGF0aDogc3RyaW5nLCBpbmRleDogbnVtYmVyLCBwYXRoRXJyb3JDaGVja09ubHk6IGJvb2xlYW4pOiBQYXJhbUFzc29jQXJyYXkge1xuICAgIGNvbnN0IHBhcmFtQXNzb2M6IFBhcmFtQXNzb2NBcnJheSA9IFtdXG5cbiAgICBjb25zdCBncm91cHM6IFtzdHJpbmcsIHN0cmluZ11bXSA9IFtdIC8vIFttYXJrLCBvcmlnaW5hbCBzdHJpbmddXG4gICAgZm9yIChsZXQgaSA9IDA7IDsgKSB7XG4gICAgICBsZXQgcmVwbGFjZWQgPSBmYWxzZVxuICAgICAgcGF0aCA9IHBhdGgucmVwbGFjZSgvXFx7W159XStcXH0vZywgKG0pID0+IHtcbiAgICAgICAgY29uc3QgbWFyayA9IGBAXFxcXCR7aX1gXG4gICAgICAgIGdyb3Vwc1tpXSA9IFttYXJrLCBtXVxuICAgICAgICBpKytcbiAgICAgICAgcmVwbGFjZWQgPSB0cnVlXG4gICAgICAgIHJldHVybiBtYXJrXG4gICAgICB9KVxuICAgICAgaWYgKCFyZXBsYWNlZCkge1xuICAgICAgICBicmVha1xuICAgICAgfVxuICAgIH1cblxuICAgIC8qKlxuICAgICAqICAtIHBhdHRlcm4gKDpsYWJlbCwgOmxhYmVsezAtOV0rfSwgLi4uKVxuICAgICAqICAtIC8qIHdpbGRjYXJkXG4gICAgICogIC0gY2hhcmFjdGVyXG4gICAgICovXG4gICAgY29uc3QgdG9rZW5zID0gcGF0aC5tYXRjaCgvKD86OlteXFwvXSspfCg/OlxcL1xcKiQpfC4vZykgfHwgW11cbiAgICBmb3IgKGxldCBpID0gZ3JvdXBzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBbbWFya10gPSBncm91cHNbaV1cbiAgICAgIGZvciAobGV0IGogPSB0b2tlbnMubGVuZ3RoIC0gMTsgaiA+PSAwOyBqLS0pIHtcbiAgICAgICAgaWYgKHRva2Vuc1tqXS5pbmRleE9mKG1hcmspICE9PSAtMSkge1xuICAgICAgICAgIHRva2Vuc1tqXSA9IHRva2Vuc1tqXS5yZXBsYWNlKG1hcmssIGdyb3Vwc1tpXVsxXSlcbiAgICAgICAgICBicmVha1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5yb290Lmluc2VydCh0b2tlbnMsIGluZGV4LCBwYXJhbUFzc29jLCB0aGlzLmNvbnRleHQsIHBhdGhFcnJvckNoZWNrT25seSlcblxuICAgIHJldHVybiBwYXJhbUFzc29jXG4gIH1cblxuICBidWlsZFJlZ0V4cCgpOiBbUmVnRXhwLCBSZXBsYWNlbWVudE1hcCwgUmVwbGFjZW1lbnRNYXBdIHtcbiAgICBsZXQgcmVnZXhwID0gdGhpcy5yb290LmJ1aWxkUmVnRXhwU3RyKClcbiAgICBpZiAocmVnZXhwID09PSAnJykge1xuICAgICAgcmV0dXJuIFsvXiQvLCBbXSwgW11dIC8vIG5ldmVyIG1hdGNoXG4gICAgfVxuXG4gICAgbGV0IGNhcHR1cmVJbmRleCA9IDBcbiAgICBjb25zdCBpbmRleFJlcGxhY2VtZW50TWFwOiBSZXBsYWNlbWVudE1hcCA9IFtdXG4gICAgY29uc3QgcGFyYW1SZXBsYWNlbWVudE1hcDogUmVwbGFjZW1lbnRNYXAgPSBbXVxuXG4gICAgcmVnZXhwID0gcmVnZXhwLnJlcGxhY2UoLyMoXFxkKyl8QChcXGQrKXxcXC5cXCpcXCQvZywgKF8sIGhhbmRsZXJJbmRleCwgcGFyYW1JbmRleCkgPT4ge1xuICAgICAgaWYgKHR5cGVvZiBoYW5kbGVySW5kZXggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIGluZGV4UmVwbGFjZW1lbnRNYXBbKytjYXB0dXJlSW5kZXhdID0gTnVtYmVyKGhhbmRsZXJJbmRleClcbiAgICAgICAgcmV0dXJuICckKCknXG4gICAgICB9XG4gICAgICBpZiAodHlwZW9mIHBhcmFtSW5kZXggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHBhcmFtUmVwbGFjZW1lbnRNYXBbTnVtYmVyKHBhcmFtSW5kZXgpXSA9ICsrY2FwdHVyZUluZGV4XG4gICAgICAgIHJldHVybiAnJ1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gJydcbiAgICB9KVxuXG4gICAgcmV0dXJuIFtuZXcgUmVnRXhwKGBeJHtyZWdleHB9YCksIGluZGV4UmVwbGFjZW1lbnRNYXAsIHBhcmFtUmVwbGFjZW1lbnRNYXBdXG4gIH1cbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFDQSxTQUFTLElBQUksUUFBUSxZQUFXO0FBSWhDLE9BQU8sTUFBTTtFQUNYLFVBQW1CO0lBQUUsVUFBVTtFQUFFLEVBQUM7RUFDbEMsT0FBYSxJQUFJLE9BQU07RUFFdkIsT0FBTyxJQUFZLEVBQUUsS0FBYSxFQUFFLGtCQUEyQixFQUFtQjtJQUNoRixNQUFNLGFBQThCLEVBQUU7SUFFdEMsTUFBTSxTQUE2QixFQUFFLENBQUMsMEJBQTBCOztJQUNoRSxJQUFLLElBQUksSUFBSSxJQUFPO01BQ2xCLElBQUksV0FBVztNQUNmLE9BQU8sS0FBSyxPQUFPLENBQUMsY0FBYyxDQUFDO1FBQ2pDLE1BQU0sT0FBTyxDQUFDLEdBQUcsRUFBRSxFQUFFLENBQUM7UUFDdEIsTUFBTSxDQUFDLEVBQUUsR0FBRztVQUFDO1VBQU07U0FBRTtRQUNyQjtRQUNBLFdBQVc7UUFDWCxPQUFPO01BQ1Q7TUFDQSxJQUFJLENBQUMsVUFBVTtRQUNiO01BQ0Y7SUFDRjtJQUVBOzs7O0tBSUMsR0FDRCxNQUFNLFNBQVMsS0FBSyxLQUFLLENBQUMsK0JBQStCLEVBQUU7SUFDM0QsSUFBSyxJQUFJLElBQUksT0FBTyxNQUFNLEdBQUcsR0FBRyxLQUFLLEdBQUcsSUFBSztNQUMzQyxNQUFNLENBQUMsS0FBSyxHQUFHLE1BQU0sQ0FBQyxFQUFFO01BQ3hCLElBQUssSUFBSSxJQUFJLE9BQU8sTUFBTSxHQUFHLEdBQUcsS0FBSyxHQUFHLElBQUs7UUFDM0MsSUFBSSxNQUFNLENBQUMsRUFBRSxDQUFDLE9BQU8sQ0FBQyxVQUFVLENBQUMsR0FBRztVQUNsQyxNQUFNLENBQUMsRUFBRSxHQUFHLE1BQU0sQ0FBQyxFQUFFLENBQUMsT0FBTyxDQUFDLE1BQU0sTUFBTSxDQUFDLEVBQUUsQ0FBQyxFQUFFO1VBQ2hEO1FBQ0Y7TUFDRjtJQUNGO0lBRUEsSUFBSSxDQUFDLElBQUksQ0FBQyxNQUFNLENBQUMsUUFBUSxPQUFPLFlBQVksSUFBSSxDQUFDLE9BQU8sRUFBRTtJQUUxRCxPQUFPO0VBQ1Q7RUFFQSxjQUF3RDtJQUN0RCxJQUFJLFNBQVMsSUFBSSxDQUFDLElBQUksQ0FBQyxjQUFjO0lBQ3JDLElBQUksV0FBVyxJQUFJO01BQ2pCLE9BQU87UUFBQztRQUFNLEVBQUU7UUFBRSxFQUFFO09BQUMsQ0FBQyxjQUFjOztJQUN0QztJQUVBLElBQUksZUFBZTtJQUNuQixNQUFNLHNCQUFzQyxFQUFFO0lBQzlDLE1BQU0sc0JBQXNDLEVBQUU7SUFFOUMsU0FBUyxPQUFPLE9BQU8sQ0FBQyx5QkFBeUIsQ0FBQyxHQUFHLGNBQWM7TUFDakUsSUFBSSxPQUFPLGlCQUFpQixhQUFhO1FBQ3ZDLG1CQUFtQixDQUFDLEVBQUUsYUFBYSxHQUFHLE9BQU87UUFDN0MsT0FBTztNQUNUO01BQ0EsSUFBSSxPQUFPLGVBQWUsYUFBYTtRQUNyQyxtQkFBbUIsQ0FBQyxPQUFPLFlBQVksR0FBRyxFQUFFO1FBQzVDLE9BQU87TUFDVDtNQUVBLE9BQU87SUFDVDtJQUVBLE9BQU87TUFBQyxJQUFJLE9BQU8sQ0FBQyxDQUFDLEVBQUUsT0FBTyxDQUFDO01BQUc7TUFBcUI7S0FBb0I7RUFDN0U7QUFDRiJ9