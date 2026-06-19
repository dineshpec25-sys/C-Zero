// C-Zero Web Application Orchestrator

document.addEventListener("DOMContentLoaded", () => {
  // App State Initialization
  let activeModuleId = "intro";
  let activeSubtopicId = "structure";
  let subtopicStates = {}; // key: "moduleId.subtopicId" -> "not_started" | "in_progress" | "completed"
  let stats = {
    focusMinutes: 0,
    pomodorosCompleted: 0,
    completedCount: 0
  };

  // Pomodoro state
  let timerInterval = null;
  let timerMinutes = 25;
  let timerSeconds = 0;
  let timerActive = false;
  let timerMode = "Work"; // Work, Short Break, Long Break
  const POMO_CONFIG = {
    "Work": 25,
    "Short Break": 5,
    "Long Break": 15
  };

  // Compiler Instance
  const interpreter = new CInterpreter();

  // Load state from LocalStorage
  function loadProgressState() {
    const savedStates = localStorage.getItem("czero_progress_states");
    const savedStats = localStorage.getItem("czero_stats");
    
    if (savedStates) {
      subtopicStates = JSON.parse(savedStates);
    } else {
      // Default: initialize all subtopics as not_started
      for (let modId in C_CURRICULUM) {
        for (let subId in C_CURRICULUM[modId].subtopics) {
          subtopicStates[`${modId}.${subId}`] = "not_started";
        }
      }
    }

    if (savedStats) {
      stats = JSON.parse(savedStats);
    }
    updateDashboardStats();
  }

  function saveProgressState() {
    localStorage.setItem("czero_progress_states", JSON.stringify(subtopicStates));
    localStorage.setItem("czero_stats", JSON.stringify(stats));
    updateDashboardStats();
  }

  // Update Dashboard numbers
  function updateDashboardStats() {
    // Count completed subtopics
    let totalCount = 0;
    let completedCount = 0;
    for (let key in subtopicStates) {
      totalCount++;
      if (subtopicStates[key] === "completed") {
        completedCount++;
      }
    }
    stats.completedCount = completedCount;

    // Calculate progress percentage
    const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
    
    // Update Header progress indicators
    const circleBar = document.querySelector(".progress-radial .bar");
    if (circleBar) {
      const radius = 20;
      const circumference = 2 * Math.PI * radius;
      circleBar.style.strokeDasharray = `${circumference} ${circumference}`;
      const offset = circumference - (pct / 100) * circumference;
      circleBar.style.strokeDashoffset = offset;
    }

    const pctText = document.querySelector(".progress-pct");
    if (pctText) pctText.textContent = `${pct}%`;

    const focusVal = document.getElementById("stat-focus-time");
    if (focusVal) focusVal.textContent = `${stats.focusMinutes}m`;

    const sessionVal = document.getElementById("stat-sessions");
    if (sessionVal) sessionVal.textContent = stats.pomodorosCompleted;

    const topicsVal = document.getElementById("stat-topics");
    if (topicsVal) topicsVal.textContent = `${completedCount}/${totalCount}`;
  }

  // Render Sidebar curriculum structure
  function renderCurriculumSidebar() {
    const sidebar = document.querySelector(".sidebar");
    // Clear existing container except title
    const sidebarTitle = sidebar.querySelector(".sidebar-title");
    sidebar.innerHTML = "";
    sidebar.appendChild(sidebarTitle);

    for (let modId in C_CURRICULUM) {
      const module = C_CURRICULUM[modId];
      
      const accordion = document.createElement("div");
      accordion.className = `module-accordion ${modId === activeModuleId ? 'active' : ''}`;
      accordion.id = `module-${modId}`;

      // Calculate completed / total subtopics count for module
      let modTotal = 0;
      let modCompleted = 0;
      for (let sId in module.subtopics) {
        modTotal++;
        if (subtopicStates[`${modId}.${sId}`] === "completed") {
          modCompleted++;
        }
      }

      accordion.innerHTML = `
        <div class="module-header" data-id="${modId}">
          <div class="module-info">
            <span class="module-title">${module.title}</span>
            <span class="module-meta">${modCompleted}/${modTotal} Done</span>
          </div>
          <span class="module-arrow">&#9662;</span>
        </div>
        <div class="subtopics-list"></div>
      `;

      const listContainer = accordion.querySelector(".subtopics-list");
      
      // Render child subtopics
      for (let subId in module.subtopics) {
        const subtopic = module.subtopics[subId];
        const state = subtopicStates[`${modId}.${subId}`] || "not_started";
        
        const subItem = document.createElement("div");
        subItem.className = `subtopic-item ${modId === activeModuleId && subId === activeSubtopicId ? 'active' : ''}`;
        subItem.setAttribute("data-module", modId);
        subItem.setAttribute("data-subtopic", subId);

        subItem.innerHTML = `
          <div class="state-checkbox ${state}" data-key="${modId}.${subId}"></div>
          <span class="subtopic-title-text" title="${subtopic.title}">${subtopic.title}</span>
        `;

        // Checkbox click listener (toggle states)
        const checkbox = subItem.querySelector(".state-checkbox");
        checkbox.addEventListener("click", (e) => {
          e.stopPropagation(); // prevent loading subtopic just by marking checkbox
          toggleSubtopicState(modId, subId);
        });

        // Subtopic selection click
        subItem.addEventListener("click", () => {
          selectSubtopic(modId, subId);
        });

        listContainer.appendChild(subItem);
      }

      // Add to sidebar
      sidebar.appendChild(accordion);
    }

    // Bind Accordion Header Clicks
    document.querySelectorAll(".module-header").forEach(header => {
      header.addEventListener("click", () => {
        const parent = header.parentElement;
        const isActive = parent.classList.contains("active");
        
        // Collapse others
        document.querySelectorAll(".module-accordion").forEach(acc => {
          acc.classList.remove("active");
        });

        if (!isActive) {
          parent.classList.add("active");
        }
      });
    });
  }

  // Toggle Subtopic checkboxes: Not Started -> In Progress -> Completed
  function toggleSubtopicState(modId, subId) {
    const key = `${modId}.${subId}`;
    const currentState = subtopicStates[key];
    let nextState = "not_started";

    if (currentState === "not_started") {
      nextState = "in_progress";
    } else if (currentState === "in_progress") {
      nextState = "completed";
    } else {
      nextState = "not_started";
    }

    subtopicStates[key] = nextState;
    saveProgressState();

    // Re-render sidebar to update checkbox classes and counts without collapsing active states
    renderCurriculumSidebar();
    
    // Sync current subtopic select option dropdown if this subtopic is active
    if (modId === activeModuleId && subId === activeSubtopicId) {
      const select = document.getElementById("subtopic-status-select");
      if (select) select.value = nextState;
    }
  }

  // Select/load active subtopic
  function selectSubtopic(modId, subId) {
    activeModuleId = modId;
    activeSubtopicId = subId;

    // Update active highlight classes in sidebar
    document.querySelectorAll(".subtopic-item").forEach(item => {
      item.classList.remove("active");
      const itemMod = item.getAttribute("data-module");
      const itemSub = item.getAttribute("data-subtopic");
      if (itemMod === modId && itemSub === subId) {
        item.classList.add("active");
      }
    });

    loadSubtopicData(modId, subId);
  }

  // Parse custom Markdown syntax for guides
  function parseMarkdown(md) {
    if (!md) return "";
    let html = md;
    
    // Block quotes
    html = html.replace(/^>\s+(.*$)/gim, '<blockquote>$1</blockquote>');
    
    // Code blocks: ```c ... ```
    html = html.replace(/```c\s*([\s\S]*?)```/g, '<pre><code class="language-c">$1</code></pre>');
    
    // Inline code: `code`
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    
    // Headers: ### text
    html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
    
    // Bold: **text**
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    
    // Lists
    html = html.replace(/^\s*[\-\*]\s+(.*$)/gim, '<ul><li>$1</li></ul>');
    html = html.replace(/<\/ul>\s*<ul>/g, ''); // stitch lists
    
    // Numbered lists
    html = html.replace(/^\s*\d+\.\s+(.*$)/gim, '<ol><li>$1</li></ol>');
    html = html.replace(/<\/ol>\s*<ol>/g, ''); // stitch lists

    // Paragraphs
    html = html.split('\n\n').map(p => {
      p = p.trim();
      if (p.startsWith('<h') || p.startsWith('<pre') || p.startsWith('<ul') || p.startsWith('<ol') || p.startsWith('<blockquote')) {
        return p;
      }
      return `<p>${p.replace(/\n/g, '<br>')}</p>`;
    }).join('\n');

    return html;
  }

  // Load data for selected subtopic into workspaces
  function loadSubtopicData(modId, subId) {
    const module = C_CURRICULUM[modId];
    const subtopic = module.subtopics[subId];
    const state = subtopicStates[`${modId}.${subId}`] || "not_started";

    // Set header titles
    document.getElementById("active-topic-title").textContent = subtopic.title;
    document.getElementById("active-topic-module").textContent = module.title;

    // Set state select dropdown value
    document.getElementById("subtopic-status-select").value = state;

    // Load Guide tab contents
    const guidePanel = document.getElementById("panel-guide");
    guidePanel.innerHTML = `<div class="markdown-body">${parseMarkdown(subtopic.guide)}</div>`;

    // Load Summary tab contents
    const summaryPanel = document.getElementById("panel-summary");
    summaryPanel.innerHTML = `
      <div class="summary-grid">
        <div class="summary-card">
          <h4>Key Concept Summary</h4>
          <ul class="summary-list">
            ${subtopic.summary.trim().split("\n").map(line => {
              if (line.startsWith("*")) line = line.substring(1).trim();
              if (line.startsWith("-")) line = line.substring(1).trim();
              return `<li>${line}</li>`;
            }).join("")}
          </ul>
        </div>
      </div>
    `;

    // Load Industrial Review contents
    const reviewPanel = document.getElementById("panel-review");
    // Parse review alerts vs text
    let reviewHTML = "";
    const lines = subtopic.industrialReview.trim().split("\n");
    let currentAlert = null;
    let textBuffer = [];

    for (let line of lines) {
      line = line.trim();
      if (line.startsWith("### Safety Alert:") || line.startsWith("### High-Risk Alert:") || line.startsWith("### Critical Bug Warning:")) {
        // Close preceding text
        if (textBuffer.length > 0) {
          reviewHTML += `<div class="review-card">${parseMarkdown(textBuffer.join("\n"))}</div>`;
          textBuffer = [];
        }
        currentAlert = {
          title: line.replace("### ", ""),
          content: []
        };
      } else if (currentAlert) {
        if (line === "" || line.startsWith("###")) {
          // close alert
          reviewHTML += `
            <div class="alert-box">
              <div class="alert-title">
                <span>&#9888;</span> ${currentAlert.title}
              </div>
              <div class="alert-content">
                ${parseMarkdown(currentAlert.content.join("\n"))}
              </div>
            </div>
          `;
          currentAlert = null;
          if (line.startsWith("###")) {
            textBuffer.push(line);
          }
        } else {
          currentAlert.content.push(line);
        }
      } else {
        textBuffer.push(line);
      }
    }
    // flush final items
    if (currentAlert) {
      reviewHTML += `
        <div class="alert-box">
          <div class="alert-title">
            <span>&#9888;</span> ${currentAlert.title}
          </div>
          <div class="alert-content">
            ${parseMarkdown(currentAlert.content.join("\n"))}
          </div>
        </div>
      `;
    }
    if (textBuffer.length > 0) {
      reviewHTML += `<div class="review-card">${parseMarkdown(textBuffer.join("\n"))}</div>`;
    }

    reviewPanel.innerHTML = reviewHTML;

    // Load Compiler template
    const editor = document.getElementById("editor-textarea");
    editor.value = subtopic.template;
    
    // Clear terminal console outputs
    clearTerminal();
    updateMemoryVisualizer({ stack: [], heap: [] });
    
    // Update lines counting in editor
    updateEditorLineNumbers();
  }

  // Synchronize Dropdown changes
  document.getElementById("subtopic-status-select").addEventListener("change", (e) => {
    const key = `${activeModuleId}.${activeSubtopicId}`;
    subtopicStates[key] = e.target.value;
    saveProgressState();
    renderCurriculumSidebar();
  });

  // Tab Toggling logic
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach(t => t.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
      
      btn.classList.add("active");
      const targetPanel = document.getElementById(`panel-${btn.getAttribute("data-tab")}`);
      if (targetPanel) targetPanel.classList.add("active");
    });
  });

  // Line numbering for compiler textarea
  const editorArea = document.getElementById("editor-textarea");
  editorArea.addEventListener("input", updateEditorLineNumbers);
  editorArea.addEventListener("scroll", () => {
    const lines = document.getElementById("editor-line-numbers");
    lines.scrollTop = editorArea.scrollTop;
  });

  // Tab press insertion inside compiler editor
  editorArea.addEventListener("keydown", (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const start = editorArea.selectionStart;
      const end = editorArea.selectionEnd;
      editorArea.value = editorArea.value.substring(0, start) + "    " + editorArea.value.substring(end);
      editorArea.selectionStart = editorArea.selectionEnd = start + 4;
      updateEditorLineNumbers();
    }
  });

  function updateEditorLineNumbers() {
    const linesContainer = document.getElementById("editor-line-numbers");
    const lineCount = editorArea.value.split("\n").length;
    let linesHTML = "";
    for (let i = 1; i <= lineCount; i++) {
      linesHTML += `${i}<br>`;
    }
    linesContainer.innerHTML = linesHTML;
  }

  // Compiler execution actions
  document.getElementById("btn-compile-run").addEventListener("click", () => {
    const code = editorArea.value;
    const inputs = document.getElementById("compiler-inputs").value;
    
    clearTerminal();
    appendTerminal("Compiling main.c...\nExecutable created successfully.\n\n=== Running Execution Output ===\n");
    
    const result = interpreter.run(code, inputs);

    if (result.errors.length > 0) {
      const term = document.getElementById("terminal-screen");
      term.classList.add("error-state");
      result.errors.forEach(err => {
        appendTerminal(`[ERROR] ${err}\n`);
      });
    }

    if (result.stdout) {
      appendTerminal(result.stdout);
    }

    if (result.warnings.length > 0) {
      appendTerminal("\n=== Compile Warnings & Industrial review ===\n");
      result.warnings.forEach(warn => {
        appendTerminal(`[WARNING] ${warn}\n`);
      });
    }

    appendTerminal("\n==================================\nProcess returned 0 (0x0)\n");

    // Render memory stack/heap visuals
    updateMemoryVisualizer(result.memoryLayout);
  });

  document.getElementById("btn-clear-console").addEventListener("click", () => {
    clearTerminal();
    updateMemoryVisualizer({ stack: [], heap: [] });
  });

  function clearTerminal() {
    const term = document.getElementById("terminal-screen");
    term.textContent = "";
    term.classList.remove("error-state");
  }

  function appendTerminal(text) {
    const term = document.getElementById("terminal-screen");
    term.textContent += text;
    term.scrollTop = term.scrollHeight;
  }

  // Update visual block map of virtual memory
  function updateMemoryVisualizer(layout) {
    const stackContainer = document.getElementById("memory-stack-cells");
    const heapContainer = document.getElementById("memory-heap-cells");

    stackContainer.innerHTML = "";
    heapContainer.innerHTML = "";

    if (!layout.stack || layout.stack.length === 0) {
      stackContainer.innerHTML = `<div style="font-size:0.75rem; color:var(--text-dark);">Stack empty. Compile code to allocate local scopes.</div>`;
    } else {
      layout.stack.forEach(item => {
        stackContainer.innerHTML += `
          <div class="memory-cell">
            <span class="addr">${item.address}</span>
            <span class="name">${item.name} (${item.type})</span>
            <span class="val">${item.value}</span>
          </div>
        `;
      });
    }

    if (!layout.heap || layout.heap.length === 0) {
      heapContainer.innerHTML = `<div style="font-size:0.75rem; color:var(--text-dark);">Heap empty. Request memory via malloc/calloc.</div>`;
    } else {
      layout.heap.forEach(item => {
        heapContainer.innerHTML += `
          <div class="memory-cell" style="border-color: ${item.freed ? 'rgba(255,255,255,0.03)' : 'var(--color-secondary-glow)'}">
            <span class="addr">${item.address}</span>
            <span class="name">Block [${item.size}b]</span>
            <span class="val" style="color: ${item.freed ? 'var(--text-dark)' : 'var(--color-secondary)'}">
              ${item.freed ? 'Freed' : 'Active'}
            </span>
          </div>
        `;
      });
    }
  }

  // Pomodoro AudioContext Alert sound generator
  function playAlertBeep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime); // Standard high frequency beep
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      osc.start();
      osc.stop(ctx.currentTime + 0.3); // 300ms beep duration
    } catch (e) {
      console.warn("AudioContext failed to trigger standard buzzer beep sound: ", e);
    }
  }

  // Pomodoro Timer Mechanics
  function startTimer() {
    if (timerInterval) return;
    timerActive = true;
    timerInterval = setInterval(() => {
      if (timerSeconds === 0) {
        if (timerMinutes === 0) {
          // Timer finished
          timerFinishedTrigger();
          return;
        }
        timerMinutes--;
        timerSeconds = 59;
      } else {
        timerSeconds--;
      }

      // Log focus statistics only when active studying
      if (timerMode === "Work" && timerSeconds % 60 === 0) {
        stats.focusMinutes++;
        saveProgressState();
      }

      updateTimerUI();
    }, 1000);

    const playBtn = document.getElementById("pomo-play-btn");
    playBtn.innerHTML = "&#10074;&#10074;"; // pause character
    playBtn.classList.add("active");
  }

  function pauseTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
      timerActive = false;
    }
    const playBtn = document.getElementById("pomo-play-btn");
    playBtn.innerHTML = "&#9658;"; // play character
    playBtn.classList.remove("active");
  }

  function resetTimer() {
    pauseTimer();
    timerMinutes = POMO_CONFIG[timerMode];
    timerSeconds = 0;
    updateTimerUI();
  }

  function timerFinishedTrigger() {
    pauseTimer();
    playAlertBeep();

    if (timerMode === "Work") {
      stats.pomodorosCompleted++;
      alert("Great job! Focus session completed. Take a break!");
      timerMode = "Short Break";
    } else {
      alert("Break completed! Ready to study C again?");
      timerMode = "Work";
    }

    saveProgressState();
    timerMinutes = POMO_CONFIG[timerMode];
    timerSeconds = 0;
    
    // Update labels and classes
    const label = document.getElementById("pomodoro-mode-label");
    label.textContent = timerMode;
    label.style.color = timerMode === "Work" ? "var(--color-secondary)" : "var(--color-success)";

    updateTimerUI();
  }

  function updateTimerUI() {
    // Format minutes/seconds text
    const displayM = timerMinutes < 10 ? `0${timerMinutes}` : timerMinutes;
    const displayS = timerSeconds < 10 ? `0${timerSeconds}` : timerSeconds;
    document.getElementById("pomodoro-clock-text").textContent = `${displayM}:${displayS}`;

    // SVG dash offset progress calculation
    const circle = document.querySelector(".pomodoro-ring-wrapper .bar");
    const radius = 26;
    const circumference = 2 * Math.PI * radius;
    circle.style.strokeDasharray = `${circumference} ${circumference}`;

    const totalSecs = POMO_CONFIG[timerMode] * 60;
    const elapsedSecs = totalSecs - (timerMinutes * 60 + timerSeconds);
    const offset = circumference - (elapsedSecs / totalSecs) * circumference;
    circle.style.strokeDashoffset = offset;
  }

  // Bind Pomodoro Controls
  document.getElementById("pomo-play-btn").addEventListener("click", () => {
    if (timerActive) {
      pauseTimer();
    } else {
      startTimer();
    }
  });

  document.getElementById("pomo-reset-btn").addEventListener("click", resetTimer);

  // Switch modes manually on double click of badge label
  document.getElementById("pomodoro-mode-label").addEventListener("click", () => {
    if (timerInterval) return; // ignore if running
    timerMode = timerMode === "Work" ? "Short Break" : (timerMode === "Short Break" ? "Long Break" : "Work");
    document.getElementById("pomodoro-mode-label").textContent = timerMode;
    document.getElementById("pomodoro-mode-label").style.color = 
      timerMode === "Work" ? "var(--color-secondary)" : (timerMode === "Short Break" ? "var(--color-success)" : "var(--color-primary)");
    resetTimer();
  });

  // App bootstrapping
  loadProgressState();
  renderCurriculumSidebar();
  selectSubtopic("intro", "structure");
  resetTimer();
});
