// Adapted from Herdr's shipped `toast` mod (Apache-2.0); modified: restyled.
// Notifications, HUD style (the layout root's "toast": "cyberpunk"). Herdr hands
// every notification to this role with props { title, body, level, icon,
// action, timeout, overlay } (no role). A 3 px bar and a "// ALERT"-style
// label in the level's color, the title and the body.
// Errors (an agent needs you) carry the glitching chip. Click: run the action
// and dismiss. A "needs login" notice gets the command with a Copy button.

import { div, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { props, closeOverlay, run } from "herdr";
import { neon, alpha, glitchChip } from "./kit.js";

const LEVEL = {
  error: { label: "ALERT", color: (n) => n.red },
  warning: { label: "WARN", color: (n) => n.cyan },
  success: { label: "DONE", color: (n) => n.yellow },
  info: { label: "SIGNAL", color: (n) => n.cyan },
};

export default class ToastRole {
  init() { this.copied = false; }

  render(_cx) {
    const n = neon(), t = n.t;
    const p = props() ?? {};
    // Herdr posts "… finished" as info: show it in the done color like the rest of the layout.
    const finished = (p.level ?? "info") === "info" && /\bfinished\b/i.test(p.title ?? "");
    const lv = finished ? LEVEL.success : LEVEL[p.level] ?? LEVEL.info;
    const color = lv.color(n);
    const login = /^([a-z0-9][a-z0-9_.-]{0,31}) needs login; run hc machine login \1$/.exec(p.body ?? "");
    const command = login ? `hc machine login ${login[1]}` : null;
    const text = (value) => p.fitHeight
      ? div().child(value)
      : div().truncate().child(typeof value === "string" ? value.split("\n", 1)[0] : value);
    return h_flex().id("toast")
      .when(p.fitHeight, (el) => el.w_full().min_h(70).flex_none())
      .when(!p.fitHeight, (el) => el.size_full())
      .items_stretch().bg(t.popover).cursor_pointer()
      .hover((s) => s.bg(t.hover))
      .on_click(() => {
        if (p.action?.name) run(p.action.name, p.action.args ?? {});
        closeOverlay(p.overlay);
      })
      // The level bar on the left edge.
      .child(div().w(3).flex_none().bg(color))
      .child(h_flex().flex_1().min_w(0).pl(14).pr(16).gap(12).items_center()
        .when(p.fitHeight, (el) => el.py(10))
        .when(Boolean(p.icon), (el) => el.child(image(p.icon).w(18).h(18).flex_none()))
        .child(v_flex().flex_1().min_w(0).gap(2)
          .child(h_flex().gap(8).items_center()
            .child(div().flex_none().text_size(9.5).font_bold().text_color(color).child(`// ${lv.label}`))
            .child(div().flex_1().h(1).bg(alpha(color, "44"))))
          .child(text(login ? `${login[1]} needs a login: run` : p.title ?? "").font_semibold().text_size(13).text_color(t.foreground))
          .when(!login && Boolean(p.body), (el) => el.child(text(p.body).text_size(11.5).text_color(t.muted)))
          .when(Boolean(login), (el) => el.child(h_flex().gap(8).items_center()
            .child(div().flex_1().min_w(0).truncate().tooltip(command).text_size(11.5).text_color(n.cyan).child(command))
            .child(div().id("toast-login-copy").flex_none().px(7).py(2).border_1().border_color(alpha(n.cyan, "88"))
              .text_size(11).font_semibold().text_color(n.cyan).cursor_pointer().hover((s) => s.bg(alpha(n.cyan, "22")))
              .on_click((_e, cx) => { cx.stop_propagation(); cx.write_to_clipboard(command); this.copied = true; cx.notify(); })
              .child(this.copied ? "COPIED" : "COPY")))))
        .when(p.level === "error" && !login, (el) => el.child(glitchChip("toast-blk", "NEEDS YOU", n))));
  }
}
