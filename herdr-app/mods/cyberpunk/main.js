// Cyberpunk: a neon HUD layout for Herdr (layouts/cyberpunk.json +
// themes/cyberpunk.json + this mod). One mod, many roles; the layout gives
// each copy props { role }:
//   brand   the sidebar's top: logotype, search, fold
//   agents  the agents list (also its sort popup: { sortMenu: true })
//   footer  the sidebar's foot: settings, add machine
//   tabs    the tab bar: numbered tabs, +, FILES / CHANGES
//   pane    a pane's header (the layout's pane frame header)
//   status  the bottom strip: machine, branch, agent counts, clock
//   toast   notifications (the layout root's "toast"; Herdr gives no role,
//           so a copy with a notification's props and no role is a toast)
// The shipped spaces, new-menu, menu, files, changes and dialogs are
// used as they are and follow the theme.

import { View, div } from "gpui-kit";
import { props } from "herdr";
import Brand from "./brand.js";
import Agents from "./agents.js";
import Footer from "./footer.js";
import Tabs from "./tabs.js";
import PaneHeader from "./pane.js";
import Status from "./status.js";
import Toast from "./toast.js";

const ROLES = { brand: Brand, agents: Agents, footer: Footer, tabs: Tabs, pane: PaneHeader, status: Status, toast: Toast };

// Herdr opens the layout's toast mod with the notification as props and no role.
const roleOf = (pr) => pr.role ?? (("title" in pr || "level" in pr) && pr.overlay ? "toast" : undefined);

export default class Cyberpunk extends View {
  init(p, cx) {
    const pr = props() ?? p ?? {};
    const R = ROLES[roleOf(pr)];
    this.role = R ? new R() : null;
    this.role?.init?.(pr, cx);
  }

  render(cx) {
    if (!this.role) return div().child(`cyberpunk: no role "${props()?.role}"`);
    return this.role.render(cx);
  }
}
