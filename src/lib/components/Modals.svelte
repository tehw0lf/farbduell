<script lang="ts">
  import { tick } from "svelte";
  import type { Card as CardT, Color, PlayerView } from "../engine/types.ts";
  import { COLORS, STACK_MODES } from "../engine/types.ts";
  import type { Settings } from "../settings.ts";
  import type { Lang } from "../i18n.ts";
  import { TRANSLATIONS } from "../i18n.ts";
  import Card from "./Card.svelte";

  interface Props {
    view: PlayerView | null;
    settings: Settings;
    colorPickCard: CardT | null;
    settingsOpen: boolean;
    oncolor: (color: Color) => void;
    oncolorcancel: () => void;
    onplaydrawn: () => void;
    onkeepdrawn: () => void;
    onnewround: () => void;
    onopensettings: () => void;
    onsettings: (patch: Partial<Settings>) => void;
    onclosesettings: () => void;
  }
  let {
    view, settings, colorPickCard, settingsOpen,
    oncolor, oncolorcancel, onplaydrawn, onkeepdrawn,
    onnewround, onopensettings, onsettings, onclosesettings,
  }: Props = $props();

  const t = $derived(TRANSLATIONS[settings.lang]);

  const TIMES = [0, 30, 60, 90] as const;
  const LANGS: { value: Lang; label: string }[] = [
    { value: "de", label: "Deutsch" },
    { value: "en", label: "English" },
  ];

  const drawnOpen = $derived(
    view?.phase === "drawnDecision" && view.drawnCard !== null && colorPickCard === null
  );
  const endOpen = $derived(view?.phase === "finished");
  const youWon = $derived(view?.winner === view?.you);

  // Focus the first focusable element when a modal opens
  let colorPanel = $state<HTMLElement | null>(null);
  let drawnPanel = $state<HTMLElement | null>(null);
  let endPanel = $state<HTMLElement | null>(null);
  let settingsPanel = $state<HTMLElement | null>(null);

  let shaking = $state<"color" | "drawn" | "end" | "settings" | null>(null);

  function shake(which: "color" | "drawn" | "end" | "settings") {
    shaking = which;
    setTimeout(() => (shaking = null), 400);
  }

  $effect(() => {
    if (colorPickCard !== null) focusPanel(colorPanel);
  });
  $effect(() => {
    if (drawnOpen) focusPanel(drawnPanel);
  });
  $effect(() => {
    // auch nach dem Schließen der Einstellungen, die darüber liegen
    if (endOpen && !settingsOpen) focusPanel(endPanel);
  });
  $effect(() => {
    if (settingsOpen) focusPanel(settingsPanel);
  });

  async function focusPanel(panel: HTMLElement | null) {
    if (!panel) return;
    await tick();
    const el = panel.querySelector<HTMLElement>("button, [href], input, [tabindex]");
    el?.focus();
  }

  function trapFocus(e: KeyboardEvent, panel: HTMLElement | null) {
    if (e.key !== "Tab" || !panel) return;
    const focusable = Array.from(
      panel.querySelectorAll<HTMLElement>("button, [href], input, [tabindex]")
    ).filter((el) => !el.hasAttribute("disabled"));
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first) { e.preventDefault(); last.focus(); }
    } else {
      if (document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }
</script>

<!-- Farbwahl -->
<div
  class="overlay"
  class:show={colorPickCard !== null}
  role="presentation"
  inert={colorPickCard === null || undefined}
  onkeydown={(e) => { if (e.key === "Escape") oncolorcancel(); trapFocus(e, colorPanel); }}
  onclick={(e) => { if (e.target === e.currentTarget) shake("color"); }}
>
  <div
    class="panel"
    class:shake={shaking === "color"}
    bind:this={colorPanel}
    role="dialog"
    aria-modal="true"
    aria-labelledby="color-title"
    tabindex="-1"
  >
    <h2 id="color-title">{t.chooseColor}</h2>
    <p>{t.chooseColorHint}</p>
    <div class="color-grid" role="group" aria-label={t.chooseColor}>
      {#each COLORS as c (c)}
        <button style="background:var(--{c})" onclick={() => oncolor(c)}>
          {t.colors[c]}
        </button>
      {/each}
    </div>
    <button class="btn spaced" onclick={oncolorcancel}>{t.cancel}</button>
  </div>
</div>

<!-- Gezogene Karte -->
<div
  class="overlay"
  class:show={drawnOpen}
  role="presentation"
  inert={!drawnOpen || undefined}
  onkeydown={(e) => trapFocus(e, drawnPanel)}
  onclick={(e) => { if (e.target === e.currentTarget) shake("drawn"); }}
>
  <div
    class="panel"
    class:shake={shaking === "drawn"}
    bind:this={drawnPanel}
    role="dialog"
    aria-modal="true"
    aria-labelledby="drawn-title"
    tabindex="-1"
  >
    <h2 id="drawn-title">{t.drawnFits}</h2>
    <p>{t.drawnFitsHint}</p>
    {#if view?.drawnCard}
      <div class="drawn-slot"><Card card={view.drawnCard} lang={settings.lang} /></div>
    {/if}
    <div class="btn-row">
      <button class="btn" onclick={onkeepdrawn}>{t.keep}</button>
      <button class="btn primary" onclick={onplaydrawn}>{t.play}</button>
    </div>
  </div>
</div>

<!-- Rundenende -->
<div
  class="overlay"
  class:show={endOpen}
  role="presentation"
  inert={!endOpen || settingsOpen || undefined}
  onkeydown={(e) => trapFocus(e, endPanel)}
  onclick={(e) => { if (e.target === e.currentTarget) shake("end"); }}
>
  <div
    class="panel"
    class:shake={shaking === "end"}
    bind:this={endPanel}
    role="dialog"
    aria-modal="true"
    aria-labelledby="end-title"
    tabindex="-1"
  >
    <h2 id="end-title">
      {youWon ? t.youWon : t.opponentWon(view?.players[view.winner ?? 0].name ?? "")}
    </h2>
    <p>{youWon ? t.youWonHint : t.opponentWonHint}</p>
    <div class="btn-row end-actions">
      <button class="btn primary" onclick={onnewround}>{t.newRound}</button>
      <button class="btn" onclick={onopensettings} aria-haspopup="dialog">{t.settings}</button>
    </div>
  </div>
</div>

<!-- Einstellungen -->
<div
  class="overlay"
  class:show={settingsOpen}
  role="presentation"
  inert={!settingsOpen || undefined}
  onkeydown={(e) => { if (e.key === "Escape") onclosesettings(); trapFocus(e, settingsPanel); }}
  onclick={(e) => { if (e.target === e.currentTarget) shake("settings"); }}
>
  <div
    class="panel settings-panel"
    class:shake={shaking === "settings"}
    bind:this={settingsPanel}
    role="dialog"
    aria-modal="true"
    aria-labelledby="settings-title"
    tabindex="-1"
  >
    <div class="panel-scroll">
    <h2 id="settings-title">{t.settingsTitle}</h2>
    <p>{t.settingsHint}</p>

    <div class="set-label" id="opponents-label">{t.opponents}</div>
    <div class="btn-row" role="group" aria-labelledby="opponents-label">
      {#each [1, 2, 3] as n (n)}
        <button
          class="btn"
          class:active={settings.botCount === n}
          aria-pressed={settings.botCount === n}
          onclick={() => onsettings({ botCount: n })}
        >
          {t.bot(n)}
        </button>
      {/each}
    </div>

    <div class="set-label">{t.houseRules}</div>

    <div class="set-sublabel" id="stackmode-label">{t.stackLabel}</div>
    <div class="btn-grid" role="group" aria-labelledby="stackmode-label">
      {#each STACK_MODES as mode (mode)}
        <button
          class="btn"
          class:active={settings.rules.stackMode === mode}
          aria-pressed={settings.rules.stackMode === mode}
          onclick={() => onsettings({ rules: { ...settings.rules, stackMode: mode } })}
        >
          {t.stackModeNames[mode]}
        </button>
      {/each}
    </div>
    <p class="rule-hint">{t.stackModeDescs[settings.rules.stackMode]}</p>

    <button
      class="rule"
      class:on={settings.rules.zeroChain}
      aria-pressed={settings.rules.zeroChain}
      onclick={() => onsettings({ rules: { ...settings.rules, zeroChain: !settings.rules.zeroChain } })}
    >
      <span class="rule-check" aria-hidden="true"></span>
      <span class="rule-text">
        <strong>{t.zeroChainLabel}</strong>
        {t.zeroChainDesc}
      </span>
    </button>
    <button
      class="rule"
      class:on={settings.rules.drawToMatch}
      aria-pressed={settings.rules.drawToMatch}
      onclick={() => onsettings({ rules: { ...settings.rules, drawToMatch: !settings.rules.drawToMatch } })}
    >
      <span class="rule-check" aria-hidden="true"></span>
      <span class="rule-text">
        <strong>{t.drawToMatchLabel}</strong>
        {t.drawToMatchDesc}
      </span>
    </button>

    <div class="set-label" id="timelimit-label">{t.timeLimitLabel}</div>
    <div class="btn-row" role="group" aria-labelledby="timelimit-label">
      {#each TIMES as time (time)}
        <button
          class="btn"
          class:active={settings.timeLimit === time}
          aria-pressed={settings.timeLimit === time}
          onclick={() => onsettings({ timeLimit: time })}
        >
          {time === 0 ? t.timeLimitOff : `${time} s`}
        </button>
      {/each}
    </div>
    <p class="hint">{t.timeLimitHint}</p>

    <div class="set-label" id="lang-label">{t.language}</div>
    <div class="btn-row" role="group" aria-labelledby="lang-label">
      {#each LANGS as l (l.value)}
        <button
          class="btn"
          class:active={settings.lang === l.value}
          aria-pressed={settings.lang === l.value}
          onclick={() => onsettings({ lang: l.value })}
        >
          {l.label}
        </button>
      {/each}
    </div>

    <div class="set-label" id="festive-label">{t.festive}</div>
    <div class="btn-row" role="group" aria-labelledby="festive-label">
      <button
        class="btn"
        class:active={settings.festive}
        aria-pressed={settings.festive}
        onclick={() => onsettings({ festive: true })}
      >{t.festiveAuto}</button>
      <button
        class="btn"
        class:active={!settings.festive}
        aria-pressed={!settings.festive}
        onclick={() => onsettings({ festive: false })}
      >{t.festiveOff}</button>
    </div>
    <p class="hint">{t.festiveHint}</p>

    <div class="set-label" id="sound-label">{t.sound}</div>
    <div class="btn-row" role="group" aria-labelledby="sound-label">
      <button
        class="btn"
        class:active={settings.sound}
        aria-pressed={settings.sound}
        onclick={() => onsettings({ sound: true })}
      >{t.soundOn}</button>
      <button
        class="btn"
        class:active={!settings.sound}
        aria-pressed={!settings.sound}
        onclick={() => onsettings({ sound: false })}
      >{t.soundOff}</button>
    </div>

    <div class="set-label">{t.showPlayableLabel}</div>
    <button
      class="rule"
      class:on={settings.showPlayable}
      aria-pressed={settings.showPlayable}
      onclick={() => onsettings({ showPlayable: !settings.showPlayable })}
    >
      <span class="rule-check" aria-hidden="true"></span>
      <span class="rule-text">
        <strong>{t.showPlayableLabel}</strong>
        {t.showPlayableDesc}
      </span>
    </button>

    </div>
    <div class="panel-footer">
      <button class="btn" onclick={onclosesettings}>{t.close}</button>
      <!-- Absichtlich in jeder Sprache deutsch -->
      <div class="legal">
        <a href="https://legal.tehwolf.de/impressum" target="_blank" rel="noopener noreferrer">Impressum</a>
        <a href="https://legal.tehwolf.de/datenschutz" target="_blank" rel="noopener noreferrer">Datenschutz</a>
      </div>
    </div>
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    background: var(--backdrop);
    display: grid;
    place-items: center;
    z-index: 20;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.25s;
  }
  .overlay.show {
    opacity: 1;
    pointer-events: auto;
  }
  .panel {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 18px;
    padding: 24px 22px;
    max-width: 340px;
    width: 88%;
    max-height: 86dvh;
    overflow-y: auto;
    text-align: center;
    box-shadow: 0 18px 50px rgba(0, 0, 0, 0.5);
  }
  .settings-panel {
    display: flex;
    flex-direction: column;
    overflow-y: hidden;
    padding: 0;
  }
  .panel-scroll {
    overflow-y: auto;
    padding: 24px 22px 8px;
    flex: 1 1 auto;
  }
  .panel-footer {
    flex: 0 0 auto;
    padding: 12px 22px 8px;
    border-top: 1px solid var(--line);
  }
  .panel-footer .btn { width: 100%; }
  .legal {
    display: flex;
    justify-content: center;
    gap: 16px;
    margin-top: 4px;
  }
  .legal a {
    display: inline-flex;
    align-items: center;
    min-height: 32px;
    padding: 0 8px;
    font-size: 0.72rem;
    color: var(--muted);
  }
  .legal a:hover { color: var(--text); }
  .legal a:focus-visible {
    outline: 2px solid var(--gold);
    outline-offset: -2px;
    border-radius: 8px;
  }
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    20%       { transform: translateX(-8px); }
    40%       { transform: translateX(8px); }
    60%       { transform: translateX(-5px); }
    80%       { transform: translateX(5px); }
  }
  .shake { animation: shake 0.4s ease; }
  .panel h2 { font-size: 1.2rem; margin-bottom: 6px; }
  .panel p { font-size: 0.85rem; color: var(--muted); margin-bottom: 16px; }
  .panel p.hint { font-size: 0.72rem; margin: 8px 0 0; }
  .color-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  .color-grid button {
    border-radius: 12px;
    padding: 16px 8px;
    font-weight: 800;
    color: #fff;
    font-size: 0.9rem;
    text-shadow: 0 1px 0 rgba(0, 0, 0, 0.3);
    transition: transform 0.15s;
  }
  .color-grid button:hover { transform: scale(1.04); }
  .btn-row { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
  /* Gleich breite Optionen statt ungleichmaessigem Flex-Umbruch (4 Modi = 2x2) */
  .btn-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }
  .btn-grid .btn { width: 100%; }
  /* nebeneinander auch auf schmalen Geräten, sonst volle Breite */
  .end-actions .btn { flex: 1; padding-inline: 8px; }
  .spaced { margin-top: 14px; }
  .drawn-slot { display: grid; place-items: center; margin-bottom: 16px; }
  .set-label {
    text-align: left;
    font-size: 0.7rem;
    font-weight: 800;
    color: var(--muted);
    text-transform: uppercase;
    letter-spacing: 0.08em;
    margin: 16px 0 8px;
  }
  .set-sublabel {
    text-align: left;
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--muted);
    margin: 10px 0 8px;
  }
  .rule-hint {
    text-align: left;
    font-size: 0.78rem;
    line-height: 1.4;
    color: var(--muted);
    margin: 8px 0 4px;
  }
  .rule {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    width: 100%;
    background: var(--surface-2);
    border: 1px solid var(--line);
    border-radius: 12px;
    padding: 10px 12px;
    margin-bottom: 8px;
    text-align: left;
    transition: background 0.15s;
  }
  .rule:hover { background: var(--surface-2-h); }
  .rule-check {
    flex: 0 0 auto;
    width: 20px;
    height: 20px;
    border-radius: 6px;
    margin-top: 1px;
    border: 2px solid var(--muted);
    display: grid;
    place-items: center;
    font-size: 0.75rem;
    font-weight: 900;
    color: var(--ink);
  }
  .rule.on .rule-check {
    background: var(--gold);
    border-color: var(--gold);
  }
  .rule.on .rule-check::after { content: "✓"; }
  .rule-text {
    font-size: 0.78rem;
    color: var(--muted);
    line-height: 1.35;
  }
  .rule-text strong {
    display: block;
    color: var(--text);
    font-size: 0.85rem;
    margin-bottom: 2px;
  }
</style>
