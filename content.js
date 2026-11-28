(() => {
  "use strict";

  const ROOT_ID = "valor-idle-chest-opener";
  const DEFAULT_DELAY_MS = 500;
  const POLL_INTERVAL_MS = 200;
  const BUTTON_TIMEOUT_MS = 15000;
  const ANIMATION_SKIP_TIMEOUT_MS = 2000;
  const SKIP_POLL_INTERVAL_MS = 20;
  const SAME_BUTTON_READY_MS = 2000;
  const MAX_CLICKS_PER_RUN = 2000;

  if (window.top !== window || document.getElementById(ROOT_ID)) {
    return;
  }

  const state = {
    delayMs: DEFAULT_DELAY_MS,
    remaining: null,
    status: "Parado"
  };

  let activeRun = null;
  let drag = null;
  let refreshScheduled = false;

  const host = document.createElement("div");
  host.id = ROOT_ID;
  const shadow = host.attachShadow({ mode: "open" });

  shadow.innerHTML = `
    <style>
      :host {
        all: initial;
        position: fixed;
        top: 50%;
        right: 10px;
        z-index: 2147483647;
        width: 204px;
        transform: translateY(-50%);
        font-family: Barlow, system-ui, sans-serif;
        color: #ece8e1;
      }

      * {
        box-sizing: border-box;
      }

      .panel {
        overflow: hidden;
        border: 2px solid #a8752a;
        border-radius: 2px;
        background: linear-gradient(#171a28, #0b0c14);
        box-shadow:
          0 0 0 2px #05060b,
          inset 0 0 0 1px #d0a04a,
          0 8px 20px rgba(0, 0, 0, 0.5);
      }

      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        min-height: 34px;
        padding: 5px 7px 4px 9px;
        border-bottom: 1px solid #6f5227;
        background: rgba(0, 0, 0, 0.22);
        cursor: grab;
        touch-action: none;
        user-select: none;
      }

      :host(.dragging) .header {
        cursor: grabbing;
      }

      .title {
        color: #f5d176;
        font-family: "Jersey 10", "Barlow Condensed", sans-serif;
        font-size: 20px;
        font-weight: 400;
        letter-spacing: 0.7px;
        line-height: 1;
        text-shadow: 0 2px #000000;
      }

      .toggle {
        width: 22px;
        height: 21px;
        padding: 0;
        border: 1px solid #70572c;
        border-radius: 1px;
        background: #10131e;
        color: #d8b45d;
        font: 16px/16px Barlow, sans-serif;
        cursor: pointer;
      }

      .toggle:hover {
        background: #232739;
        border-color: #c3923e;
      }

      .content {
        display: grid;
        gap: 8px;
        padding: 9px 8px 8px;
      }

      :host(.collapsed) {
        width: 142px;
      }

      :host(.collapsed) .header {
        border-bottom: 0;
      }

      :host(.collapsed) .content {
        display: none;
      }

      .metric {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        color: #b9b7b1;
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.4px;
        text-transform: uppercase;
      }

      .remaining {
        color: #f5d176;
        font-family: "Jersey 10", "Barlow Condensed", sans-serif;
        font-size: 25px;
        font-weight: 400;
        font-variant-numeric: tabular-nums;
        line-height: 1;
        text-shadow: 0 2px #000000;
      }

      .label {
        display: grid;
        gap: 3px;
        color: #b9b7b1;
        font-size: 10px;
        font-weight: 600;
        letter-spacing: 0.4px;
        text-transform: uppercase;
      }

      .delay {
        width: 100%;
        height: 28px;
        padding: 3px 6px;
        border: 1px solid #62502e;
        border-radius: 1px;
        background: #090b12;
        color: #ece8e1;
        font: 12px Barlow, system-ui, sans-serif;
      }

      .delay:focus {
        border-color: #d0a04a;
        outline: 1px solid #d0a04a;
        outline-offset: 1px;
      }

      .actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
      }

      .action {
        min-height: 29px;
        padding: 4px 6px 3px;
        border-radius: 2px;
        font-family: "Jersey 10", "Barlow Condensed", sans-serif;
        font-size: 17px;
        font-weight: 400;
        letter-spacing: 0.4px;
        line-height: 1;
        text-shadow: 0 2px #000000;
        text-transform: uppercase;
        cursor: pointer;
      }

      .start {
        border: 1px solid #dc5b56;
        background: linear-gradient(#c43342, #8e192a);
        box-shadow: inset 0 0 0 1px #641522, 0 2px #04050a;
        color: #ffffff;
      }

      .start:hover:not(:disabled) {
        background: linear-gradient(#d6414d, #a51e31);
      }

      .stop {
        border: 1px solid #6d5a34;
        background: #171a28;
        box-shadow: inset 0 0 0 1px #090b12, 0 2px #04050a;
        color: #e5d7b4;
      }

      .stop:hover:not(:disabled) {
        background: #252a3d;
        border-color: #b78a3d;
      }

      .open-all {
        grid-column: 1 / -1;
        border: 1px solid #a8752a;
        background: linear-gradient(#4a3516, #261b0d);
        box-shadow: inset 0 0 0 1px #171008, 0 2px #04050a;
        color: #f5d176;
      }

      .open-all:hover:not(:disabled) {
        background: linear-gradient(#62461d, #342410);
        border-color: #d0a04a;
      }

      .action:disabled {
        opacity: 0.42;
        cursor: not-allowed;
      }

      .status {
        min-height: 14px;
        margin: 0;
        color: #b9b7b1;
        font-size: 10.5px;
        line-height: 1.3;
        overflow-wrap: anywhere;
      }

      @media (max-width: 600px) {
        :host {
          right: 7px;
          width: 194px;
        }
      }
    </style>

    <section class="panel" aria-label="Automação de abertura de baús">
      <header class="header">
        <strong class="title">ABRIR BAÚS</strong>
        <button class="toggle" id="toggle" type="button" aria-label="Recolher painel" title="Recolher painel">−</button>
      </header>
      <div class="content">
        <div class="metric">
          <span>Restantes</span>
          <strong class="remaining" id="remaining">—</strong>
        </div>

        <label class="label" for="delay" title="A animação do jogo pode aumentar o intervalo real">
          Intervalo mínimo (ms)
          <input class="delay" id="delay" type="number" min="0" max="10000" step="100" value="500" inputmode="numeric">
        </label>

        <div class="actions">
          <button class="action start" id="start" type="button" title="Abre todos os baús do tipo atual">Iniciar</button>
          <button class="action stop" id="stop" type="button" title="Interrompe a automação" disabled>Parar</button>
          <button class="action open-all" id="start-all" type="button" title="Abre todos os tipos de baús disponíveis, um por vez">Abrir todos</button>
        </div>

        <p class="status" id="status" role="status" aria-live="polite">Parado</p>
      </div>
    </section>
  `;

  document.body.appendChild(host);

  const elements = {
    header: shadow.querySelector(".header"),
    toggle: shadow.getElementById("toggle"),
    remaining: shadow.getElementById("remaining"),
    delay: shadow.getElementById("delay"),
    start: shadow.getElementById("start"),
    startAll: shadow.getElementById("start-all"),
    stop: shadow.getElementById("stop"),
    status: shadow.getElementById("status")
  };

  function normalizeText(element) {
    return (element?.innerText || element?.textContent || "").replace(/\s+/g, " ").trim();
  }

  function findOpenButton() {
    const container = document.getElementById("cxgBtns");
    if (!container) {
      return undefined;
    }

    return [...container.querySelectorAll("button")].find((button) => {
      if (!/^Abrir outro(?:\s*\(\d[\d.,]*\))?$/i.test(normalizeText(button))) {
        return false;
      }

      const style = getComputedStyle(button);
      return button.getClientRects().length > 0 &&
        style.visibility !== "hidden" &&
        style.display !== "none" &&
        !button.disabled &&
        button.getAttribute("aria-disabled") !== "true";
    });
  }

  function findChestPageButton(key) {
    return [...document.querySelectorAll('.chest-card button[data-act="openChest"][data-k]')].find((button) => {
      if (button.dataset.k !== key) {
        return false;
      }

      const style = getComputedStyle(button);
      return button.getClientRects().length > 0 &&
        style.visibility !== "hidden" &&
        style.display !== "none" &&
        !button.disabled &&
        button.getAttribute("aria-disabled") !== "true";
    });
  }

  function getAvailableChestKeys() {
    const keys = [...document.querySelectorAll('.chest-card button[data-act="openChest"][data-k]')]
      .filter((button) => !button.disabled && button.getClientRects().length > 0)
      .map((button) => button.dataset.k);
    return [...new Set(keys)];
  }

  function isChestPage() {
    return document.querySelector(".chest-card") !== null;
  }

  function findChestsTabButton() {
    const candidates = [...document.querySelectorAll('button[data-act="tab"][data-tab="baus"], nav button, .bottomnav button')];
    return candidates.find((button) => {
      const matchesTab = (button.dataset.act === "tab" && button.dataset.tab === "baus") ||
        /^Baús(?:\s*\d+)?$/i.test(normalizeText(button));
      if (!matchesTab) {
        return false;
      }

      const style = getComputedStyle(button);
      return button.getClientRects().length > 0 &&
        style.visibility !== "hidden" &&
        style.display !== "none" &&
        !button.disabled;
    });
  }

  async function waitForChestPage(run) {
    const deadline = Date.now() + BUTTON_TIMEOUT_MS;

    while (isActive(run) && Date.now() < deadline) {
      if (isChestPage()) {
        return true;
      }
      await sleep(POLL_INTERVAL_MS);
    }

    return false;
  }

  function getChestLabel(key) {
    const names = {
      branco: "Baú Branco",
      azul: "Baú Azul",
      dourado: "Baú Dourado",
      vermelho: "Baú Vermelho"
    };
    return names[key] || "baú";
  }

  function getChest() {
    return document.querySelector("#cxgGrid .cxc-ch");
  }

  function findCloseButton() {
    return [...document.querySelectorAll("#cxgBtns button")].find((button) => {
      const isCloseButton = button.dataset.act === "closeModal" || /^Fechar$/i.test(normalizeText(button));
      const style = getComputedStyle(button);
      return isCloseButton &&
        button.getClientRects().length > 0 &&
        style.visibility !== "hidden" &&
        style.display !== "none" &&
        !button.disabled;
    });
  }

  function isChestRunComplete() {
    return document.querySelector("#cxg.done") !== null &&
      !findOpenButton() &&
      Boolean(findCloseButton());
  }

  function closeChestModal() {
    const closeButton = findCloseButton();
    if (!closeButton) {
      return false;
    }

    closeButton.click();
    return true;
  }

  async function skipOpeningAnimation(run, previousChest) {
    const deadline = Date.now() + ANIMATION_SKIP_TIMEOUT_MS;

    while (isActive(run) && Date.now() < deadline) {
      const chest = getChest();

      // A grade é substituída quando o servidor envia a nova recompensa.
      // Clicar no baú antigo apenas pularia a animação anterior.
      if (chest && chest !== previousChest) {
        const opening = document.querySelector("#cxg.go:not(.done)");
        if (opening?.contains(chest)) {
          chest.click();
          return true;
        }

        if (document.querySelector("#cxg.done")) {
          return false;
        }
      }

      await sleep(SKIP_POLL_INTERVAL_MS);
    }

    return false;
  }

  async function waitForChestModalClosed(run) {
    const deadline = Date.now() + BUTTON_TIMEOUT_MS;

    while (isActive(run) && Date.now() < deadline) {
      const modal = document.getElementById("cxg");
      if (!modal || modal.getClientRects().length === 0) {
        return true;
      }
      await sleep(POLL_INTERVAL_MS);
    }

    return false;
  }

  async function waitForModalOpenButton(run, expectedKey) {
    const deadline = Date.now() + BUTTON_TIMEOUT_MS;

    while (isActive(run) && Date.now() < deadline) {
      if (isChestRunComplete()) {
        return { status: "complete" };
      }

      const button = findOpenButton();
      if (button && (!expectedKey || button.dataset.k === expectedKey)) {
        return { status: "ready", button };
      }
      await sleep(SKIP_POLL_INTERVAL_MS);
    }

    return { status: "timeout" };
  }

  function updateRunStatus(run) {
    const clicks = `${run.clicks} ${run.clicks === 1 ? "clique" : "cliques"}`;
    state.status = run.mode === "all"
      ? `${getChestLabel(run.currentKey)} (${run.typeIndex}/${run.totalTypes}) · ${clicks}`
      : `Executando · ${clicks}`;
  }

  async function openNextChestType(run) {
    if (!await waitForChestModalClosed(run)) {
      return { status: "error", message: "O modal anterior não foi fechado." };
    }

    while (isActive(run) && run.queue.length > 0) {
      const key = run.queue.shift();
      const button = findChestPageButton(key);
      if (!button) {
        continue;
      }

      run.typeIndex += 1;
      run.currentKey = key;
      state.status = `Abrindo ${getChestLabel(key)} (${run.typeIndex}/${run.totalTypes})...`;
      render();

      const previousChest = getChest();
      button.click();
      const [result] = await Promise.all([
        waitForModalOpenButton(run, key),
        skipOpeningAnimation(run, previousChest)
      ]);

      if (result.status === "ready") {
        return result;
      }

      if (result.status === "complete") {
        closeChestModal();
        return openNextChestType(run);
      }

      return { status: "error", message: `Não foi possível abrir ${getChestLabel(key)}.` };
    }

    return { status: "complete" };
  }

  async function completeChestType(run) {
    closeChestModal();
    return run.mode === "all" ? openNextChestType(run) : { status: "complete" };
  }

  function getRemaining(button) {
    const match = normalizeText(button).match(/\((\d[\d.,]*)\)/);
    if (!match) {
      return null;
    }

    const value = Number(match[1].replace(/\D/g, ""));
    return Number.isFinite(value) ? value : null;
  }

  function normalizeDelay(value) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
      return DEFAULT_DELAY_MS;
    }

    return Math.min(10000, Math.max(0, Math.round(parsed)));
  }

  function sleep(milliseconds) {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
  }

  function isActive(run) {
    return activeRun === run && !run.cancelled;
  }

  function render() {
    elements.remaining.textContent = state.remaining ?? "—";
    elements.status.textContent = state.status;
    elements.start.disabled = activeRun !== null;
    elements.startAll.disabled = activeRun !== null;
    elements.stop.disabled = activeRun === null;
  }

  function refreshRemaining() {
    const button = findOpenButton();

    if (button) {
      const remaining = getRemaining(button);
      if (remaining !== null) {
        state.remaining = remaining;
      }
    } else if (!activeRun && state.status !== "Concluído") {
      state.remaining = null;
    }

    elements.remaining.textContent = state.remaining ?? "—";
  }

  function scheduleRemainingRefresh() {
    if (refreshScheduled) {
      return;
    }

    refreshScheduled = true;
    requestAnimationFrame(() => {
      refreshScheduled = false;
      refreshRemaining();
    });
  }

  async function waitForNextButton(run, previousButton, previousCount, clickedAt) {
    const deadline = Date.now() + BUTTON_TIMEOUT_MS;

    while (isActive(run) && Date.now() < deadline) {
      if (isChestRunComplete()) {
        return { status: "complete" };
      }

      if (!document.getElementById("cxg")) {
        return { status: "closed" };
      }

      const candidate = findOpenButton();

      if (candidate) {
        const candidateCount = getRemaining(candidate);
        const countAdvanced = candidateCount !== null &&
          previousCount !== null &&
          candidateCount < previousCount;
        const wasReplaced = candidate !== previousButton;
        const wasReusedAfterAnimation = candidate === previousButton &&
          Date.now() - clickedAt >= SAME_BUTTON_READY_MS;

        if (!previousButton || countAdvanced || wasReplaced || wasReusedAfterAnimation) {
          return { status: "ready", button: candidate };
        }
      }

      await sleep(POLL_INTERVAL_MS);
    }

    return { status: "timeout" };
  }

  async function automationLoop(run, initialButton = null) {
    let previousButton = null;
    let previousCount = null;
    let clickedAt = 0;
    let nextButton = initialButton;

    try {
      if (run.mode === "all" && !nextButton) {
        const initial = await openNextChestType(run);
        if (!isActive(run)) {
          return;
        }
        if (initial.status === "ready") {
          nextButton = initial.button;
        } else {
          state.remaining = initial.status === "complete" ? 0 : state.remaining;
          state.status = initial.status === "complete" ? "Concluído" : initial.message;
          return;
        }
      }

      while (isActive(run)) {
        if (run.clicks >= MAX_CLICKS_PER_RUN) {
          throw new Error(`Limite de segurança de ${MAX_CLICKS_PER_RUN} cliques atingido.`);
        }

        let result;
        if (nextButton) {
          result = { status: "ready", button: nextButton };
          nextButton = null;
        } else {
          result = await waitForNextButton(run, previousButton, previousCount, clickedAt);
        }

        if (!isActive(run)) {
          break;
        }

        const currentCount = result.status === "ready" ? getRemaining(result.button) : null;
        if (currentCount !== null) {
          state.remaining = currentCount;
        }

        if (result.status === "complete" || currentCount === 0) {
          const completion = await completeChestType(run);
          if (!isActive(run)) {
            break;
          }
          if (completion.status === "ready") {
            nextButton = completion.button;
            previousButton = null;
            previousCount = null;
            clickedAt = 0;
            continue;
          }

          state.remaining = completion.status === "complete" ? 0 : state.remaining;
          state.status = completion.status === "complete" ? "Concluído" : completion.message;
          break;
        }

        if (result.status !== "ready") {
          if (result.status === "closed") {
            state.status = "Modal fechado; automação encerrada.";
          } else {
            state.status = run.clicks > 0
              ? "Botão 'Abrir outro' não reapareceu; automação encerrada."
              : "Botão 'Abrir outro' não foi encontrado.";
          }
          break;
        }

        const button = result.button;
        const chestBeforeOpening = getChest();
        button.click();
        run.clicks += 1;
        clickedAt = Date.now();
        previousButton = button;
        previousCount = currentCount;

        if (currentCount !== null) {
          state.remaining = Math.max(0, currentCount - 1);
        }

        updateRunStatus(run);
        render();
        await Promise.all([
          skipOpeningAnimation(run, chestBeforeOpening),
          sleep(state.delayMs)
        ]);
      }
    } catch (error) {
      if (isActive(run)) {
        state.status = `Erro: ${error?.message || String(error)}`;
      }
    } finally {
      if (isActive(run)) {
        activeRun = null;
        render();
      }
    }
  }

  async function startAllFromChestTab(run, tabButton) {
    tabButton.click();
    const loaded = await waitForChestPage(run);
    if (!isActive(run)) {
      return;
    }

    if (!loaded) {
      state.status = "Não foi possível abrir a área de baús.";
      activeRun = null;
      render();
      return;
    }

    const availableKeys = getAvailableChestKeys();
    if (availableKeys.length === 0) {
      state.status = "Nenhum baú disponível.";
      activeRun = null;
      render();
      return;
    }

    run.queue = availableKeys;
    run.totalTypes = availableKeys.length;
    state.status = "Preparando abertura...";
    render();
    void automationLoop(run);
  }

  function startAutomation(mode = "single") {
    if (activeRun) {
      return;
    }

    const button = findOpenButton();
    if (mode === "single") {
      if (!button) {
        state.status = "Abra a janela de um baú antes de iniciar.";
        render();
        return;
      }

      state.remaining = getRemaining(button) ?? state.remaining;
      state.status = "Executando";
      activeRun = {
        cancelled: false,
        clicks: 0,
        mode,
        currentKey: button.dataset.k,
        queue: [],
        typeIndex: 1,
        totalTypes: 1
      };
      render();
      void automationLoop(activeRun, button);
      return;
    }

    if (!button && !isChestPage()) {
      const tabButton = findChestsTabButton();
      if (!tabButton) {
        state.status = "Aba de baús não encontrada.";
        render();
        return;
      }

      state.remaining = null;
      state.status = "Abrindo área de baús...";
      activeRun = {
        cancelled: false,
        clicks: 0,
        mode: "all",
        currentKey: null,
        queue: [],
        typeIndex: 0,
        totalTypes: 0
      };
      render();
      void startAllFromChestTab(activeRun, tabButton);
      return;
    }

    const availableKeys = getAvailableChestKeys();
    if (!button && availableKeys.length === 0) {
      state.status = "Nenhum baú disponível.";
      render();
      return;
    }

    const currentKey = button?.dataset.k || null;
    const queue = button ? availableKeys.filter((key) => key !== currentKey) : availableKeys;
    state.status = button ? "Executando" : "Preparando abertura...";
    activeRun = {
      cancelled: false,
      clicks: 0,
      mode: "all",
      currentKey,
      queue,
      typeIndex: button ? 1 : 0,
      totalTypes: queue.length + (button ? 1 : 0)
    };
    render();
    void automationLoop(activeRun, button || null);
  }

  function stopAutomation() {
    if (!activeRun) {
      return;
    }

    activeRun.cancelled = true;
    activeRun = null;
    state.status = "Parado";
    render();
  }

  async function saveDelay() {
    state.delayMs = normalizeDelay(elements.delay.value);
    elements.delay.value = String(state.delayMs);

    try {
      await chrome.storage.local.set({ delayMs: state.delayMs });
    } catch {
      // A automação continua funcionando mesmo se a preferência não puder ser salva.
    }
  }

  function setPanelPosition(left, top) {
    if (!Number.isFinite(left) || !Number.isFinite(top)) {
      return null;
    }

    const maxLeft = Math.max(0, window.innerWidth - host.offsetWidth);
    const maxTop = Math.max(0, window.innerHeight - host.offsetHeight);
    const position = {
      left: Math.min(maxLeft, Math.max(0, left)),
      top: Math.min(maxTop, Math.max(0, top))
    };

    host.style.left = `${position.left}px`;
    host.style.top = `${position.top}px`;
    host.style.right = "auto";
    host.style.transform = "none";
    return position;
  }

  function startDragging(event) {
    if (event.button !== 0 || event.target.closest("button")) {
      return;
    }

    const rect = host.getBoundingClientRect();
    const position = setPanelPosition(rect.left, rect.top);
    drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      left: position.left,
      top: position.top
    };

    elements.header.setPointerCapture(event.pointerId);
    host.classList.add("dragging");
    event.preventDefault();
  }

  function movePanel(event) {
    if (!drag || event.pointerId !== drag.pointerId) {
      return;
    }

    setPanelPosition(
      drag.left + event.clientX - drag.startX,
      drag.top + event.clientY - drag.startY
    );
    event.preventDefault();
  }

  async function savePanelPosition() {
    const rect = host.getBoundingClientRect();
    const panelPosition = {
      left: Math.round(rect.left),
      top: Math.round(rect.top)
    };

    try {
      await chrome.storage.local.set({ panelPosition });
    } catch {
      // A posição personalizada continua válida até a página ser recarregada.
    }
  }

  function stopDragging(event) {
    if (!drag || event.pointerId !== drag.pointerId) {
      return;
    }

    if (elements.header.hasPointerCapture(event.pointerId)) {
      elements.header.releasePointerCapture(event.pointerId);
    }

    drag = null;
    host.classList.remove("dragging");
    void savePanelPosition();
  }

  async function loadPreferences() {
    try {
      const preferences = await chrome.storage.local.get({
        delayMs: DEFAULT_DELAY_MS,
        panelPosition: null
      });
      state.delayMs = normalizeDelay(preferences.delayMs);
      elements.delay.value = String(state.delayMs);

      if (preferences.panelPosition) {
        setPanelPosition(preferences.panelPosition.left, preferences.panelPosition.top);
      }
    } catch {
      state.delayMs = DEFAULT_DELAY_MS;
    }
  }

  elements.start.addEventListener("click", () => startAutomation("single"));
  elements.startAll.addEventListener("click", () => startAutomation("all"));
  elements.stop.addEventListener("click", stopAutomation);
  elements.delay.addEventListener("change", saveDelay);
  elements.header.addEventListener("pointerdown", startDragging);
  elements.header.addEventListener("pointermove", movePanel);
  elements.header.addEventListener("pointerup", stopDragging);
  elements.header.addEventListener("pointercancel", stopDragging);
  elements.toggle.addEventListener("click", () => {
    const collapsed = host.classList.toggle("collapsed");
    elements.toggle.textContent = collapsed ? "+" : "−";
    elements.toggle.setAttribute("aria-label", collapsed ? "Expandir painel" : "Recolher painel");
    elements.toggle.title = collapsed ? "Expandir painel" : "Recolher painel";

    if (host.style.left) {
      const rect = host.getBoundingClientRect();
      setPanelPosition(rect.left, rect.top);
    }
  });

  window.addEventListener("resize", () => {
    if (host.style.left) {
      const rect = host.getBoundingClientRect();
      setPanelPosition(rect.left, rect.top);
    }
  });

  const observer = new MutationObserver(scheduleRemainingRefresh);
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["aria-disabled", "class", "disabled", "style"]
  });

  render();
  refreshRemaining();
  void loadPreferences();
})();
