// Copyright 2018-2024 the Deno authors. All rights reserved. MIT license.
// This module is browser compatible.
/** Options for {@linkcode TextLineStream}. */ /**
 * Transform a stream into a stream where each chunk is divided by a newline,
 * be it `\n` or `\r\n`. `\r` can be enabled via the `allowCR` option.
 *
 * @example
 * ```ts
 * import { TextLineStream } from "@std/streams/text_line_stream";
 *
 * const res = await fetch("https://example.com");
 * const lines = res.body!
 *   .pipeThrough(new TextDecoderStream())
 *   .pipeThrough(new TextLineStream());
 * ```
 */ export class TextLineStream extends TransformStream {
  #currentLine = "";
  /** Constructs a new instance. */ constructor(options = {
    allowCR: false
  }){
    super({
      transform: (chars, controller)=>{
        chars = this.#currentLine + chars;
        while(true){
          const lfIndex = chars.indexOf("\n");
          const crIndex = options.allowCR ? chars.indexOf("\r") : -1;
          if (crIndex !== -1 && crIndex !== chars.length - 1 && (lfIndex === -1 || lfIndex - 1 > crIndex)) {
            controller.enqueue(chars.slice(0, crIndex));
            chars = chars.slice(crIndex + 1);
            continue;
          }
          if (lfIndex === -1) break;
          const endIndex = chars[lfIndex - 1] === "\r" ? lfIndex - 1 : lfIndex;
          controller.enqueue(chars.slice(0, endIndex));
          chars = chars.slice(lfIndex + 1);
        }
        this.#currentLine = chars;
      },
      flush: (controller)=>{
        if (this.#currentLine === "") return;
        const currentLine = options.allowCR && this.#currentLine.endsWith("\r") ? this.#currentLine.slice(0, -1) : this.#currentLine;
        controller.enqueue(currentLine);
      }
    });
  }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BzdGQvc3RyZWFtcy8wLjIxNy4wL3RleHRfbGluZV9zdHJlYW0udHMiXSwic291cmNlc0NvbnRlbnQiOlsiLy8gQ29weXJpZ2h0IDIwMTgtMjAyNCB0aGUgRGVubyBhdXRob3JzLiBBbGwgcmlnaHRzIHJlc2VydmVkLiBNSVQgbGljZW5zZS5cbi8vIFRoaXMgbW9kdWxlIGlzIGJyb3dzZXIgY29tcGF0aWJsZS5cblxuLyoqIE9wdGlvbnMgZm9yIHtAbGlua2NvZGUgVGV4dExpbmVTdHJlYW19LiAqL1xuZXhwb3J0IGludGVyZmFjZSBUZXh0TGluZVN0cmVhbU9wdGlvbnMge1xuICAvKipcbiAgICogQWxsb3cgc3BsaXR0aW5nIGJ5IGBcXHJgLlxuICAgKlxuICAgKiBAZGVmYXVsdCB7ZmFsc2V9XG4gICAqL1xuICBhbGxvd0NSPzogYm9vbGVhbjtcbn1cblxuLyoqXG4gKiBUcmFuc2Zvcm0gYSBzdHJlYW0gaW50byBhIHN0cmVhbSB3aGVyZSBlYWNoIGNodW5rIGlzIGRpdmlkZWQgYnkgYSBuZXdsaW5lLFxuICogYmUgaXQgYFxcbmAgb3IgYFxcclxcbmAuIGBcXHJgIGNhbiBiZSBlbmFibGVkIHZpYSB0aGUgYGFsbG93Q1JgIG9wdGlvbi5cbiAqXG4gKiBAZXhhbXBsZVxuICogYGBgdHNcbiAqIGltcG9ydCB7IFRleHRMaW5lU3RyZWFtIH0gZnJvbSBcIkBzdGQvc3RyZWFtcy90ZXh0X2xpbmVfc3RyZWFtXCI7XG4gKlxuICogY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goXCJodHRwczovL2V4YW1wbGUuY29tXCIpO1xuICogY29uc3QgbGluZXMgPSByZXMuYm9keSFcbiAqICAgLnBpcGVUaHJvdWdoKG5ldyBUZXh0RGVjb2RlclN0cmVhbSgpKVxuICogICAucGlwZVRocm91Z2gobmV3IFRleHRMaW5lU3RyZWFtKCkpO1xuICogYGBgXG4gKi9cbmV4cG9ydCBjbGFzcyBUZXh0TGluZVN0cmVhbSBleHRlbmRzIFRyYW5zZm9ybVN0cmVhbTxzdHJpbmcsIHN0cmluZz4ge1xuICAjY3VycmVudExpbmUgPSBcIlwiO1xuXG4gIC8qKiBDb25zdHJ1Y3RzIGEgbmV3IGluc3RhbmNlLiAqL1xuICBjb25zdHJ1Y3RvcihvcHRpb25zOiBUZXh0TGluZVN0cmVhbU9wdGlvbnMgPSB7IGFsbG93Q1I6IGZhbHNlIH0pIHtcbiAgICBzdXBlcih7XG4gICAgICB0cmFuc2Zvcm06IChjaGFycywgY29udHJvbGxlcikgPT4ge1xuICAgICAgICBjaGFycyA9IHRoaXMuI2N1cnJlbnRMaW5lICsgY2hhcnM7XG5cbiAgICAgICAgd2hpbGUgKHRydWUpIHtcbiAgICAgICAgICBjb25zdCBsZkluZGV4ID0gY2hhcnMuaW5kZXhPZihcIlxcblwiKTtcbiAgICAgICAgICBjb25zdCBjckluZGV4ID0gb3B0aW9ucy5hbGxvd0NSID8gY2hhcnMuaW5kZXhPZihcIlxcclwiKSA6IC0xO1xuXG4gICAgICAgICAgaWYgKFxuICAgICAgICAgICAgY3JJbmRleCAhPT0gLTEgJiYgY3JJbmRleCAhPT0gKGNoYXJzLmxlbmd0aCAtIDEpICYmXG4gICAgICAgICAgICAobGZJbmRleCA9PT0gLTEgfHwgKGxmSW5kZXggLSAxKSA+IGNySW5kZXgpXG4gICAgICAgICAgKSB7XG4gICAgICAgICAgICBjb250cm9sbGVyLmVucXVldWUoY2hhcnMuc2xpY2UoMCwgY3JJbmRleCkpO1xuICAgICAgICAgICAgY2hhcnMgPSBjaGFycy5zbGljZShjckluZGV4ICsgMSk7XG4gICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBpZiAobGZJbmRleCA9PT0gLTEpIGJyZWFrO1xuXG4gICAgICAgICAgY29uc3QgZW5kSW5kZXggPSBjaGFyc1tsZkluZGV4IC0gMV0gPT09IFwiXFxyXCIgPyBsZkluZGV4IC0gMSA6IGxmSW5kZXg7XG4gICAgICAgICAgY29udHJvbGxlci5lbnF1ZXVlKGNoYXJzLnNsaWNlKDAsIGVuZEluZGV4KSk7XG4gICAgICAgICAgY2hhcnMgPSBjaGFycy5zbGljZShsZkluZGV4ICsgMSk7XG4gICAgICAgIH1cblxuICAgICAgICB0aGlzLiNjdXJyZW50TGluZSA9IGNoYXJzO1xuICAgICAgfSxcbiAgICAgIGZsdXNoOiAoY29udHJvbGxlcikgPT4ge1xuICAgICAgICBpZiAodGhpcy4jY3VycmVudExpbmUgPT09IFwiXCIpIHJldHVybjtcbiAgICAgICAgY29uc3QgY3VycmVudExpbmUgPSBvcHRpb25zLmFsbG93Q1IgJiYgdGhpcy4jY3VycmVudExpbmUuZW5kc1dpdGgoXCJcXHJcIilcbiAgICAgICAgICA/IHRoaXMuI2N1cnJlbnRMaW5lLnNsaWNlKDAsIC0xKVxuICAgICAgICAgIDogdGhpcy4jY3VycmVudExpbmU7XG4gICAgICAgIGNvbnRyb2xsZXIuZW5xdWV1ZShjdXJyZW50TGluZSk7XG4gICAgICB9LFxuICAgIH0pO1xuICB9XG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsMEVBQTBFO0FBQzFFLHFDQUFxQztBQUVyQyw0Q0FBNEMsR0FVNUM7Ozs7Ozs7Ozs7Ozs7Q0FhQyxHQUNELE9BQU8sTUFBTSx1QkFBdUI7RUFDbEMsQ0FBQyxXQUFXLEdBQUcsR0FBRztFQUVsQiwrQkFBK0IsR0FDL0IsWUFBWSxVQUFpQztJQUFFLFNBQVM7RUFBTSxDQUFDLENBQUU7SUFDL0QsS0FBSyxDQUFDO01BQ0osV0FBVyxDQUFDLE9BQU87UUFDakIsUUFBUSxJQUFJLENBQUMsQ0FBQyxXQUFXLEdBQUc7UUFFNUIsTUFBTyxLQUFNO1VBQ1gsTUFBTSxVQUFVLE1BQU0sT0FBTyxDQUFDO1VBQzlCLE1BQU0sVUFBVSxRQUFRLE9BQU8sR0FBRyxNQUFNLE9BQU8sQ0FBQyxRQUFRLENBQUM7VUFFekQsSUFDRSxZQUFZLENBQUMsS0FBSyxZQUFhLE1BQU0sTUFBTSxHQUFHLEtBQzlDLENBQUMsWUFBWSxDQUFDLEtBQUssQUFBQyxVQUFVLElBQUssT0FBTyxHQUMxQztZQUNBLFdBQVcsT0FBTyxDQUFDLE1BQU0sS0FBSyxDQUFDLEdBQUc7WUFDbEMsUUFBUSxNQUFNLEtBQUssQ0FBQyxVQUFVO1lBQzlCO1VBQ0Y7VUFFQSxJQUFJLFlBQVksQ0FBQyxHQUFHO1VBRXBCLE1BQU0sV0FBVyxLQUFLLENBQUMsVUFBVSxFQUFFLEtBQUssT0FBTyxVQUFVLElBQUk7VUFDN0QsV0FBVyxPQUFPLENBQUMsTUFBTSxLQUFLLENBQUMsR0FBRztVQUNsQyxRQUFRLE1BQU0sS0FBSyxDQUFDLFVBQVU7UUFDaEM7UUFFQSxJQUFJLENBQUMsQ0FBQyxXQUFXLEdBQUc7TUFDdEI7TUFDQSxPQUFPLENBQUM7UUFDTixJQUFJLElBQUksQ0FBQyxDQUFDLFdBQVcsS0FBSyxJQUFJO1FBQzlCLE1BQU0sY0FBYyxRQUFRLE9BQU8sSUFBSSxJQUFJLENBQUMsQ0FBQyxXQUFXLENBQUMsUUFBUSxDQUFDLFFBQzlELElBQUksQ0FBQyxDQUFDLFdBQVcsQ0FBQyxLQUFLLENBQUMsR0FBRyxDQUFDLEtBQzVCLElBQUksQ0FBQyxDQUFDLFdBQVc7UUFDckIsV0FBVyxPQUFPLENBQUM7TUFDckI7SUFDRjtFQUNGO0FBQ0YifQ==