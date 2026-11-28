// Cyberpunk kit: the shared bits every role draws with.
// Colors come from theme() so a theme pick still reads; in the layout's own
// theme (themes/cyberpunk.json) solid is magenta, accent cyan, done yellow.

import { div, svg, image, PathBuilder, Background } from "gpui-kit";
import { h_flex } from "gpui-base";
import { layout, theme } from "herdr";

export const ICON = (name) => `mods/cyberpunk/icons/${name}.svg`;

export function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

// The sidebar's rail goes by its width, as in the shipped mods.
export const narrow = () => (find(layout(), "sidebar")?.size?.px ?? Infinity) < 160;

// Neon names over the theme's own.
export function neon() {
  const t = theme();
  return {
    t,
    pink: t.solid ?? t.accent,
    cyan: t.accent,
    yellow: t.done,
    red: t.blocked,
    status: (s) => t[s] ?? t.dim,
  };
}

// A color with alpha: "#rrggbb" + "aa".
export const alpha = (c, a) => (typeof c === "string" && c.length === 7 ? c + a : c);

// ---- shapes (native paths; percent coordinates follow the element's box)

const poly = (pts) => PathBuilder.fill().add_polygon(pts, true).build();

/** A layer that fills its (relative) parent. */
const layer = (path, color) => window.paint_path(path, color).absolute().top(0).left(0).size_full();

/** A w×h triangle used as a slanted edge in a row: "tl" fills the top-left half (◤), "bl" the bottom-left (◣), "tr" ◥, "br" ◢. */
export function wedge(w, h, color, corner = "tl") {
  const pts = {
    tl: [["0%", "0%"], ["100%", "0%"], ["0%", "100%"]],
    bl: [["0%", "0%"], ["100%", "100%"], ["0%", "100%"]],
    tr: [["0%", "0%"], ["100%", "0%"], ["100%", "100%"]],
    br: [["100%", "0%"], ["100%", "100%"], ["0%", "100%"]],
  }[corner];
  return div().w(w).h(h).flex_none().relative().child(layer(poly(pts), color));
}

/** Cuts a corner off a box: a triangle in the color behind it, absolutely placed. */
export function notch(size, behind, corner = "tr") {
  const pts = {
    tl: [["0%", "0%"], ["100%", "0%"], ["0%", "100%"]],
    tr: [["0%", "0%"], ["100%", "0%"], ["100%", "100%"]],
    bl: [["0%", "0%"], ["100%", "100%"], ["0%", "100%"]],
    br: [["100%", "0%"], ["100%", "100%"], ["0%", "100%"]],
  }[corner];
  const el = div().absolute().size(size).child(layer(poly(pts), behind));
  return corner === "tl" ? el.top(0).left(0) : corner === "tr" ? el.top(0).right(0) : corner === "bl" ? el.bottom(0).left(0) : el.bottom(0).right(0);
}

/** Faint horizontal scanlines over a (relative, overflow-hidden) parent. */
export function scanlines(color, gap = 3, rows = 360) {
  let b = PathBuilder.stroke(1);
  for (let i = 0; i < rows; i++) b = b.move_to("0%", i * gap + 0.5).line_to("100%", i * gap + 0.5);
  return window.paint_path(b.build(), color).absolute().top(0).left(0).size_full();
}

/** A left-to-right fade, for rules that trail off. */
export function fade(from, to, angle = 90) {
  return window.paint_path(poly([["0%", "0%"], ["100%", "0%"], ["100%", "100%"], ["0%", "100%"]]), Background.linear_gradient(angle, from, to)).absolute().top(0).left(0).size_full();
}

/** HUD corner brackets: four L marks around a (relative) parent. */
export function brackets(color, len = 7, w = 1) {
  const mk = (pos) => div().absolute().w(len).h(len).border_color(color);
  return [
    mk().top(0).left(0).border_t(w).border_l(w),
    mk().top(0).right(0).border_t(w).border_r(w),
    mk().bottom(0).left(0).border_b(w).border_l(w),
    mk().bottom(0).right(0).border_b(w).border_r(w),
  ];
}

// ---- type

/** A section label: "// AGENTS" in small caps with a trailing rule. */
export function sectionLabel(id, text, color, rule, extra) {
  return h_flex().id(id).w_full().gap(8).items_center()
    .child(div().flex_none().text_size(10.5).font_semibold().text_color(color).child(`// ${text.toUpperCase()}`))
    .child(div().flex_1().h(1).relative().child(fade(rule, alpha(rule, "00"))))
    .when(Boolean(extra), (el) => el.child(extra));
}

// Glitch frames: mostly the word itself, a short burst of noise every few seconds.
const NOISE = "▚▞▓▒░#%$&@/\\_|";
function corrupt(text, seed) {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    out += c !== " " && (i * 7 + seed * 13) % 5 === 0 ? NOISE[(i + seed * 3) % NOISE.length] : c;
  }
  return out;
}
export function glitchFrames(text, calm = 36) {
  return [...Array(calm).fill(text), corrupt(text, 1), corrupt(text, 2), text, corrupt(text, 3)];
}

/**
 * A blocked chip: the word in the blocked color with a cyan and a magenta ghost
 * 1 px either side (chromatic split), glitching briefly every ~3.6 s.
 */
export function glitchChip(id, text, n, size = 10) {
  const { red, cyan, pink } = n;
  const word = (c) => div().whitespace_nowrap().text_size(size).font_bold().text_color(c);
  // Ghosts sit on the same baseline as the word, 1 px left (cyan) and right (magenta).
  const ghost = (c, x) => div().absolute().top(0).bottom(0).left(6 + x).flex().items_center().child(word(c).child(text));
  return div().id(id).flex_none().relative().h(17).px(6).flex().items_center()
    .bg(alpha(red, "1f")).border_1().border_color(alpha(red, "99"))
    .child(ghost(alpha(cyan, "55"), -1))
    .child(ghost(alpha(pink, "55"), 1))
    .child(word(red).relative().frames(glitchFrames(text), 100).child(text));
}

/** A small status tag in a box: RUN, DONE, IDLE. */
export function tag(text, color, filled = false, size = 9.5) {
  return div().flex_none().h(15).px(5).flex().items_center().whitespace_nowrap()
    .text_size(size).font_bold()
    .when(filled, (el) => el.bg(color).text_color("#04050a"))
    .when(!filled, (el) => el.border_1().border_color(alpha(color, "88")).text_color(color))
    .child(text);
}

/** The program's icon from the app's table. */
export function programIcon(p, size, color) {
  if (!p?.icon) return null;
  return p.tint ? svg(p.icon).size(size).flex_none().text_color(color) : image(p.icon).w(size).h(size).flex_none();
}

/** The working spinner, cyan. */
export const spinner = (color, size = 12) => svg(ICON("spinner")).size(size).flex_none().text_color(color).spin(900);
