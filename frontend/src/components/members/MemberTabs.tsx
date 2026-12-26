"use client";

import { useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import Icon, { type IconName } from "@/components/ui/icons";

interface Tab {
  id: string;
  label: string;
  icon: IconName;
  panel: ReactNode;
}

function onHash(notify: () => void) {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
}

/** One group of people at a time. /members#ddmm opens on that tab, and choosing a tab updates the address. */
export default function MemberTabs({ tabs }: { tabs: Tab[] }) {
  const hash = useSyncExternalStore(onHash, () => window.location.hash.slice(1), () => "");
  const [chosen, setChosen] = useState({ id: "", hash: "" });
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  // A press counts until the address changes, for example with the Back button.
  const wanted = chosen.id && chosen.hash === hash ? chosen.id : hash;
  const active = Math.max(0, tabs.findIndex((tab) => tab.id === wanted));

  function choose(index: number) {
    const { id } = tabs[index];
    window.history.replaceState(window.history.state, "", `#${id}`);
    setChosen({ id, hash: id });
  }

  function key(event: KeyboardEvent) {
    const next = { ArrowRight: active + 1, ArrowLeft: active - 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const index = (next + tabs.length) % tabs.length;
    choose(index);
    buttons.current[index]?.focus();
  }

  return (
    <>
      {/* Without scripts the tabs can't switch, so every group is shown. The first layer wins over the shared rule for hidden parts. */}
      <noscript><style>{"@layer theme{.tab-panel[hidden]{display:block!important}.tab-list{display:none!important}}"}</style></noscript>
      <div role="tablist" aria-label="Groups of members" onKeyDown={key} className="tab-list mt-10 flex flex-wrap justify-center gap-2 sm:mt-12">
        {tabs.map((tab, i) => (
          <button
            key={tab.id}
            ref={(element) => { buttons.current[i] = element; }}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-controls={`panel-${tab.id}`}
            aria-selected={i === active}
            tabIndex={i === active ? 0 : -1}
            onClick={() => choose(i)}
            className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold transition sm:min-h-12 sm:px-5 sm:text-base ${
              i === active ? "border-pink/70 bg-raised text-paper shadow-[0_0_1.2rem_rgb(178_58_135/0.4)]" : "border-transparent text-haze hover:bg-raised/70 hover:text-paper"
            }`}
          >
            <Icon name={tab.icon} className={i === active ? "size-4 text-orange" : "size-4"} />
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab, i) => (
        <section key={tab.id} role="tabpanel" id={`panel-${tab.id}`} aria-labelledby={`tab-${tab.id}`} hidden={i !== active} className="tab-panel mt-10 sm:mt-12">
          <h2 className="sr-only">{tab.label}</h2>
          {tab.panel}
        </section>
      ))}
    </>
  );
}
