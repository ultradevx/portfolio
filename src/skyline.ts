// The shape of a page that ends in a row of houses at the top. top is where the highest one would begin.
export function skyline(top: number, high: number) {
  // Each house has a width, a height and a kind: flat, with steps like in the thirties, or with a needle
  const houses: [number, number, string][] = [[74, 0.3, "flat"], [58, 0.52, "steps"], [92, 0.24, "flat"], [66, 0.7, "needle"], [84, 0.38, "flat"], [54, 0.6, "steps"], [100, 0.2, "flat"], [70, 0.46, "flat"], [62, 0.86, "needle"], [88, 0.34, "steps"]];
  const points: [number, number][] = [];
  for (let x = -20, i = 0; x < innerWidth; i++) {
    const [wide, part, kind] = houses[i % houses.length];
    const y = top + high * (1 - part);
    const step = high * 0.09;
    if (kind === "flat") points.push([x, y], [x + wide, y]);
    else {
      points.push([x, y + step * 2], [x + wide * 0.16, y + step * 2], [x + wide * 0.16, y + step], [x + wide * 0.32, y + step], [x + wide * 0.32, y]);
      if (kind === "needle") points.push([x + wide * 0.46, y], [x + wide * 0.49, y - high * 0.14], [x + wide * 0.51, y - high * 0.14], [x + wide * 0.54, y]);
      points.push([x + wide * 0.68, y], [x + wide * 0.68, y + step], [x + wide * 0.84, y + step], [x + wide * 0.84, y + step * 2], [x + wide, y + step * 2]);
    }
    x += wide;
  }
  const bottom = innerHeight + high * 3;
  points.push([innerWidth + 200, bottom], [-20, bottom]);
  return `polygon(${points.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(", ")})`;
}
