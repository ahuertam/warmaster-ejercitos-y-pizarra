"use strict";
const paths = {
  target:"M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 11v2",
  camera:"M3 6h5l2-3h4l2 3h5v14H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  grid:"M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18",
  brigade:"M3 4h7v7H3zM14 4h7v7h-7zM3 14h7v6H3zM14 14h7v6h-7z",
  locked:"M4 10h16v11H4zM7 10V7a5 5 0 0 1 10 0v3M12 14v3",
  unlocked:"M4 10h16v11H4zM7 10V7a5 5 0 0 1 10 0M12 14v3",
  move:"M12 2v20M2 12h20M9 5l3-3 3 3M5 9l-3 3 3 3M9 19l3 3 3-3M19 9l3 3-3 3",
  ruler:"M2 16 16 2l6 6L8 22zM6 12l3 3m1-7 3 3m1-7 3 3",
  swords:"M4 3l4 1 13 14-3 3L4 7zM14 20l6-6M3 18l6-6M5 21l5-5M14 8l4-4 3-1-1 4-4 4",
  map:"M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15M15 6v15",
  book:"M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-5-2-10 1v15",
  folder:"M2 19V5q0-1 1-1h6l3 3h9q1 0 1 1v11q0 1-1 1H3q-1 0-1-1ZM2 10h20",
  save:"M4 3h13l4 4v14H3V3zM8 3v6h8V3M7 21v-8h10v8",
  download:"M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  upload:"M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5",
  pc:"M3 4h18v13H3zM8 21h8m-4-4v4M12 7v7m-3-3 3 3 3-3",
  search:"M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6",
  plus:"M12 5v14M5 12h14",close:"M6 6l12 12M6 18 18 6",down:"M5 9l7 7 7-7",
  arrow:"M4 12h16m-7-7 7 7-7 7",external:"M7 17 18 6M7 6h11v11",
  list:"M4 5h1m4 0h12M4 12h1m4 0h12M4 19h1m4 0h12",
  flag:"M5 22V3m0 1q4-3 8 0t8 0v10q-4 3-8 0t-8 0",
  shield:"M12 2q4 3 8 3v7q0 6-8 10-8-4-8-10V5q4 0 8-3Zm0 1v18",
  alert:"M12 3 1.8 21h20.4zM12 10v4m0 3v.2",
  crown:"M3 6l5 5 4-8 4 8 5-5-2 11H5zM6 21h12",
  horse:"M6 21h15q0-15-9-16L8 2v4l-6 8 3 3 5-3 2-3q1 4-4 6zm3-12h.2",
  bow:"M3 3Q21 3 21 21ZM3 21 20 4M14 4h6v6",
  axe:"M4 21 18 3m-8 4 8 6q4-4 3-10l-6 2-4-3L6 4z",
  gun:"M2 17 19 3l3 4L5 20zm6-5 3 4m5-10 3 4M9 18l4 3 2-2-4-3",
  cannon:"M3 14 20 4l2 5-10 5m-7 1-2-1M12 17a4 4 0 1 1-8 0 4 4 0 1 1 8 0zm0 0 9 3",
  star:"M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z",
  dice:"M3 3h18v18H3zM8 8h.1M16 8h.1M8 16h.1M16 16h.1M12 12h.1"
};
function icon(name) {
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`;
}
document.querySelectorAll("[data-icon]").forEach(el => el.insertAdjacentHTML("afterbegin",icon(el.dataset.icon)));
