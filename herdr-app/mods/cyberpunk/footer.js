// Adapted from Herdr's shipped `workspace-chrome` mod (Apache-2.0); modified.
// The sidebar's foot: SETTINGS (with a cyan dot when an update is ready) and
// ADD MACHINE. On the rail: icons only, with tooltips.

import { div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { run, updates } from "herdr";
import { ICON, narrow, neon } from "./kit.js";

export default class FooterRole {
  init() {}

  render(_cx) {
    const n = neon(), t = n.t;
    const collapsed = narrow();
    const row = (id, icon, label, dim, action) => h_flex().id(id).h(28).px(8).gap(9).items_center()
      .when(collapsed, (el) => el.relative().w(32).px(0).justify_center().tooltip(label))
      .text_color(dim ? t.dim : t.muted)
      .hover((s) => s.bg(t.hover).text_color(n.cyan)).cursor_pointer()
      .on_click(action)
      .child(svg(ICON(icon)).size(14))
      .when(!collapsed, (el) => el.child(label));
    const ready = div().size(6).bg(n.cyan);
    return v_flex().size_full().bg(t.chrome).border_t(1).border_color(t.border).px(8).pt(4).pb(8).text_size(11.5).font_semibold()
      .when(collapsed, (el) => el.px(0).items_center())
      .child(row("settings", "settings", "SETTINGS", false, () => run("app.settings"))
        .when(Boolean(updates().app.ready), (el) => el.child(collapsed ? ready.absolute().top(5).right(6) : ready)))
      .child(row("machine", "plus", "ADD MACHINE", true, () => run("mod.open", { name: "machine-add" })));
  }
}
