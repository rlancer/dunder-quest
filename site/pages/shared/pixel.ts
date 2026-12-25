// Pixel art drawn as grids of letters. site/sky.ts draws the site's coins, pointer and sky
// with it at build time, and the game pages' playthings (site/pages/<game>/fun.ts)
// draw theirs in the browser, so nothing here may touch the DOM: that's in
// page.ts.

export type Art = { rows: string[]; colors: Record<string, string> };

/** Pixel art as an SVG: rows of letters, "." empty and every other letter a
 * colour from the palette; `scale` CSS pixels to a pixel, crisp at any zoom.
 * A run of one colour along a row is one <rect>. */
export function pixelSvg({ rows, colors }: Art, scale = 1): string {
  const width = Math.max(...rows.map((row) => row.length));
  let rects = "";
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const c = row[x];
      let end = x + 1;
      while (end < row.length && row[end] === c) end++;
      if (c !== ".") rects += `<rect x="${x}" y="${y}" width="${end - x}" height="1" fill="${colors[c]}"/>`;
      x = end;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width * scale}" height="${rows.length * scale}" viewBox="0 0 ${width} ${rows.length}" shape-rendering="crispEdges">${rects}</svg>\n`;
}

/** Several grids side by side, as the frames of one sprite sheet. */
export function sheet(frames: string[][]): string[] {
  return frames[0].map((_, y) => frames.map((frame) => frame[y]).join(""));
}

/** An SVG as a url() for CSS or an <img>'s src. */
export const svgUrl = (svg: string): string => `data:image/svg+xml,${encodeURIComponent(svg.trim())}`;

/** Pixel art straight to a url(). */
export const pixelUrl = (art: Art, scale = 1): string => svgUrl(pixelSvg(art, scale));
