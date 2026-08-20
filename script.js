/* ==========================================================================
   Interactive Recipe Card - JavaScript Controller
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

  // ------------------------------------------------------------------------
  // 1. DOM Elements Selection
  // ------------------------------------------------------------------------
  // Theme & Global Actions
  const htmlElement = document.documentElement;
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  const printBtn = document.getElementById('print-btn');

  // Servings Scaler
  const servingsCountEl = document.getElementById('servings-count');
  const servingsDecBtn = document.getElementById('servings-dec');
  const servingsIncBtn = document.getElementById('servings-inc');
  const qtyElements = document.querySelectorAll('.qty');
  const BASE_SERVINGS = 4;
  let currentServings = 4;

  // Toggles & Sections
  const toggleIngredientsBtn = document.getElementById('toggle-ingredients-btn');
  const toggleStepsBtn = document.getElementById('toggle-steps-btn');
  const ingredientsContainer = document.getElementById('ingredients-container');
  const stepsContainer = document.getElementById('steps-container');

  // Ingredients Checkbox Tracker
  const ingredientCheckboxes = document.querySelectorAll('.ingredient-checkbox');
  const checkedCountEl = document.getElementById('checked-count');
  const totalIngredientsEl = document.getElementById('total-ingredients');

  // Start Cooking & Step Guided Mode
  const startCookingBtn = document.getElementById('start-cooking-btn');
  const startCookingText = document.getElementById('start-cooking-text');
  const stepNavBar = document.getElementById('step-nav-bar');
  const prevStepBtn = document.getElementById('prev-step-btn');
  const nextStepBtn = document.getElementById('next-step-btn');
  const activeStepIndicator = document.getElementById('active-step-indicator');
  const stepItems = document.querySelectorAll('.step-item');
  const markStepBtns = document.querySelectorAll('.mark-step-btn');
  const TOTAL_STEPS = stepItems.length;

  // Progress Bar
  const progressFill = document.getElementById('progress-fill');
  const progressText = document.getElementById('progress-text');

  // Timer Elements
  const timerDisplay = document.getElementById('timer-display');
  const timerStartBtn = document.getElementById('timer-start-btn');
  const timerPauseBtn = document.getElementById('timer-pause-btn');
  const timerResetBtn = document.getElementById('timer-reset-btn');
  const timerStatus = document.getElementById('timer-status');
  
  const DEFAULT_TIMER_SECONDS = 12 * 60; // 12 minutes
  let remainingSeconds = DEFAULT_TIMER_SECONDS;
  let timerInterval = null;
  let isTimerRunning = false;

  let activeStepIndex = -1; // -1 means cooking mode not yet started

  // ------------------------------------------------------------------------
  // 2. Dark/Light Theme Switching
  // ------------------------------------------------------------------------
  const savedTheme = localStorage.getItem('recipe-card-theme') || 'dark';
  htmlElement.setAttribute('data-theme', savedTheme);

  themeToggleBtn.addEventListener('click', () => {
    const currentTheme = htmlElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    htmlElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('recipe-card-theme', newTheme);
  });

  // ------------------------------------------------------------------------
  // 3. Print Functionality
  // ------------------------------------------------------------------------
  if (printBtn) {
    printBtn.addEventListener('click', () => {
      window.print();
    });
  }

  // ------------------------------------------------------------------------
  // 4. Dynamic Servings Scaling
  // ------------------------------------------------------------------------
  function updateServings(newServings) {
    if (newServings < 1 || newServings > 20) return;
    currentServings = newServings;
    servingsCountEl.textContent = currentServings;

    const multiplier = currentServings / BASE_SERVINGS;

    qtyElements.forEach(el => {
      const baseVal = parseFloat(el.getAttribute('data-base'));
      if (!isNaN(baseVal)) {
        let scaledVal = baseVal * multiplier;
        // Format cleanly: max 1 decimal place if needed
        if (scaledVal % 1 !== 0) {
          scaledVal = Math.round(scaledVal * 10) / 10;
        }
        el.textContent = scaledVal;
      }
    });
  }

  servingsDecBtn.addEventListener('click', () => updateServings(currentServings - 1));
  servingsIncBtn.addEventListener('click', () => updateServings(currentServings + 1));

  // ------------------------------------------------------------------------
  // 5. Section Collapsible Visibility Toggles
  // ------------------------------------------------------------------------
  function toggleSection(btn, container, defaultText, hideText) {
    const isCollapsed = container.classList.contains('collapsed');
    const btnTextSpan = btn.querySelector('.btn-text');

    if (isCollapsed) {
      container.classList.remove('collapsed');
      btnTextSpan.textContent = hideText;
      btn.setAttribute('data-state', 'visible');
    } else {
      container.classList.add('collapsed');
      btnTextSpan.textContent = defaultText;
      btn.setAttribute('data-state', 'hidden');
    }
  }

  toggleIngredientsBtn.addEventListener('click', () => {
    toggleSection(toggleIngredientsBtn, ingredientsContainer, 'Show Ingredients', 'Hide Ingredients');
  });

  toggleStepsBtn.addEventListener('click', () => {
    toggleSection(toggleStepsBtn, stepsContainer, 'Show Steps', 'Hide Steps');
  });

  // ------------------------------------------------------------------------
  // 6. Ingredients Checklist Tracker
  // ------------------------------------------------------------------------
  if (totalIngredientsEl) {
    totalIngredientsEl.textContent = ingredientCheckboxes.length;
  }

  function updateIngredientProgress() {
    const checked = document.querySelectorAll('.ingredient-checkbox:checked').length;
    checkedCountEl.textContent = checked;
  }

  ingredientCheckboxes.forEach(checkbox => {
    checkbox.addEventListener('change', updateIngredientProgress);
  });

  // ------------------------------------------------------------------------
  // 7. Guided Step-by-Step Cooking Mode & Active Step Highlighting
  // ------------------------------------------------------------------------
  function setActiveStep(index) {
    if (index < 0 || index >= TOTAL_STEPS) return;

    activeStepIndex = index;
    stepNavBar.style.display = 'flex';

    // Update active step highlight and completed states
    stepItems.forEach((item, i) => {
      if (i === activeStepIndex) {
        item.classList.add('active-step');
        item.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } else {
        item.classList.remove('active-step');
      }
    });

    // Update Nav Bar Indicators
    activeStepIndicator.textContent = `Step ${activeStepIndex + 1} of ${TOTAL_STEPS}`;
    prevStepBtn.disabled = activeStepIndex === 0;
    nextStepBtn.textContent = activeStepIndex === TOTAL_STEPS - 1 ? 'Finish Cooking 🎉' : 'Next Step →';

    updateProgressBar();
  }

  startCookingBtn.addEventListener('click', () => {
    // Expand steps section if collapsed
    if (stepsContainer.classList.contains('collapsed')) {
      toggleSection(toggleStepsBtn, stepsContainer, 'Show Steps', 'Hide Steps');
    }

    // Set first step active
    setActiveStep(0);
    startCookingText.textContent = 'Cooking Mode Active';
    startCookingBtn.classList.remove('btn-glow');

    // Auto-start cooking countdown timer if not already running
    if (!isTimerRunning) {
      startTimer();
    }
  });

  prevStepBtn.addEventListener('click', () => {
    if (activeStepIndex > 0) {
      setActiveStep(activeStepIndex - 1);
    }
  });

  nextStepBtn.addEventListener('click', () => {
    if (activeStepIndex < TOTAL_STEPS - 1) {
      // Mark current step completed when pressing Next
      markStepCompleted(activeStepIndex);
      setActiveStep(activeStepIndex + 1);
    } else if (activeStepIndex === TOTAL_STEPS - 1) {
      markStepCompleted(activeStepIndex);
      activeStepIndicator.textContent = 'All Steps Completed! 🎉';
      nextStepBtn.disabled = true;
      updateProgressBar();
    }
  });

  function markStepCompleted(index) {
    if (index >= 0 && index < TOTAL_STEPS) {
      const stepItem = stepItems[index];
      stepItem.classList.add('step-completed');
      const markBtn = stepItem.querySelector('.mark-step-btn');
      if (markBtn) {
        markBtn.textContent = '✓ Completed';
        markBtn.classList.remove('btn-outline');
        markBtn.classList.add('btn-accent');
      }
    }
  }

  markStepBtns.forEach((btn, index) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      markStepCompleted(index);
      updateProgressBar();
    });
  });

  // ------------------------------------------------------------------------
  // 8. Animated Cooking Progress Bar
  // ------------------------------------------------------------------------
  function updateProgressBar() {
    const completedCount = document.querySelectorAll('.step-item.step-completed').length;
    const percentage = Math.round((completedCount / TOTAL_STEPS) * 100);

    progressFill.style.width = `${percentage}%`;
    progressText.textContent = `${percentage}% Complete (${completedCount} of ${TOTAL_STEPS} Steps)`;
  }

  // ------------------------------------------------------------------------
  // 9. Interactive Countdown Cooking Timer (Bonus Feature)
  // ------------------------------------------------------------------------
  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function updateTimerDisplay() {
    timerDisplay.textContent = formatTime(remainingSeconds);
  }

  function startTimer() {
    if (isTimerRunning) return;
    isTimerRunning = true;
    timerStartBtn.disabled = true;
    timerPauseBtn.disabled = false;
    timerStatus.textContent = 'Bake timer counting down...';

    timerInterval = setInterval(() => {
      if (remainingSeconds > 0) {
        remainingSeconds--;
        updateTimerDisplay();
      } else {
        clearInterval(timerInterval);
        isTimerRunning = false;
        timerStatus.textContent = '⏰ Time is up! Remove cakes from oven!';
        timerDisplay.style.color = 'var(--secondary-accent)';
        timerStartBtn.disabled = false;
        timerPauseBtn.disabled = true;
      }
    }, 1000);
  }

  function pauseTimer() {
    if (!isTimerRunning) return;
    clearInterval(timerInterval);
    isTimerRunning = false;
    timerStartBtn.disabled = false;
    timerPauseBtn.disabled = true;
    timerStatus.textContent = 'Timer paused';
  }

  function resetTimer() {
    clearInterval(timerInterval);
    isTimerRunning = false;
    remainingSeconds = DEFAULT_TIMER_SECONDS;
    updateTimerDisplay();
    timerDisplay.style.color = 'var(--primary-accent)';
    timerStartBtn.disabled = false;
    timerPauseBtn.disabled = true;
    timerStatus.textContent = '12-minute countdown timer ready';
  }

  timerStartBtn.addEventListener('click', startTimer);
  timerPauseBtn.addEventListener('click', pauseTimer);
  timerResetBtn.addEventListener('click', resetTimer);

  // Initialize display
  updateTimerDisplay();
  updateIngredientProgress();
  updateProgressBar();

});
