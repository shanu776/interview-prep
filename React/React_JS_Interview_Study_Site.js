const SECTION_IDS = ['sec-1', 'sec-2', 'sec-3', 'sec-4', 'sec-5', 'sec-6', 'sec-7'];
    const TOTAL_QUIZZES = 8;

    const appState = {
      mastered: {},
      quizzes: {},
      filter: 'all',
      notes: '',
      activeSection: 'sec-1'
    };

    const JSX_EXAMPLES = {
      card: {
        jsx: `<Card title="Fiber">\n  <Badge tone="primary">v18</Badge>\n</Card>`,
        compiled: `React.createElement(\n  Card,\n  { title: "Fiber" },\n  React.createElement(Badge, { tone: "primary" }, "v18")\n)`,
        explain: `Babel transforms every JSX element into React.createElement(type, props, ...children). Custom capitalized components pass a function/class reference (Card); lowercase tags pass strings ("div").`
      },
      list: {
        jsx: `<ul>\n  {items.map(item => (\n    <li key={item.id}>{item.label}</li>\n  ))}\n</ul>`,
        compiled: `React.createElement(\n  "ul",\n  null,\n  items.map(item =>\n    React.createElement("li", { key: item.id }, item.label)\n  )\n)`,
        explain: `Stable keys allow React's O(n) reconciliation heuristic to match sibling nodes across renders by identity rather than destroying and recreating DOM elements.`
      },
      cond: {
        jsx: `<div>\n  {isReady && <Status text="Mounted" />}\n</div>`,
        compiled: `React.createElement(\n  "div",\n  null,\n  isReady && React.createElement(Status, { text: "Mounted" })\n)`,
        explain: `Boolean short-circuiting evaluates inside React.createElement children; falsy booleans (false, null, undefined) render nothing in the Virtual DOM.`
      }
    };

    const DRILL_MODES = {
      drilling: {
        lineColor: 'var(--error)',
        subDash: 'Forwards unused prop',
        subSide: 'Forwards unused prop',
        bypassOpacity: '0',
        caption: `Intermediate components (Dashboard, Sidebar) must accept and forward props they do not use.`,
        explain: `<strong>Prop Drilling:</strong> Passing <code>user</code> through multiple intermediate layers couples refactoring of <code>Dashboard</code> and <code>Sidebar</code> to <code>UserBadge</code>'s data needs.`
      },
      context: {
        lineColor: 'var(--outline-variant)',
        subDash: 'Clean — no user prop',
        subSide: 'Clean — no user prop',
        bypassOpacity: '1',
        caption: `UserContext.Provider supplies value directly to useContext(UserContext) in UserBadge.`,
        explain: `<strong>Context API:</strong> Ideal for low-frequency global data (theme, auth user). Intermediate layers stay unaware of the value, though all consumers re-render when the provider value changes.`
      },
      composition: {
        lineColor: 'var(--primary)',
        subDash: 'Renders {children}',
        subSide: 'Renders {slot}',
        bypassOpacity: '0',
        caption: `App instantiates <UserBadge user={user} /> directly and passes it down as children.`,
        explain: `<strong>Component Composition:</strong> Inverts control without Context overhead. <code>Dashboard</code> and <code>Sidebar</code> only render generic <code>children</code> slots.`
      }
    };

    const RTK_STAGES = {
      ui: `<strong>1. UI Event:</strong> A user clicks "Add Item" in a React component. Components never mutate Redux state directly.`,
      action: `<strong>2. Dispatched Action:</strong> The component calls <code>dispatch(addItem(payload))</code>, sending a plain action object describing <em>what happened</em> to the Store.`,
      reducer: `<strong>3. Pure Reducer:</strong> The slice reducer receives <code>(prevState, action)</code> and computes the next state deterministically without side effects.`,
      store: `<strong>4. Immutable Store:</strong> The centralized Store updates immutably and notifies subscribed components via selectors to re-render only affected UI.`
    };

    const QUIZ_EXPLANATIONS = {
      q1: `Fiber (React 16+) replaced the synchronous stack reconciler with an incremental linked-list architecture that can pause, resume, and prioritize urgent inputs.`,
      q2: `Component Composition passes pre-built JSX elements down as children or slot props, decoupling intermediate components without global state.`,
      q3: `React runs the cleanup function before executing the next effect on dependency change and once more when the component unmounts, preventing timer/subscription leaks.`,
      q4: `useMemo returns a memoized computed value; useCallback returns a memoized function reference (equivalent to useMemo(() => fn, deps)).`,
      q5: `Context API suits low-frequency global values (themes, auth), whereas Redux Toolkit provides centralized Stores, Actions, and pure Reducers for complex state.`,
      q6: `Uncontrolled components let the DOM manage the input value internally and retrieve it on demand via useRef.`,
      q7: `React.lazy() dynamically imports a component chunk while <Suspense> renders a fallback UI until the chunk resolves.`,
      q8: `Windowing (react-window / react-virtualized) mounts only the rows inside the visible scroll viewport, keeping DOM cost tiny regardless of list size.`
    };

    const RULE_DIAGS = {
      a: {
        valid: false,
        msg: `Breaks Rule 1: useEffect is inside an if() statement. If isLoggedIn flips across renders, hook call order shifts.`
      },
      b: {
        valid: true,
        msg: `Valid: useEffect sits at the top level of the component, while the conditional logic lives safely inside the effect callback.`
      },
      c: {
        valid: true,
        msg: `Valid Custom Hook: starts with "use", calls built-in useState at the top level, and encapsulates reusable stateful logic.`
      },
      d: {
        valid: false,
        msg: `Breaks Rule 1: calling useState inside a for loop causes hook count and order to depend on dynamic array length.`
      }
    };

    // Runtime simulator state (ephemeral)
    let effectMode = 'none';
    let effectCount = 0;
    let effectStep = 0;
    let effectMounted = true;
    let hookRenderCount = 1;
    let hookStateVal = 0;
    let hookRefVal = 0;
    let ctrlRenders = 0;
    let windowMode = 'virtual';
    let windowTotalRows = 10000;
    let windowScrollTopIdx = 0;

    async function persistState() {
      if (window.notebookAppApi && typeof window.notebookAppApi.setAppState === 'function') {
        try {
          await window.notebookAppApi.setAppState(appState);
        } catch (err) {
          // Ignore persistence errors in non-host environments
        }
      }
    }

    function updateProgressUI() {
      const masteredCount = SECTION_IDS.filter(function (id) { return Boolean(appState.mastered[id]); }).length;
      const correctCount = Object.keys(appState.quizzes).filter(function (qid) {
        return appState.quizzes[qid] && appState.quizzes[qid].correct === true;
      }).length;

      const kpiMastered = document.getElementById('kpi-mastered');
      if (kpiMastered) kpiMastered.textContent = masteredCount + ` / ` + SECTION_IDS.length;

      const kpiQuiz = document.getElementById('kpi-quiz');
      if (kpiQuiz) kpiQuiz.textContent = correctCount + ` / ` + TOTAL_QUIZZES;

      const pct = Math.round((masteredCount / SECTION_IDS.length) * 100);
      const fill = document.getElementById('rail-progress-fill');
      if (fill) fill.style.width = pct + `%`;
      const railText = document.getElementById('rail-progress-text');
      if (railText) railText.textContent = pct + `% complete (` + masteredCount + ` of ` + SECTION_IDS.length + `)`;

      const emptyHint = document.getElementById('kpi-empty-hint');
      if (emptyHint) {
        emptyHint.textContent = masteredCount === 0 ? `Ready to begin Section 01` : masteredCount + ` modules marked mastered`;
      }

      SECTION_IDS.forEach(function (id) {
        const isDone = Boolean(appState.mastered[id]);
        const btn = document.getElementById('master-btn-' + id);
        if (btn) {
          btn.textContent = isDone ? `Mastered` : `Mark Mastered`;
          btn.classList.toggle('btn-primary', isDone);
          btn.classList.toggle('btn-secondary', !isDone);
        }
        const navStatus = document.getElementById('nav-status-' + id);
        if (navStatus) navStatus.textContent = isDone ? `Done` : `Review`;
        const navBtn = document.querySelector(`.side-nav-item[data-target="` + id + `"]`);
        if (navBtn) navBtn.classList.toggle('is-mastered', isDone);
      });

      applyStudyFilterUI();
    }

    function applyStudyFilterUI() {
      const onlyUnmastered = appState.filter === 'unmastered';
      const allBtn = document.getElementById('filter-all-btn');
      const unmBtn = document.getElementById('filter-unmastered-btn');
      if (allBtn) allBtn.classList.toggle('is-selected', !onlyUnmastered);
      if (unmBtn) unmBtn.classList.toggle('is-selected', onlyUnmastered);

      const modeEl = document.getElementById('kpi-mode');
      if (modeEl) modeEl.textContent = onlyUnmastered ? `Unmastered` : `All Topics`;

      let visibleCount = 0;
      SECTION_IDS.forEach(function (id) {
        const sec = document.getElementById(id);
        if (!sec) return;
        const hide = onlyUnmastered && Boolean(appState.mastered[id]);
        sec.classList.toggle('is-hidden-by-filter', hide);
        if (!hide) visibleCount += 1;
      });

      const emptyNotice = document.getElementById('filter-empty-notice');
      if (emptyNotice) {
        emptyNotice.style.display = (onlyUnmastered && visibleCount === 0) ? 'block' : 'none';
      }
    }

    function setStudyFilter(mode) {
      appState.filter = mode === 'unmastered' ? 'unmastered' : 'all';
      applyStudyFilterUI();
      persistState();
    }

    function toggleMastered(sectionId) {
      appState.mastered[sectionId] = !appState.mastered[sectionId];
      updateProgressUI();
      persistState();
    }

    function jumpToSection(sectionId, btnEl) {
      appState.activeSection = sectionId;
      document.querySelectorAll('.side-nav-item').forEach(function (item) {
        item.classList.remove('is-active');
      });
      if (btnEl) btnEl.classList.add('is-active');

      const sec = document.getElementById(sectionId);
      if (sec) {
        if (sec.classList.contains('is-hidden-by-filter')) {
          setStudyFilter('all');
        }
        sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      persistState();
    }

    function saveNotes(val) {
      appState.notes = val;
      const status = document.getElementById('notes-save-status');
      if (status) status.textContent = `Updated (` + val.length + ` chars)`;
      persistState();
    }

    function handleResetProgress(btn) {
      if (!btn) return;
      if (btn.dataset.armed !== 'true') {
        btn.dataset.armed = 'true';
        btn.textContent = `Confirm Reset?`;
        return;
      }
      btn.dataset.armed = 'false';
      btn.textContent = `Reset Progress`;

      appState.mastered = {};
      appState.quizzes = {};
      appState.filter = 'all';
      appState.notes = '';

      const notesEl = document.getElementById('study-notes-input');
      if (notesEl) notesEl.value = '';

      for (let i = 1; i <= TOTAL_QUIZZES; i++) {
        const qid = 'q' + i;
        const card = document.getElementById('quiz-' + qid);
        if (card) {
          card.querySelectorAll('.check-option').forEach(function (opt) {
            opt.classList.remove('is-correct', 'is-wrong');
          });
        }
        const fb = document.getElementById('feedback-' + qid);
        if (fb) {
          fb.classList.remove('is-visible');
          fb.textContent = '';
        }
      }

      updateProgressUI();
      persistState();
    }

    function exportStudySummary() {
      const masteredList = SECTION_IDS.map(function (id) {
        return (appState.mastered[id] ? `[x] ` : `[ ] `) + id.toUpperCase();
      }).join('\n');
      const correctCount = Object.keys(appState.quizzes).filter(function (qid) {
        return appState.quizzes[qid] && appState.quizzes[qid].correct === true;
      }).length;

      const summary = [
        `REACT JS TECHNICAL INTERVIEW STUDY SUMMARY`,
        `==========================================`,
        `Interview Checks Passed: ` + correctCount + ` / ` + TOTAL_QUIZZES,
        ``,
        `Module Mastery:`,
        masteredList,
        ``,
        `Personal Notes:`,
        appState.notes || `(No notes recorded)`
      ].join('\n');

      if (window.notebookAppApi && typeof window.notebookAppApi.triggerFileDownload === 'function') {
        window.notebookAppApi.triggerFileDownload({
          content: summary,
          contentType: 'text/plain',
          encoding: 'UTF-8',
          filename: 'react-interview-study-summary.txt'
        });
      }
      const msg = document.getElementById('export-status-msg');
      if (msg) msg.textContent = `Study summary exported.`;
    }

    // Lab 1 functions
    function switchLab1Tab(tab) {
      const jsxBtn = document.getElementById('lab1-tab-jsx');
      const fibBtn = document.getElementById('lab1-tab-fiber');
      const jsxPanel = document.getElementById('lab1-panel-jsx');
      const fibPanel = document.getElementById('lab1-panel-fiber');
      if (!jsxBtn || !fibBtn || !jsxPanel || !fibPanel) return;

      const isJsx = tab === 'jsx';
      jsxBtn.classList.toggle('is-active', isJsx);
      fibBtn.classList.toggle('is-active', !isJsx);
      jsxPanel.style.display = isJsx ? 'block' : 'none';
      fibPanel.style.display = isJsx ? 'none' : 'block';
    }

    function selectJsxExample(key) {
      const data = JSX_EXAMPLES[key];
      if (!data) return;
      ['card', 'list', 'cond'].forEach(function (k) {
        const b = document.getElementById('jsx-btn-' + k);
        if (b) b.classList.toggle('is-selected', k === key);
      });
      const srcEl = document.getElementById('jsx-source-code');
      const cmpEl = document.getElementById('jsx-compiled-code');
      const expEl = document.getElementById('jsx-explain');
      if (srcEl) srcEl.textContent = data.jsx;
      if (cmpEl) cmpEl.textContent = data.compiled;
      if (expEl) expEl.textContent = data.explain;
    }

    function runFiberSim(mode) {
      const track = document.getElementById('fiber-timeline-track');
      const title = document.getElementById('fiber-sim-title');
      const summary = document.getElementById('fiber-sim-summary');
      if (!track || !title || !summary) return;

      if (mode === 'sync') {
        title.textContent = `Legacy Synchronous Stack — Input Blocked (120ms stall)`;
        track.innerHTML =
          `<div class="timeline-block tb-blocked" style="width: 72%;">Heavy List Reconcile (Blocks Main Thread)</div>` +
          `<div class="timeline-block tb-urgent" style="width: 28%;">Delayed Keystroke Paint</div>`;
        summary.textContent = `Without Fiber, reconciliation cannot pause once started. User typing waits until the entire 2,000-node tree finishes diffing.`;
      } else {
        title.textContent = `React Fiber + useTransition — 5ms Work Slices`;
        track.innerHTML =
          `<div class="timeline-block tb-render" style="width: 18%;">Slice 1</div>` +
          `<div class="timeline-block tb-yield" style="width: 10%;">Yield</div>` +
          `<div class="timeline-block tb-urgent" style="width: 22%;">Urgent Keystroke</div>` +
          `<div class="timeline-block tb-render" style="width: 25%;">Slice 2</div>` +
          `<div class="timeline-block tb-render" style="width: 25%;">Commit</div>`;
        summary.textContent = `Fiber pauses the non-urgent transition work between frames, paints the urgent keystroke immediately, then resumes remaining slices.`;
      }
    }

    // Lab 2 functions
    function setDrillingMode(mode) {
      const cfg = DRILL_MODES[mode];
      if (!cfg) return;
      ['drilling', 'context', 'composition'].forEach(function (k) {
        const key = k === 'composition' ? 'comp' : k;
        const b = document.getElementById('drill-btn-' + key);
        if (b) b.classList.toggle('is-selected', k === mode);
      });

      ['drill-line-1', 'drill-line-2', 'drill-line-3'].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.setAttribute('stroke', cfg.lineColor);
      });
      ['drill-tag-1', 'drill-tag-2', 'drill-tag-3'].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) {
          el.setAttribute('fill', cfg.lineColor);
          el.textContent = mode === 'drilling' ? `user` : (mode === 'composition' ? `children` : `—`);
        }
      });

      const dashBox = document.getElementById('drill-box-dash');
      const sideBox = document.getElementById('drill-box-side');
      if (dashBox) dashBox.setAttribute('stroke', mode === 'drilling' ? 'var(--error)' : 'var(--outline)');
      if (sideBox) sideBox.setAttribute('stroke', mode === 'drilling' ? 'var(--error)' : 'var(--outline)');

      const subDash = document.getElementById('drill-sub-dash');
      const subSide = document.getElementById('drill-sub-side');
      if (subDash) {
        subDash.textContent = cfg.subDash;
        subDash.setAttribute('fill', mode === 'drilling' ? 'var(--error)' : 'var(--on-surface-variant)');
      }
      if (subSide) {
        subSide.textContent = cfg.subSide;
        subSide.setAttribute('fill', mode === 'drilling' ? 'var(--error)' : 'var(--on-surface-variant)');
      }

      const arc = document.getElementById('drill-bypass-arc');
      const lbl = document.getElementById('drill-bypass-label');
      if (arc) arc.setAttribute('opacity', cfg.bypassOpacity);
      if (lbl) lbl.setAttribute('opacity', cfg.bypassOpacity);

      const cap = document.getElementById('drill-caption');
      if (cap) cap.textContent = cfg.caption;

      const exp = document.getElementById('drilling-explain');
      if (exp) exp.innerHTML = cfg.explain;
    }

    // Lab 3 functions
    function switchLab3Tab(tab) {
      const effBtn = document.getElementById('lab3-tab-effect');
      const refBtn = document.getElementById('lab3-tab-ref');
      const effPanel = document.getElementById('lab3-panel-effect');
      const refPanel = document.getElementById('lab3-panel-ref');
      if (!effBtn || !refBtn || !effPanel || !refPanel) return;

      const isEff = tab === 'effect';
      effBtn.classList.toggle('is-active', isEff);
      refBtn.classList.toggle('is-active', !isEff);
      effPanel.style.display = isEff ? 'block' : 'none';
      refPanel.style.display = isEff ? 'none' : 'block';
    }

    function appendEffectLog(kind, text) {
      const consoleEl = document.getElementById('effect-log-console');
      if (!consoleEl) return;
      effectStep += 1;
      const row = document.createElement('div');
      row.className = 'log-line';
      const cls = kind === 'cleanup' ? 'log-cleanup' : (kind === 'effect' ? 'log-effect' : 'log-mount');
      row.innerHTML = `<span class="log-step">#` + effectStep + `</span><span class="` + cls + `">` + text + `</span>`;
      consoleEl.prepend(row);
    }

    function changeEffectMode(mode) {
      effectMode = mode;
      const consoleEl = document.getElementById('effect-log-console');
      if (consoleEl) consoleEl.innerHTML = '';
      effectStep = 0;
      effectCount = 0;
      effectMounted = true;
      const countEl = document.getElementById('effect-count-val');
      if (countEl) countEl.textContent = '0';
      appendEffectLog('mount', `Initial mount (mode: ` + mode + `) -> Effect ran after paint.`);
    }

    function simEffectEvent(evt) {
      if (evt === 'unmount') {
        if (effectMounted) {
          effectMounted = false;
          if (effectMode === 'cleanup') {
            appendEffectLog('cleanup', `Unmount -> Cleanup function executed (cleared subscription/timer).`);
          } else {
            appendEffectLog('mount', `Unmount -> Component removed from tree (no cleanup registered).`);
          }
        } else {
          effectMounted = true;
          appendEffectLog('effect', `Remount -> Component mounted; effect executed.`);
        }
        return;
      }

      if (!effectMounted) {
        appendEffectLog('mount', `Component is unmounted. Click Unmount / Remount to mount it again.`);
        return;
      }

      if (evt === 'rerender') {
        if (effectMode === 'none') {
          appendEffectLog('effect', `Parent re-rendered -> No dependency array: effect re-ran!`);
        } else {
          appendEffectLog('mount', `Parent re-rendered -> Dependency array unchanged: effect skipped.`);
        }
      } else if (evt === 'count') {
        effectCount += 1;
        const countEl = document.getElementById('effect-count-val');
        if (countEl) countEl.textContent = String(effectCount);

        if (effectMode === 'empty') {
          appendEffectLog('mount', `count -> ` + effectCount + `: [] array ignores updates; effect skipped.`);
        } else if (effectMode === 'cleanup') {
          appendEffectLog('cleanup', `count -> ` + effectCount + `: Ran previous cleanup() BEFORE next effect.`);
          appendEffectLog('effect', `count -> ` + effectCount + `: Ran new effect with fresh count.`);
        } else {
          appendEffectLog('effect', `count -> ` + effectCount + `: Dependency changed; effect re-ran.`);
        }
      }
    }

    function bumpHookState() {
      hookStateVal += 1;
      hookRenderCount += 1;
      updateRefReadout();
    }

    function bumpHookRef() {
      hookRefVal += 1;
      updateRefReadout();
    }

    function updateRefReadout() {
      const rEl = document.getElementById('ref-render-count');
      const vEl = document.getElementById('ref-values-readout');
      if (rEl) rEl.textContent = String(hookRenderCount);
      if (vEl) vEl.textContent = hookStateVal + ` / ` + hookRefVal;
    }

    // Lab 4: Rules Diagnostic
    function checkRuleDiag(key, userSaysValid) {
      const rule = RULE_DIAGS[key];
      const out = document.getElementById('diag-res-' + key);
      if (!rule || !out) return;
      const isRight = userSaysValid === rule.valid;
      out.style.display = 'block';
      out.className = 'notice ' + (isRight ? 'notice-positive' : 'notice-error');
      out.textContent = (isRight ? `Correct — ` : `Re-check — `) + rule.msg;
    }

    // Section 5: RTK Stage
    function selectRtkStage(stage) {
      ['ui', 'action', 'reducer', 'store'].forEach(function (k) {
        const b = document.getElementById('rtk-btn-' + k);
        if (b) b.classList.toggle('is-selected', k === stage);
      });
      const detail = document.getElementById('rtk-stage-detail');
      if (detail && RTK_STAGES[stage]) detail.innerHTML = RTK_STAGES[stage];
    }

    // Section 6: Controlled vs Uncontrolled
    function handleControlledInput(val) {
      ctrlRenders += 1;
      const sv = document.getElementById('ctrl-state-val');
      const rc = document.getElementById('ctrl-render-count');
      if (sv) sv.textContent = `"` + val + `"`;
      if (rc) rc.textContent = String(ctrlRenders);
    }

    function readUncontrolledRef() {
      const inp = document.getElementById('unctrl-input');
      const out = document.getElementById('unctrl-ref-val');
      if (!inp || !out) return;
      out.textContent = `"` + inp.value + `"`;
    }

    // Section 7: Windowing Simulator (dual-input sync pattern)
    function setWindowMode(mode) {
      windowMode = mode;
      const stdBtn = document.getElementById('win-btn-standard');
      const virBtn = document.getElementById('win-btn-virtual');
      if (stdBtn) stdBtn.classList.toggle('is-selected', mode === 'standard');
      if (virBtn) virBtn.classList.toggle('is-selected', mode === 'virtual');
      renderWindowStats();
    }

    function syncWinFromSlider(val) {
      const num = parseInt(val, 10) || 100;
      windowTotalRows = Math.max(100, Math.min(50000, num));
      const numInput = document.getElementById('win-count-number');
      if (numInput) numInput.value = String(windowTotalRows);
      renderWindowStats();
    }

    function syncWinFromNumber(val) {
      const num = parseInt(val, 10);
      if (isNaN(num)) return;
      windowTotalRows = Math.max(100, Math.min(50000, num));
      const slider = document.getElementById('win-count-slider');
      if (slider) slider.value = String(windowTotalRows);
      renderWindowStats();
    }

    function updateWindowSlice(val) {
      windowScrollTopIdx = Math.max(0, parseInt(val, 10) || 0);
      renderWindowViewport();
    }

    function renderWindowStats() {
      const lbl = document.getElementById('win-count-label');
      if (lbl) lbl.textContent = windowTotalRows.toLocaleString();

      const scrollSlider = document.getElementById('win-scroll-slider');
      if (scrollSlider) {
        const maxOffset = Math.max(0, windowTotalRows - 6);
        scrollSlider.max = String(maxOffset);
        if (windowScrollTopIdx > maxOffset) {
          windowScrollTopIdx = maxOffset;
          scrollSlider.value = String(maxOffset);
        }
      }

      const mountedNodes = windowMode === 'virtual' ? 8 : windowTotalRows;
      const domEl = document.getElementById('win-dom-nodes');
      const noteEl = document.getElementById('win-dom-note');
      const savEl = document.getElementById('win-savings');

      if (domEl) domEl.textContent = mountedNodes.toLocaleString();
      if (noteEl) {
        noteEl.textContent = windowMode === 'virtual'
          ? `Only 5 visible rows + 3 overscan buffer rows mounted in DOM`
          : `All ` + windowTotalRows.toLocaleString() + ` DOM nodes mounted simultaneously`;
      }
      if (savEl) {
        const pct = windowMode === 'virtual'
          ? (((windowTotalRows - 8) / windowTotalRows) * 100).toFixed(1) + `%`
          : `0.0%`;
        savEl.textContent = pct;
      }

      renderWindowViewport();
    }

    function renderWindowViewport() {
      const vp = document.getElementById('win-viewport');
      if (!vp) return;
      const start = windowScrollTopIdx;
      const end = Math.min(windowTotalRows, start + 6);
      let html = '';
      for (let i = start; i < end; i++) {
        const isSlice = windowMode === 'virtual';
        html += `<div class="window-row ` + (isSlice ? 'is-visible-slice' : '') + `">` +
          `<span>Row #` + (i + 1).toLocaleString() + `</span>` +
          `<span>` + (isSlice ? `Mounted in active window` : `Mounted eagerly (` + windowTotalRows.toLocaleString() + ` total)`) + `</span>` +
          `</div>`;
      }
      vp.innerHTML = html;
    }

    // Quizzes
    function answerQuiz(qid, optionIdx, isCorrect) {
      appState.quizzes[qid] = { optionIdx: optionIdx, correct: isCorrect };
      applyQuizCardUI(qid, optionIdx, isCorrect);
      updateProgressUI();
      persistState();
    }

    function applyQuizCardUI(qid, optionIdx, isCorrect) {
      const card = document.getElementById('quiz-' + qid);
      const fb = document.getElementById('feedback-' + qid);
      if (!card || !fb) return;

      const options = card.querySelectorAll('.check-option');
      options.forEach(function (opt, idx) {
        opt.classList.remove('is-correct', 'is-wrong');
        if (idx === optionIdx) {
          opt.classList.add(isCorrect ? 'is-correct' : 'is-wrong');
        }
      });

      fb.classList.add('is-visible');
      fb.innerHTML = (isCorrect ? `<strong>Correct.</strong> ` : `<strong>Not quite.</strong> `) + (QUIZ_EXPLANATIONS[qid] || '');
    }

    // Initialization
    async function initApp() {
      selectJsxExample('card');
      setDrillingMode('drilling');
      changeEffectMode('none');
      selectRtkStage('ui');
      renderWindowStats();

      if (window.notebookAppApi && typeof window.notebookAppApi.getAppState === 'function') {
        try {
          const saved = await window.notebookAppApi.getAppState();
          if (saved && typeof saved === 'object') {
            if (saved.mastered) appState.mastered = saved.mastered;
            if (saved.quizzes) appState.quizzes = saved.quizzes;
            if (saved.filter) appState.filter = saved.filter;
            if (typeof saved.notes === 'string') {
              appState.notes = saved.notes;
              const notesEl = document.getElementById('study-notes-input');
              if (notesEl) notesEl.value = saved.notes;
            }
            Object.keys(appState.quizzes).forEach(function (qid) {
              const q = appState.quizzes[qid];
              if (q && typeof q.optionIdx === 'number') {
                applyQuizCardUI(qid, q.optionIdx, Boolean(q.correct));
              }
            });
          }
        } catch (err) {
          // Proceed with fresh defaults if state unavailable
        }
      }

      updateProgressUI();

      if (window.notebookAppApi && typeof window.notebookAppApi.notifyAppReady === 'function') {
        window.notebookAppApi.notifyAppReady();
      }
    }

    document.addEventListener('DOMContentLoaded', initApp);
