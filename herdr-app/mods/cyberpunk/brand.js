// Adapted from Herdr's shipped `workspace-chrome` mod (Apache-2.0); modified.
// The sidebar's top: the HERDR//NET logotype (a cyan and a magenta ghost 1.5 px
// either side), SYS.ONLINE with a slow-blinking cursor block, and the search
// and sidebar buttons. Leaves room for the macOS window buttons. On the rail it
// shows only the sidebar button (none on macOS: the agents list's » unfolds).

import { div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { run, window, shared, setShared, layout } from "herdr";
import { ICON, find, narrow, neon, alpha } from "./kit.js";

function toggleSidebar() {
  const width = find(layout(), "sidebar")?.size?.px;
  if (!narrow()) setShared("sidebar.width", width);
  setShared("sidebar.collapsed", !narrow());
  run("layout.resize", { id: "sidebar", px: narrow() ? (shared("sidebar.width") ?? 272) : window()?.platform === "macos" ? 76 : 44 });
}

export default class BrandRole {
  init() {}

  button(t, n, id, icon, action, tip) {
    return div().id(id).size(26).flex_none().flex().items_center().justify_center().text_color(t.muted)
      .hover((s) => s.bg(t.hover).text_color(n.cyan))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click(action).tooltip(tip)
      .child(svg(ICON(icon)).size(15));
  }

  render(_cx) {
    const n = neon(), t = n.t;
    const collapsed = narrow();
    const mac = window()?.platform === "macos";
    const word = (c) => div().text_size(16).font_bold().text_color(c).child("HERDR");
    const logo = div().relative().flex_none()
      .child(word(alpha(n.cyan, "bb")).absolute().top(0).left(-1.5))
      .child(word(alpha(n.pink, "bb")).absolute().top(0).left(1.5))
      .child(word(t.foreground).relative());
    return h_flex().size_full().bg(t.chrome).border_b(1).border_color(t.border)
      .pl(collapsed ? 6 : 14).pr(10).gap(6).items_center()
      .when(mac && !window()?.fullscreen && !collapsed, (el) => el.pl(80))
      .when(!collapsed, (el) => el.child(v_flex().flex_1().min_w(0).gap(1)
        .child(h_flex().gap(4).items_end()
          .child(logo)
          .child(div().pb(2).text_size(10).font_bold().text_color(n.pink).child("//NET")))
        .child(h_flex().gap(4).items_center().text_size(9).text_color(t.dim)
          .child("SYS.ONLINE")
          .child(div().w(5).h(8).bg(n.cyan).loop("opacity", { from: 0.25, to: 1, period: 2400 })))))
      .when(!collapsed, (el) => el.child(this.button(t, n, "search", "search", () => run("mod.open", { name: "picker" }), "Find a space, tab or agent")))
      .when(!(collapsed && mac), (el) => el.child(this.button(t, n, "sidebar-toggle", "sidebar", toggleSidebar, "Fold the sidebar")));
  }
}
