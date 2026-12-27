"use client";

import { Activity, useEffect, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { DeveloperTools } from "./developer-tools";
import { HuntProvider } from "./hunt-trace";
import { ScrollProgress } from "./scroll-progress";
import { SmoothScroll } from "./smooth-scroll";
import { SiteHeader } from "./site-header";
import { FocusMode } from "./focus-mode";
import { PokharaWeatherProvider } from "./ping-environment";
import "./focus-mode.css";

export function PortfolioViews({ initialFocusMode, children }: { initialFocusMode: boolean; children: ReactNode }) {
  const [focusMode, setFocusMode] = useState(initialFocusMode);
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    const restore = () => setFocusMode(new URL(location.href).searchParams.get("mode") === "focus");
    const beforePrint = () => flushSync(() => setPrinting(true));
    const afterPrint = () => setPrinting(false);
    window.addEventListener("popstate", restore);
    window.addEventListener("beforeprint", beforePrint);
    window.addEventListener("afterprint", afterPrint);
    return () => {
      window.removeEventListener("popstate", restore);
      window.removeEventListener("beforeprint", beforePrint);
      window.removeEventListener("afterprint", afterPrint);
    };
  }, []);

  function switchView(next: boolean) {
    if (focusMode === next) return;
    function update() {
      const url = new URL(location.href);
      url.hash = "";
      if (next) url.searchParams.set("mode", "focus");
      else url.searchParams.delete("mode");
      window.history.pushState(null, "", url);
      flushSync(() => setFocusMode(next));
      window.scrollTo({ top: 0, behavior: "instant" });
      // Activity restarts the hero's entrance animations when it becomes visible.
      // Capture the settled layout so the portrait only moves once.
      if (!next) {
        document.getElementById("home")?.getAnimations({ subtree: true }).forEach(animation => {
          if (animation instanceof CSSAnimation && animation.effect?.getTiming().iterations !== Infinity) {
            animation.finish();
          }
        });
      }
      document.getElementById("main")?.focus({ preventScroll: true });
    }
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      update();
      return;
    }
    const root = document.documentElement;
    const photo = document.querySelector(focusMode ? ".focus-photo" : ".hero-portrait img")?.getBoundingClientRect();
    const headerBottom = document.querySelector("[data-site-header]")?.getBoundingClientRect().bottom ?? 0;
    root.dataset.switchingView = next ? "focus" : "interactive";
    if (photo && photo.top >= headerBottom && photo.bottom <= window.innerHeight) {
      root.classList.add("share-portrait");
    }
    const transition = document.startViewTransition(update);
    transition.finished.finally(() => {
      delete root.dataset.switchingView;
      root.classList.remove("share-portrait");
    });
  }

  return (
    <PokharaWeatherProvider active={!focusMode}>
      {!focusMode && (
        <>
          <SmoothScroll />
          <ScrollProgress />
          <SiteHeader onFocusMode={() => switchView(true)} />
        </>
      )}
      <HuntProvider>
        <main id="main" tabIndex={-1} style={{ outline: "none" }}>
          {/* Keep form drafts and section state while pausing the interactive effects. */}
          <Activity mode={focusMode ? "hidden" : "visible"}>
            <div className="interactive-content">{children}</div>
          </Activity>
          {(focusMode || printing) && <FocusMode onExit={() => switchView(false)} />}
        </main>
        <DeveloperTools focusMode={focusMode} onModeChange={switchView} />
      </HuntProvider>
    </PokharaWeatherProvider>
  );
}
