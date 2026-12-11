// Bot threads ("🛡️ Sir Triage-a-Lot") in a bot group draw as icon tiles, named by the rule of
// uwe-schwarz/soomfon's bots.py. The delivering build adds the icons as bots/<slug>.webp plus
// bots/index.json ({ version, slugs }); without that manifest every thread keeps its row.

import { useSyncExternalStore } from "react";

const BOT_GROUP_NAMES: ReadonlySet<string> = new Set(["paper"]);

const BOT_ICON_BASE = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/bots`;

export interface BotIcons {
  readonly version: string;
  readonly slugs: ReadonlySet<string>;
}

const NO_BOT_ICONS: BotIcons = { version: "", slugs: new Set() };

let botIcons = NO_BOT_ICONS;
let manifestRequested = false;
const listeners = new Set<() => void>();

function loadManifest() {
  if (manifestRequested) return;
  manifestRequested = true;
  void fetch(`${BOT_ICON_BASE}/index.json`, { cache: "no-cache" })
    .then((response) => (response.ok ? response.json() : null))
    .then((manifest: unknown) => {
      const { version, slugs } = (manifest ?? {}) as { version?: unknown; slugs?: unknown };
      if (!Array.isArray(slugs)) return;
      botIcons = {
        version: typeof version === "string" ? version : "",
        slugs: new Set(slugs.filter((slug): slug is string => typeof slug === "string")),
      };
      for (const listener of listeners) listener();
    })
    .catch(() => undefined);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  loadManifest();
  return () => listeners.delete(listener);
}

/** The delivered bot icons; empty until (or unless) the manifest loads. */
export function useBotIcons(): BotIcons {
  return useSyncExternalStore(
    subscribe,
    () => botIcons,
    () => NO_BOT_ICONS,
  );
}

export function isBotGridGroup(name: string): boolean {
  return BOT_GROUP_NAMES.has(name.trim().toLowerCase());
}

/** The title without its leading emoji token: "🛡️ Sir Triage-a-Lot" is "Sir Triage-a-Lot". */
function botName(title: string): string {
  const trimmed = title.trim();
  const space = trimmed.indexOf(" ");
  if (space > 0) {
    const head = trimmed.slice(0, space);
    const rest = trimmed.slice(space + 1).trim();
    if (rest !== "" && !/[\p{L}\p{N}]/u.test(head)) return rest;
  }
  return trimmed;
}

function botSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** The tile icon for a bot thread, or null when the thread has none and keeps its row. */
export function botIconUrl(title: string, icons: BotIcons): string | null {
  const slug = botSlug(botName(title));
  if (!icons.slugs.has(slug)) return null;
  const version = icons.version === "" ? "" : `?v=${encodeURIComponent(icons.version)}`;
  return `${BOT_ICON_BASE}/${slug}.webp${version}`;
}
