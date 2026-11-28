// Adapted from Herdr's shipped `pane` mod (Apache-2.0); modified: restyled.
// A pane's header (the layout's pane frame header): a slanted ID tag with the
// program and name (cyan when the pane has the keyboard), the folder and
// branch, the agent status, and on hover split / zoom / close.
// Props from the app: { pane, terminal }. Click: focus the pane.

import { div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { panes, props, run, home } from "herdr";
import { ICON, neon, alpha, wedge, programIcon, glitchChip, tag, spinner } from "./kit.js";

function folder(cwd) {
  if (!cwd) return "";
  const h = home();
  return cwd === h ? "~" : cwd.startsWith(h + "/") ? "~" + cwd.slice(h.length) : cwd;
}

export default class PaneHeader {
  init() { this.hovered = false; }

  button(t, id, icon, command, args) {
    return div().id(id).p(3).text_color(t.dim)
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .on_click((_e, cx) => { cx.stop_propagation(); run(command, args); })
      .child(svg(ICON(icon)).size(13));
  }

  render(_cx) {
    const n = neon(), t = n.t;
    const p = panes().find((x) => x.pane === props()?.pane);
    if (!p) return div();
    const pane = p.pane;
    const on = p.focused;
    const name = p.name || ((p.program?.agent || p.program?.shell) && p.program.name) || p.title || p.program?.name || "shell";
    const tagBg = on ? n.cyan : t.raised;
    const tagFg = on ? t.accent_foreground : t.muted;
    const st = p.status;
    const H = 26;
    return h_flex().id(`cp-head-${pane}`).size_full().items_center().bg(t.background)
      .border_b(1).border_color(on ? alpha(n.cyan, "55") : t.border)
      .text_size(11.5)
      .on_hover((h, cx) => { this.hovered = h; cx.notify(); })
      .on_click(() => run("pane.focus", { pane }))
      // The ID tag: program and name on a block that ends in a slant.
      .child(h_flex().h(H).flex_none().items_center()
        .child(h_flex().h_full().pl(9).pr(6).gap(7).items_center().bg(tagBg).text_color(tagFg)
          .child(programIcon(p.program, 13, tagFg) ?? div())
          .child(div().max_w(220).truncate().font_bold().child(name.toUpperCase())))
        .child(wedge(12, H, tagBg, "tl"))
        .child(div().w(3).h(H).flex_none().bg(on ? alpha(n.pink, "cc") : "#00000000"))
        .child(wedge(9, H, on ? alpha(n.pink, "cc") : "#00000000", "tl")))
      .child(h_flex().flex_1().min_w(0).px(8).gap(8).items_center()
        .child(div().flex_none().text_color(t.dim).child(p.terminal ? `[${p.terminal}]` : "[mod]"))
        .child(div().min_w(0).truncate().text_color(t.muted).child(folder(p.cwd)))
        .when(Boolean(p.branch), (el) => el.child(h_flex().flex_none().gap(4).items_center().text_color(n.pink)
          .child(svg(ICON("git-branch")).size(11)).child(div().max_w(160).truncate().child(p.branch)))))
      .child(h_flex().flex_none().pr(8).gap(6).items_center()
        .when(st === "working", (el) => el.child(h_flex().gap(5).items_center().child(spinner(n.cyan, 11)).child(tag("RUN", n.cyan))))
        .when(st === "blocked", (el) => el.child(glitchChip(`cp-blk-${pane}`, "NEEDS YOU", n)))
        .when(st === "done", (el) => el.child(tag("DONE", n.yellow, true)))
        .when(st === "idle", (el) => el.child(tag("IDLE", t.dim)))
        .when(Boolean(p.zoomed), (el) => el.child(tag("ZOOM", n.pink)))
        .when(this.hovered, (el) => el
          .child(this.button(t, `cp-r-${pane}`, "split-right", "pane.split", { direction: "right", pane }))
          .child(this.button(t, `cp-d-${pane}`, "split-down", "pane.split", { direction: "down", pane }))
          .child(this.button(t, `cp-z-${pane}`, p.zoomed ? "unzoom" : "zoom", "pane.zoom", { pane }))
          .child(this.button(t, `cp-x-${pane}`, "close", "pane.close", { pane }))));
  }
}
