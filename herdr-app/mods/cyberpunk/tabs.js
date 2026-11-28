// Adapted from Herdr's shipped `tabs` mod (Apache-2.0); modified: restyled
// (numbered flat cells, cyan rule, panel buttons), + moved after the tabs.
// The tab bar, HUD style: flat cells numbered 01, 02, ... with a 2 px cyan
// rule on top of the shown one. Same behaviour as the shipped `tabs` mod:
// click selects, drag onto another tab moves it, double-click renames,
// right-click opens the tab menu, the wheel steps through tabs, + opens the
// new menu, FILES / CHANGES open the side panel (remembered per space).

import { div, svg, image } from "gpui-kit";
import { h_flex, ScrollHandle } from "gpui-base";
import { spaces, panes, run, openOverlay, window, shared, layout, settings } from "herdr";
import { ICON, find, neon, spinner } from "./kit.js";

const clean = (s) => (s ?? "").replace(/^[^\p{L}\p{N}\p{Ps}\p{Pi}]+/u, "").replace(/^\[ [!.] \] /, "").trim();

function label(tab, lead) {
  const prog = lead?.program?.name;
  const base = tab.named ? tab.name : prog ?? "Terminal";
  if (!lead?.program?.agent) return base;
  const live = clean(lead.title);
  const path = /^[~/]|^[A-Za-z]:\\/.test((lead.title ?? "").replace(/^[^\p{L}\p{N}~/]+/u, ""));
  const telling = live && live !== lead.terminal && live !== prog && !path && !live.includes("@") && live.toLowerCase() !== lead.program.key;
  return (tab.name === prog || !tab.named) && telling ? live : base;
}

export default class TabsRole {
  init() {
    this.pressed = null;
    this.scroll = ScrollHandle.new();
    try { this.panels = JSON.parse(localStorage.getItem("panels") ?? "{}"); } catch { this.panels = {}; }
    if (!this.panels || typeof this.panels !== "object" || Array.isArray(this.panels)) this.panels = {};
    this.swipe = { acc: 0, steps: 0, at: 0, last: 0 };
  }

  wheel(e) {
    if (e.delta_lines) {
      if (e.delta_lines.y) run(e.delta_lines.y > 0 ? "tab.prev" : "tab.next");
      return;
    }
    const s = this.swipe, now = Date.now();
    if (e.touch_phase === "started" || now - s.at > 250 || e.delta.y * s.acc < 0) Object.assign(s, { acc: 0, steps: 0 });
    s.at = now;
    s.acc += e.delta.y;
    const need = s.steps ? 60 : 20;
    if (Math.abs(s.acc) < need || now - s.last < 100) return;
    s.acc -= Math.sign(s.acc) * need;
    s.steps++;
    s.last = now;
    run(e.delta.y > 0 ? "tab.prev" : "tab.next");
  }

  // The side panel is remembered per space, as in the shipped tab bar.
  syncPanel(space, panel, body, enabled) {
    if (!space || !panel) return;
    const now = panel.hidden ? null : body?.active ?? null;
    if (space.id !== this.space) {
      const first = this.space === undefined;
      this.space = space.id; this.pending = null;
      if (!(first && !(space.id in this.panels))) {
        const stored = this.panels[space.id] ?? null, want = enabled.includes(stored) ? stored : null;
        if (want !== now) {
          this.pending = { want, until: Date.now() + 1000 };
          if (want) { run("layout.select", { stack: "panel-body", child: want }); run("layout.show", { id: "panel" }); }
          else run("layout.hide", { id: "panel" });
          return;
        }
      }
    }
    if (this.pending) {
      if (this.pending.want !== now && Date.now() < this.pending.until) return;
      this.pending = null;
    }
    if (this.panels[space.id] === now) return;
    this.panels[space.id] = now;
    localStorage.setItem("panels", JSON.stringify(this.panels));
  }

  render(_cx) {
    const n = neon(), t = n.t;
    const space = spaces().find((p) => p.active);
    const shown = space?.tabs ?? [];
    const active = shown.findIndex((tab) => tab.active);
    const selected = shown[active]?.id;
    if (selected !== this.selected || active !== this.selectedIndex) {
      this.selected = selected;
      this.selectedIndex = active;
      if (active >= 0) this.scroll.scroll_to_item(active);
    }
    const stop = (_e, cx) => cx.stop_propagation();
    const all = panes();
    const item = (c, i) => {
      const lead = all.find((p) => p.tab === c.id && p.program?.agent) ?? all.find((p) => p.tab === c.id);
      const program = lead?.program;
      const name = label(c, lead);
      const on = c.active;
      return h_flex().id(`tab-${c.id}`).h_full().px(12).gap(7).items_center().flex_none().text_size(12.5)
        .when(i <= active, (el) => el.on_size_change((_size, cx) => { this.scroll.scroll_to_item(active); cx.notify(); }))
        .border_t(2).border_color(on ? n.cyan : "#00000000")
        .bg(on ? t.raised : "#00000000").text_color(on ? t.foreground : t.muted)
        .hover((s) => s.bg(t.hover))
        .on_mouse_down("left", (e, cx) => { cx.stop_propagation(); this.pressed = i; if (e.click_count === 2) run("tab.rename", { id: c.id }); })
        .on_mouse_up("left", () => {
          const from = this.pressed; this.pressed = null;
          if (from !== null && from !== i) run("tab.move", { id: shown[from].id, index: space.tabs.findIndex((x) => x.id === c.id) + 1 });
          else run("tab.select", { id: c.id });
        })
        .on_mouse_down("right", (_e, cx) => { cx.stop_propagation(); openOverlay({ mod: "menu", kind: "popup", width: 200, props: { tab: "tab", target: { id: c.id, space: space.id } } }); })
        .child(div().text_size(10.5).font_bold().text_color(on ? n.cyan : t.dim).child(String(c.index).padStart(2, "0")))
        .when(Boolean(program?.icon), (el) => el.child(program.tint ? svg(program.icon).size(13).text_color(on ? t.foreground : t.muted) : image(program.icon).size(13)))
        .child(div().max_w(170).truncate().child(c.zoomed ? `${name} [Z]` : name))
        .when(c.status === "working", (el) => el.child(spinner(n.cyan, 11)))
        .when(c.status === "blocked" || c.status === "done", (el) => el.child(div().size(6).bg(n.status(c.status))))
        .when(on, (el) => el.child(div().id(`close-${c.id}`).text_color(t.dim).hover((s) => s.text_color(n.red))
          .on_mouse_down("left", stop).on_click((_e, cx) => { cx.stop_propagation(); run("tab.close", { id: c.id }); })
          .child(svg(ICON("close")).size(12))));
    };
    const root = layout(), sidebar = find(root, "sidebar"), w = window();
    const lightsPadding = w?.platform === "macos" && w.titlebar === "none" && !w.fullscreen && root?.traffic_lights
      ? Math.max(10, (root.traffic_lights[0] + 64) / settings().zoom - (sidebar?.hidden ? 0 : sidebar?.size?.px ?? 0))
      : 10;
    const panel = find(root, "panel"), body = find(root, "panel-body");
    const enabled = shared("workspace.panels") ?? ["files", "changes"];
    this.syncPanel(space, panel, body, enabled);
    const panelButton = (id, text, icon) => {
      const on = panel && !panel.hidden && body?.active === id;
      return h_flex().id(`panel-${id}`).h(26).px(9).gap(6).flex_none().items_center()
        .text_size(11).font_semibold()
        .border_b(on ? 2 : 0).border_color(n.pink)
        .text_color(on ? t.foreground : t.muted)
        .hover((s) => s.bg(t.hover)).on_mouse_down("left", stop)
        .on_click(() => {
          if (on) run("layout.hide", { id: "panel" });
          else { run("layout.select", { stack: "panel-body", child: id }); run("layout.show", { id: "panel" }); }
        })
        .child(svg(ICON(icon)).size(13)).child(text);
    };
    return h_flex().size_full().min_w(0).pr(10).pl(lightsPadding).gap(2).items_center().bg(t.chrome).border_b(1).border_color(t.border)
      .on_mouse_up("left", () => { this.pressed = null; })
      .on_scroll_wheel((e) => this.wheel(e))
      .child(h_flex().id("tab-scroll").flex_1().min_w(0).h_full().items_center().gap(2).overflow_x_scrollbar().track_scroll(this.scroll)
        .on_size_change((_size, cx) => { if (active >= 0) { this.scroll.scroll_to_item(active); cx.notify(); } })
        .children(shown.map(item))
        .child(div().id("tab-new").ml(4).size(26).flex_none().flex().items_center().justify_center()
          .border_1().border_color(t.border).text_color(t.dim)
          .hover((s) => s.border_color(n.cyan).text_color(n.cyan))
          .on_mouse_down("left", stop)
          .on_click(() => openOverlay({ mod: "new-menu", kind: "popup", width: 250, height: 512 }))
          .child(svg(ICON("plus")).size(13))))
      .when(enabled.includes("files"), (el) => el.child(panelButton("files", "FILES", "files")))
      .when(enabled.includes("changes"), (el) => el.child(panelButton("changes", "CHANGES", "git-compare")))
      // Where the system draws no window buttons (Linux, Windows), the bar does.
      .when(Boolean(w?.buttons), (el) => el.child(div().w(1).h(18).mx(4).bg(t.border))
        .child(this.winButton(t, "minimize", "win-min", () => run("window.minimize")))
        .child(this.winButton(t, "maximize", w.maximized ? "win-restore" : "win-max", () => run("window.maximize")))
        .child(this.winButton(t, "close-window", "win-close", () => run("window.close"), n.red)));
  }

  // Vector window buttons (Herdr's own glyphs), drawn where the system draws none.
  winButton(t, id, icon, action, hot) {
    return div().id(id).w(34).h(28).flex_none().flex().items_center().justify_center().text_color(t.muted)
      .hover((s) => (hot ? s.bg(hot).text_color("#ffffff") : s.bg(t.hover).text_color(t.foreground)))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(action)
      .child(svg(ICON(icon)).size(16));
  }
}
