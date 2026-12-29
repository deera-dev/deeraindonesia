const shades = (v) =>
  Object.fromEntries([300, 400, 500, 600, 700].map((n) => [n, `rgb(var(${v}) / <alpha-value>)`]));

export const statusColors = {
  emerald: shades("--st-success"),
  green: shades("--st-success"),
  red: shades("--st-danger"),
  amber: shades("--st-warning"),
  sky: shades("--st-info"),
};
