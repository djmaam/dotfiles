// Adapted from Herdr's shipped `agents` mod (Apache-2.0); modified: restyled
// (status bars and chips, glitch chip, HUD header), pin migration removed.
// The agents list, HUD style. Same behaviour as the shipped `agents` mod
// (priority or grouped, sub-agent trees, pins, folding, the rail, agent
// navigation order); each row carries a 2 px status bar on its left edge and a
// status chip: RUN (cyan, spinning), NEEDS YOU / !! (glitching), DONE (yellow), IDLE.

import { div, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { agents, terminals, panes, focused, spaces, run, shared, setShared, setAgentOrder, openOverlay, closeOverlay, props, window, layout } from "herdr";
import { ICON, find, narrow, neon, alpha, programIcon, glitchChip, tag, spinner } from "./kit.js";

function toggleSidebar() {
  const width = find(layout(), "sidebar")?.size?.px;
  if (!narrow()) setShared("sidebar.width", width);
  setShared("sidebar.collapsed", !narrow());
  run("layout.resize", { id: "sidebar", px: narrow() ? (shared("sidebar.width") ?? 272) : window()?.platform === "macos" ? 76 : 44 });
}

// Drops a status glyph or spinner an agent puts before its title (as the shipped list does).
const clean = (s) => (s ?? "").replace(/^(?:\[ [!.] \] |[✋⏳]️?(?=\s)|(?!(?:\p{Emoji}️|[#*]⃣))[^\p{L}\p{N}\p{Ps}\p{Pi}\p{Emoji_Presentation}])+/u, "").trim();

function leadPanes(all) {
  const leads = new Map();
  for (const p of all) {
    if (!p.terminal) continue;
    const current = leads.get(p.tab);
    if (!current || (!current.program?.agent && (p.program?.agent || (!current.focused && p.focused)))) leads.set(p.tab, p);
  }
  return leads;
}

function title(tab, l) {
  const prog = l?.program?.name;
  const live = clean(l?.title);
  const path = /^[~/]|^[A-Za-z]:\\/.test((l?.title ?? "").replace(/^[^\p{L}\p{N}~/]+/u, ""));
  const telling = live && live !== (l?.terminal ?? l?.address) && live !== prog && !path && !live.includes("@") && live.toLowerCase() !== l?.program?.key;
  return (tab.name === prog || !tab.named) && telling ? live : tab.name;
}

const RANK = { blocked: 4, done: 3, working: 2, idle: 1 };
const kidStatus = (k, listed) => {
  if (listed.has(k.address)) return listed.get(k.address);
  const s = k.status;
  return s === "error" ? "blocked" : s === "done" ? "idle" : s;
};
const SORTS = [
  { id: "priority", label: "Priority", icon: "clock" },
  { id: "grouped", label: "Grouped by space", icon: "layers" },
];
const sortOf = () => SORTS.find((s) => s.id === shared("agents.sort")) ?? SORTS[0];
const SECTION = { 4: "NEEDS YOU", 3: "DONE", 2: "WORKING", 1: "IDLE" };
const SECTION_STATUS = { 4: "blocked", 3: "done", 2: "working", 1: "idle" };

function duration(ms) {
  const m = Math.floor(ms / 60000);
  if (m < 1) return "<1m";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`;
}

export default class AgentsRole {
  init(_props, cx) {
    if (props()?.sortMenu) return;
    this.folded = new Set();
    try { this.changed = JSON.parse(localStorage.getItem("changed") ?? "{}"); } catch { this.changed = {}; }
    if (!this.changed || typeof this.changed !== "object" || Array.isArray(this.changed)) this.changed = {};
    cx.timer.every(30000, (cx) => cx.notify());
  }

  track(list, now) {
    let dirty = false;
    for (const a of list) {
      const s = a.status === "done" ? "idle" : a.status;
      if (this.changed[a.address]?.s === s) continue;
      this.changed[a.address] = { s, at: now };
      dirty = true;
    }
    if (!dirty) return;
    const listed = new Set(list.map((a) => a.address));
    for (const [k, c] of Object.entries(this.changed)) if (!listed.has(k) && now - c.at > 30 * 86400000) delete this.changed[k];
    localStorage.setItem("changed", JSON.stringify(this.changed));
  }

  since(a) { return this.changed[a.address]?.at ?? 0; }
  rank(a) { return RANK[a.status] ?? 0; }

  sortMenu(n) {
    const t = n.t;
    const on = sortOf().id;
    return v_flex().w_full().p(5).bg(t.popover).text_size(12.5)
      .child(div().px(8).pt(4).pb(6).text_size(10.5).font_semibold().text_color(t.dim).child("// SORT AGENTS"))
      .children(SORTS.map((s) => h_flex().id(`sort-${s.id}`).h(31).px(8).gap(9).items_center()
        .text_color(t.foreground)
        .when(s.id === on, (el) => el.border_l(2).border_color(n.cyan))
        .hover((el) => el.bg(t.hover))
        .on_click(() => { setShared("agents.sort", s.id); closeOverlay(props().overlay); })
        .child(svg(ICON(s.icon)).size(14).flex_none().text_color(t.muted))
        .child(div().flex_1().child(s.label))
        .when(s.id === on, (el) => el.child(svg(ICON("check")).size(14).flex_none().text_color(n.cyan)))));
  }

  // Live sub-agents of `addr`, depth first, each with the tree lines in front of it.
  tree(all, addr, lead = []) {
    const kids = all.filter((k) => k.parent === addr && k.state === "live");
    return kids.flatMap((k, i) => {
      const last = i === kids.length - 1;
      return [{ t: k, lines: [...lead, last ? "└" : "├"] }, ...this.tree(all, k.address, [...lead, last ? "" : "│"])];
    });
  }

  // compact: a short chip where a section header already names the state.
  status(n, a, compact = false, id = "") {
    const t = n.t;
    if (a.status === "working") return spinner(n.cyan, 12);
    if (a.status === "blocked") return glitchChip(`blk-${id}`, compact ? "!!" : "NEEDS YOU", n);
    if (a.status === "done") return tag(compact ? "■" : "DONE", n.yellow, true);
    if (a.status === "idle") return compact ? div().size(7).mx(3).flex_none().border_1().border_color(t.dim) : tag("IDLE", t.dim);
    return div().size(7).mx(3).flex_none();
  }

  subRow(n, s, shown, compact) {
    const t = n.t;
    const k = s.t;
    const st = kidStatus(k, this.listed);
    const on = k.address === shown;
    return h_flex().id(`sub-${k.address}`).pl(39).pr(8).h(26).flex_none().gap(0).items_center().text_size(12)
      .when(on, (el) => el.bg(t.selected))
      .hover((s) => s.bg(t.hover))
      .on_click(() => (this.listed.has(k.address) ? run("pane.focus", { terminal: k.address }) : run("terminal.peek", { terminal: k.address })))
      .children(s.lines.map((l) => div().self_start().mt(-4).w(9).h(17).mr(4).flex_none()
        .when(Boolean(l), (el) => el.border_l(1.5).border_color(t.input))
        .when(l === "└" || l === "├", (el) => el.border_b(1.5))))
      .child(programIcon(k.program, 13, t.muted) ? div().mr(7).child(programIcon(k.program, 13, t.muted)) : div())
      .child(div().flex_1().truncate().text_color(on ? t.foreground : t.muted).child(k.name || k.template || k.program?.name || k.address))
      .child(this.status(n, { status: st }, true, `sub-${k.address}`));
  }

  render(_cx) {
    const n = neon(), t = n.t;
    if (props()?.sortMenu) return this.sortMenu(n);
    const collapsed = narrow();
    const sort = sortOf();
    let list = agents();
    this.listed = new Map(list.map((a) => [a.address, a.status]));
    const all = terminals();
    const shown = focused()?.agent;
    const now = Date.now();
    this.track(list, now);
    const nested = new Set(collapsed ? [] : list.flatMap((a) => this.tree(all, a.address).map((s) => s.t.address)));
    list = list.filter((a) => a.pinned || !nested.has(a.address));
    const tabCounts = new Map();
    for (const a of list) tabCounts.set(a.tab, (tabCounts.get(a.tab) ?? 0) + 1);
    const byPriority = sort.id === "priority";
    const kidRank = (k) => { const s = kidStatus(k, this.listed); return RANK[s === "done" ? "idle" : s] ?? 0; };
    const urgency = new Map(list.map((a) => [a.address, Math.max(this.rank(a), ...this.tree(all, a.address).map((s) => kidRank(s.t)))]));
    const rankOf = (a) => urgency.get(a.address);
    if (byPriority) list = [...list].sort((x, y) => rankOf(y) - rankOf(x) || this.since(y) - this.since(x) || y.seq - x.seq);
    const pinned = list.filter((a) => a.pinned);
    const rest = list.filter((a) => !a.pinned);
    list = [...pinned, ...rest];
    setAgentOrder(list.map((a) => a.address));

    const counts = { blocked: 0, working: 0, done: 0 };
    for (const a of agents()) if (a.status in counts) counts[a.status]++;

    const withKids = (a, i) => {
      const subs = collapsed ? [] : this.tree(all, a.address);
      const r = row(a, i, subs);
      if (this.folded.has(a.address)) return [r];
      return [r, ...subs.map((s) => this.subRow(n, s, shown, byPriority))];
    };

    const fold = (a, subs) => {
      const sts = subs.map((s) => kidStatus(s.t, this.listed));
      const top = sts.reduce((m, s) => ((RANK[s] ?? 0) > (RANK[m] ?? 0) ? s : m), null);
      const open = !this.folded.has(a.address);
      return div().id(`fold-${a.address}`).h(18).px(3).gap(3).flex().items_center().text_size(11)
        .text_color(open ? t.dim : (t[top] ?? t.dim)).cursor_pointer()
        .hover((s) => s.bg(t.hover).text_color(t.foreground))
        .on_click((_e, cx) => { cx.stop_propagation(); open ? this.folded.add(a.address) : this.folded.delete(a.address); cx.notify(); })
        .child(svg(ICON(`chevron-${open ? "down" : "right"}`)).size(11).flex_none())
        .when(!open, (el) => el.child(String(subs.length)));
    };

    const leads = leadPanes(panes());
    const tabs = new Map(spaces().flatMap((s) => s.tabs).map((tab) => [tab.id, tab]));
    const labels = new Map(list.map((a) => {
      const tab = tabs.get(a.tab);
      const many = tabCounts.get(a.tab) > 1;
      return [a.address, tab ? title(many ? { ...tab, named: false } : tab, many ? a : leads.get(a.tab)) : (a.title || a.program?.name || "")];
    }));
    const label = (a) => labels.get(a.address);
    const detail = new Map(list.map((a) => [a.address, /^\d+$/.test(label(a)) ? null : label(a)]));
    const seen = {};
    for (const a of list) { const k = `${a.space_name}\u0000${detail.get(a.address) ?? ""}`; seen[k] = (seen[k] ?? 0) + 1; }
    for (const a of list) if (detail.get(a.address) == null && seen[`${a.space_name}\u0000`] > 1) detail.set(a.address, label(a));

    const bar = (s) => (s === "blocked" ? n.red : s === "working" ? n.status("working") : s === "done" ? n.yellow : "#00000000");

    const row = (a, i, subs = []) => {
      const more = detail.get(a.address);
      const machine = a.address.includes("/") ? a.address.split("/")[0] : null;
      if (collapsed) {
        return h_flex().id(`ag-${a.address}`).h(26).mx(4).pr(2).flex_none().items_center().gap(4)
          .border_l(2).border_color(bar(a.status))
          .when(a.focused, (el) => el.bg(t.selected))
          .hover((s) => s.bg(t.hover))
          .on_click(() => run("pane.focus", { pane: a.pane }))
          .child(div().flex_1().min_w(0).whitespace_nowrap().text_right().text_size(11).text_color(a.focused ? t.foreground : t.muted).child(String(i + 1).padStart(2, "0")))
          .child(h_flex().w(16).flex_none().items_center().justify_center().child(a.status === "blocked" ? div().text_size(11).font_bold().text_color(n.red).child("!") : this.status(n, a, true, `r-${a.address}`)));
      }
      const when = this.since(a);
      const idle = a.status === "idle" && !a.focused;
      const isPinned = a.pinned;
      const pin = div().id(`pin-${a.address}`).flex_none().p(2).text_color(t.dim).cursor_pointer()
        .hover((s) => s.bg(t.hover).text_color(t.foreground))
        .tooltip(isPinned ? "Unpin" : "Pin to the top")
        .on_click((_e, cx) => { cx.stop_propagation(); run("terminal.pin", { terminal: a.address, pinned: !isPinned }); this.hovered = null; cx.notify(); })
        .child(svg(ICON(isPinned ? "pin-off" : "pin")).size(13));
      const full = byPriority || isPinned;
      const name = full ? a.space_name || label(a) : more ?? (/^\d+$/.test(label(a)) ? a.program?.name || label(a) : label(a));
      const pic = programIcon(a.program, 15, idle ? t.muted : t.foreground);
      return h_flex().id(`ag-${a.address}`).pl(8).pr(8).h(30).flex_none().items_center().gap(9)
        .border_l(2).border_color(bar(a.status))
        .when(a.status === "blocked", (el) => el.bg(alpha(n.red, "10")))
        .when(a.focused, (el) => el.bg(t.selected))
        .cursor_pointer()
        .hover((s) => s.bg(t.hover))
        .on_hover((on, cx) => { if (on) this.hovered = a.address; else if (this.hovered === a.address) this.hovered = null; cx.notify(); })
        .on_click(() => run("pane.focus", { pane: a.pane }))
        .when(Boolean(pic), (el) => el.child(div().id(`agent-fold-${a.address}`)
          .when(subs.length > 0, (el) => el.on_click((_e, cx) => {
            cx.stop_propagation();
            this.folded.has(a.address) ? this.folded.delete(a.address) : this.folded.add(a.address);
            cx.notify();
          })).child(pic)))
        .child(h_flex().flex_1().min_w(0).gap(5).items_center()
          .child(div().min_w(0).max_w(full && more ? 120 : 200).truncate().text_color(idle ? t.muted : t.foreground).child(name))
          .when(full && Boolean(more), (el) => el.child(div().flex_1().min_w(0).truncate().text_color(t.dim).child(`· ${more}`))))
        .when(Boolean(machine), (el) => el.child(div().text_size(10).text_color(n.pink).child(machine)))
        .when(subs.length > 0, (el) => el.child(fold(a, subs)))
        .when(this.hovered === a.address, (el) => el.child(pin))
        .when(this.hovered !== a.address && Boolean(when), (el) => el.child(div().flex_none().text_size(10.5).text_color(t.dim).child(duration(now - when))))
        .child(this.status(n, a, byPriority && !isPinned, a.address));
    };

    const groups = pinned.length ? [{ id: "pinned", label: "PINNED", status: null, members: pinned }] : [];
    for (const a of rest) {
      const r = rankOf(a) || RANK.idle;
      const id = byPriority ? `sec-${r}` : `sp-${a.space}`;
      if (groups.at(-1)?.id === id) groups.at(-1).members.push(a);
      else groups.push({ id, label: byPriority ? SECTION[r] : (a.space_name || "").toUpperCase(), status: byPriority ? SECTION_STATUS[r] : null, members: [a] });
    }

    const header = (g) => {
      const open = !this.folded.has(g.id);
      const top = g.members.reduce((m, a) => ((RANK[a.status] ?? 0) > (RANK[m] ?? 0) ? a.status : m), null);
      return h_flex().id(g.id).px(8).pt(8).h(28).flex_none().gap(6).items_center().text_size(10.5).font_semibold()
        .cursor_pointer()
        .hover((s) => s.text_color(t.foreground))
        .on_click((_e, cx) => { open ? this.folded.add(g.id) : this.folded.delete(g.id); cx.notify(); })
        .child(div().truncate().text_color(g.status ? n.status(g.status) : t.dim).child(g.label))
        .when(byPriority || !open, (el) => el.child(div().text_color(t.dim).child(String(g.members.length))))
        .child(div().flex_1())
        .when(!open, (el) => el
          .when(!byPriority && top && top !== "idle", (el) => el.child(this.status(n, { status: top }, true, `g-${g.id}`)))
          .child(svg(ICON("chevron-right")).size(11).flex_none().text_color(t.dim)));
    };
    const rows = collapsed
      ? list.flatMap(withKids)
      : groups.flatMap((g) => [header(g), ...(this.folded.has(g.id) ? [] : g.members.flatMap(withKids))]);

    const counters = h_flex().gap(6).items_center().text_size(10).font_bold()
      .when(counts.blocked > 0, (el) => el.child(div().text_color(n.red).child(`${counts.blocked}!!`)))
      .when(counts.working > 0, (el) => el.child(div().text_color(n.cyan).child(`${counts.working}RUN`)))
      .when(counts.done > 0, (el) => el.child(div().text_color(n.yellow).child(`${counts.done}DONE`)));

    return v_flex().size_full().min_h(0).bg(t.chrome).border_t(1).border_color(t.border).text_size(12.5)
      .when(!collapsed, (el) => el.child(
        h_flex().px(16).h(40).pt(12).pb(4).flex_none().items_center().gap(8)
          .child(div().flex_none().text_size(10.5).font_semibold().text_color(t.dim).child("// AGENTS"))
          .child(div().flex_1().h(1).bg(t.input))
          .child(counters)
          .child(div().id("ag-sort").text_color(t.dim).hover((s) => s.text_color(t.foreground))
            .on_click(() => openOverlay({ mod: "cyberpunk", kind: "popup", width: 210, height: 140, props: { role: "agents", sortMenu: true } }))
            .tooltip(`Sort agents: ${sort.label}`)
            .child(svg(ICON(sort.icon)).size(13)))))
      .when(list.length === 0 && !collapsed, (el) => el.child(div().px(16).pt(4).text_size(11.5).text_color(t.dim)
        .child("NO SIGNAL. Agents show up here when they report their status.")))
      .child(v_flex().id("ag-list").flex_1().min_h(0).px(collapsed ? 0 : 8).overflow_y_scrollbar().children(rows))
      .when(collapsed, (el) => el.child(h_flex().h(28).items_center().justify_center()
        .child(div().id("collapse").text_size(13).text_color(t.dim).hover((s) => s.text_color(n.cyan)).on_click(toggleSidebar).child("»"))));
  }
}
