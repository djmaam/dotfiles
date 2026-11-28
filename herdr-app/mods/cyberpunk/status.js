// Adapted from Herdr's shipped `workspace-status` mod (Apache-2.0); modified.
// The status strip: NET://<machine>, the shown space's branch, agent counts
// by status (RUN, !!, DONE, IDLE), the palette key, the layout name and a
// clock (a data timer, every 20 s, paused while the window isn't visible).

import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { spaces, agents, run, window, keys, shared } from "herdr";
import { neon } from "./kit.js";

function hint() {
  const mac = window()?.platform === "macos";
  const mod = { cmd: mac ? "⌘" : "Ctrl+", ctrl: mac ? "⌃" : "Ctrl+", shift: mac ? "⇧" : "Shift+", alt: mac ? "⌥" : "Alt+", option: mac ? "⌥" : "Alt+" };
  const b = keys().find((k) => k.section === "global" && k.action === "app.palette");
  const parts = b && b.keys.endsWith("--") ? [...b.keys.slice(0, -2).split("-"), "-"] : b?.keys.split("-");
  const key = parts && parts.map((p) => mod[p.toLowerCase()] ?? p.toUpperCase()).join("");
  return key ? `${key} COMMANDS` : "COMMANDS";
}

const clock = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

export default class StatusRole {
  init(_props, cx) {
    this.time = clock();
    cx.timer.every(20000, (cx) => {
      if (window()?.visible === false) return;
      const now = clock();
      if (now !== this.time) { this.time = now; cx.notify(); }
    });
  }

  render(_cx) {
    const n = neon(), t = n.t;
    const space = spaces().find((s) => s.active);
    const c = { working: 0, blocked: 0, done: 0, idle: 0 };
    for (const a of agents()) if (a.status in c) c[a.status]++;
    this.time = clock();
    const count = (label, k, color) => div().text_color(c[k] ? color : t.dim).child(`${label} ${c[k]}`);
    return h_flex().size_full().px(14).gap(16).items_center().bg(t.chrome).border_t(1).border_color(t.border)
      .text_size(11).text_color(t.muted).whitespace_nowrap().overflow_hidden()
      .child(h_flex().gap(6).items_center()
        .child(div().w(3).h(12).bg(n.pink))
        .child(div().text_color(t.foreground).child(`NET://${(space?.machine ?? "this-mac").toUpperCase()}`)))
      .when(Boolean(space?.branch), (el) => el.child(div().text_color(n.pink).child(space.branch)))
      .child(h_flex().gap(10)
        .child(count("RUN", "working", n.cyan))
        .child(count("!!", "blocked", n.red))
        .child(count("DONE", "done", n.yellow))
        .child(count("IDLE", "idle", t.dim)))
      .child(div().flex_1())
      .child(div().id("palette").text_color(t.dim).hover((s) => s.text_color(n.cyan)).on_click(() => run("app.palette")).child(hint()))
      .child(h_flex().gap(5).text_color(t.dim).child("LAYOUT").child(div().text_color(n.cyan).child(String(shared("layout") ?? "cyberpunk").toUpperCase())))
      .child(div().text_color(t.foreground).child(this.time));
  }
}
