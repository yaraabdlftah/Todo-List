"use strict";

const STORAGE_KEY = "taskflow-pro-tasks";
let tasks = [];
let searchQuery = "";
let activeTodayFilter = "all";
let searchDebounceTimer = null;

// Create the initial dataset for the app when no saved tasks exist yet.
function createDefaultTasks() {
  return [
    {
      id: "task-1",
      title: "Finalize Q4 Marketing Presentation",
      description: "Prepare the final deck for the leadership review.",
      priority: "high",
      dueDate: "2026-08-03",
      completed: false,
      group: "recent"
    },
    {
      id: "task-2",
      title: "Research Competitor Pricing",
      description: "Summarize the latest pricing trends and feature gaps.",
      priority: "medium",
      dueDate: "2026-07-25",
      completed: false,
      group: "recent"
    },
    {
      id: "task-3",
      title: "Draft Team Meeting Agenda",
      description: "Outline the talking points and action items.",
      priority: "low",
      dueDate: "2026-08-01",
      completed: true,
      group: "recent"
    },
    {
      id: "task-4",
      title: "Sync with Design Team",
      description: "Share the latest UI review notes.",
      priority: "medium",
      dueDate: "2026-08-01",
      completed: false,
      group: "recent"
    },
    {
      id: "task-5",
      title: "Finalize Q3 Marketing Strategy",
      description: "Review the plan and send the updated summary.",
      priority: "high",
      dueDate: "2026-08-01",
      completed: false,
      group: "today"
    },
    {
      id: "task-6",
      title: "Client Sync - Project Aurora",
      description: "Discuss the next milestone with the client.",
      priority: "medium",
      dueDate: "2026-08-01",
      completed: false,
      group: "today"
    },
    {
      id: "task-7",
      title: "Weekly Design Review",
      description: "Review the latest interface refinements.",
      priority: "low",
      dueDate: "2026-08-02",
      completed: false,
      group: "upcoming"
    },
    {
      id: "task-8",
      title: "Research: AI Tools Integration",
      description: "Compile a shortlist of tools to compare.",
      priority: "medium",
      dueDate: "2026-08-03",
      completed: false,
      group: "upcoming"
    }
  ];
}

function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseTaskDueDate(dueDate) {
  if (!dueDate) {
    return null;
  }

  const [year, month, day] = String(dueDate).split("-").map(Number);
  if (!year || !month || !day) {
    return null;
  }

  const parsedDate = new Date(year, month - 1, day);
  if (Number.isNaN(parsedDate.getTime())) {
    return null;
  }

  return parsedDate;
}

function getTaskDateCategory(task) {
  const parsedDate = parseTaskDueDate(task?.dueDate);
  if (!parsedDate) {
    return task?.group || "recent";
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const sameDay = parsedDate.getTime() === today.getTime();
  if (sameDay) {
    return "today";
  }

  return parsedDate < today ? "past" : "upcoming";
}

function normalizeTask(task, fallbackGroup = getDefaultGroup()) {
  return {
    ...task,
    title: task?.title || "",
    description: task?.description || "",
    priority: task?.priority || "medium",
    dueDate: task?.dueDate || getLocalDateString(),
    completed: Boolean(task?.completed),
    group: typeof task?.group === "string" && task.group ? task.group : fallbackGroup
  };
}

// Load tasks from localStorage and seed defaults the first time.
function loadTasks() {
  try {
    const savedTasks = window.localStorage.getItem(STORAGE_KEY);
    if (!savedTasks) {
      const initialTasks = createDefaultTasks();
      saveTasks(initialTasks);
      return initialTasks;
    }

    const parsedTasks = JSON.parse(savedTasks);
    const taskList = Array.isArray(parsedTasks) ? parsedTasks : [];
    return taskList.map((task) => normalizeTask(task));
  } catch (error) {
    console.warn("Unable to parse saved tasks. Resetting to defaults.", error);
    const initialTasks = createDefaultTasks();
    saveTasks(initialTasks);
    return initialTasks;
  }
}

// Save the current in-memory tasks array back to localStorage.
function saveTasks(taskList = tasks) {
  tasks = (taskList || []).map((task) => normalizeTask(task));
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function getCurrentPageName() {
  return window.location.pathname.split("/").pop() || "index.html";
}

function getPriorityLabel(priority) {
  return (priority || "medium").charAt(0).toUpperCase() + (priority || "medium").slice(1);
}

function getTaskStatus(task) {
  return task?.completed ? "completed" : "pending";
}

function getTaskStats(taskList = tasks) {
  const total = taskList.length;
  const completed = taskList.filter((task) => task.completed).length;
  const pending = total - completed;
  const overdue = taskList.filter((task) => isTaskOverdue(task)).length;

  return { total, completed, pending, overdue };
}

function getTaskById(taskId) {
  return tasks.find((task) => task.id === taskId);
}

function getNextTaskId() {
  const existingIds = tasks.map((task) => Number((task.id || "").replace(/\D/g, "")) || 0);
  const nextId = Math.max(0, ...existingIds) + 1;
  return `task-${nextId}`;
}

function formatDueDate(dueDate) {
  if (!dueDate) {
    return "Due Today";
  }

  const parsedDate = parseTaskDueDate(dueDate);
  if (!parsedDate) {
    return "Due Today";
  }

  return `Due ${parsedDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
}

function isTaskOverdue(task) {
  if (!task?.dueDate || task.completed) {
    return false;
  }

  const dueDate = parseTaskDueDate(task.dueDate);
  if (!dueDate) {
    return false;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return dueDate < today;
}

function getDefaultGroup() {
  const currentPage = getCurrentPageName();
  if (currentPage === "today.html") {
    return "today";
  }

  if (currentPage === "upcoming.html") {
    return "upcoming";
  }

  return "recent";
}

function setActivePriority(buttons, selectedValue) {
  buttons.forEach((button) => {
    const isActive = button.dataset.priority === selectedValue;
    button.classList.toggle("task-form__priority-button--active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function handlePrioritySelection(event) {
  const button = event.target.closest(".task-form__priority-button");
  if (!button) return;

  const form = button.closest(".task-form");
  if (!form) return;

  const hiddenInput = form.querySelector("#task-priority");
  const priorityButtons = form.querySelectorAll(".task-form__priority-button");

  if (hiddenInput) {
    hiddenInput.value = button.dataset.priority;
  }

  setActivePriority(priorityButtons, button.dataset.priority);
}

function resetTaskForm(form) {
  if (!form) return;

  form.reset();
  const hiddenInput = form.querySelector("#task-priority");
  if (hiddenInput) {
    hiddenInput.value = "medium";
  }

  const dueDateInput = form.querySelector("#task-due-date");
  if (dueDateInput) {
    dueDateInput.value = getLocalDateString();
  }

  const priorityButtons = form.querySelectorAll(".task-form__priority-button");
  setActivePriority(priorityButtons, "medium");

  const submitButton = form.querySelector(".task-form__submit");
  if (submitButton) {
    submitButton.textContent = "Create Task";
  }

  form.dataset.editingTaskId = "";
}

function buildTaskCardMarkup(task, containerType) {
  const compactClass = containerType === "today" ? "task-item--compact" : "";
  const completedClass = task.completed ? "task-item--completed" : "";
  const completedTextClass = task.completed ? "task-item__date task-item__date--completed" : "task-item__date";
  const status = getTaskStatus(task);
  const overdue = isTaskOverdue(task);
  const dueLabel = task.completed ? "Completed" : overdue ? "Overdue" : formatDueDate(task.dueDate);
  const ariaLabel = task.completed ? `Mark ${task.title} as pending` : `Mark ${task.title} as complete`;
  const priorityLabel = getPriorityLabel(task.priority);

  return `
    <li class="task-item ${compactClass} ${completedClass}" data-status="${status}" data-priority="${task.priority}" data-group="${task.group}" data-task-id="${task.id}">
      <div class="task-item__main">
        <button class="task-item__checkbox" type="button" aria-label="${ariaLabel}" aria-pressed="${task.completed}">
          <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
            <path d="m9.55 17.55-4.6-4.6 1.41-1.41 3.19 3.19 8.09-8.09 1.41 1.41-9.5 9.5Z" />
          </svg>
        </button>
        <button class="task-item__title task-item__title--clickable" type="button" data-task-title="${task.title}">
          ${task.title}
        </button>
      </div>
      <div class="task-item__meta">
        <div class="task-item__actions">
          <button class="task-item__action task-item__action--edit" type="button" aria-label="Edit ${task.title}">
            <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
              <path d="M3 17.25V21h3.75L17.81 8.94l-3.75-3.75L3 17.25Zm18.61-10.76a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83Z" />
            </svg>
          </button>
          <button class="task-item__action task-item__action--delete" type="button" aria-label="Delete ${task.title}">
            <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
              <path d="M9 3h6a1 1 0 0 1 1 1v1h4v2H4V5h4V4a1 1 0 0 1 1-1Zm-2 6h2v10H7V9Zm8 0h2v10h-2V9Z" />
            </svg>
          </button>
        </div>
        <span class="badge badge--${task.priority}">${priorityLabel}</span>
        <span class="${completedTextClass}">
          <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
            <path d="M7 2h2v2h6V2h2v2h3v18H4V4h3V2Zm11 8H6v10h12V10Z" />
          </svg>
          ${dueLabel}
        </span>
      </div>
    </li>
  `;
}

function getTaskMatchesSearch(task, query) {
  if (!query) {
    return true;
  }

  const haystack = `${task.title} ${task.description || ""}`.toLowerCase();
  return haystack.includes(query);
}

function matchesTaskFilter(task, group, isRecentList, query) {
  const taskCategory = getTaskDateCategory(task);
  const isOverdueTask = !task.completed && taskCategory === "past";
  const matchesGroup = isRecentList
    ? task.group === "recent" || task.group === "dashboard" || !task.group
    : !group
      ? true
      : group === "overdue"
        ? isOverdueTask
        : taskCategory === group || task.group === group;

  const matchesTab = !group || activeTodayFilter === "all" || (activeTodayFilter === "today" && taskCategory === "today") || (activeTodayFilter === "important" && task.priority === "high");
  const matchesSearch = getTaskMatchesSearch(task, query);

  return matchesGroup && matchesTab && matchesSearch;
}

function getFilteredTasksForList(list) {
  const group = list.dataset.listGroup || "";
  const isRecentList = list.classList.contains("recent-tasks__list");
  const query = searchQuery.trim().toLowerCase();

  return tasks.filter((task) => matchesTaskFilter(task, group, isRecentList, query));
}

function renderTasksIntoList(list, containerType, visibleTasks) {
  if (!list) return;

  list.innerHTML = "";

  if (!visibleTasks.length) {
    const query = searchQuery.trim();
    const emptyMessage = query ? `No tasks found for "${query}"` : "No tasks found";
    list.insertAdjacentHTML("beforeend", `<li class="task-list__empty">${emptyMessage}</li>`);
    return;
  }

  visibleTasks.forEach((task) => {
    list.insertAdjacentHTML("beforeend", buildTaskCardMarkup(task, containerType));
  });
}

function renderTasks() {
  const recentList = document.querySelector(".recent-tasks__list");
  if (recentList) {
    const visibleTasks = getFilteredTasksForList(recentList);
    renderTasksIntoList(recentList, "dashboard", visibleTasks);
  }

  const sectionLists = document.querySelectorAll(".task-section__list");
  sectionLists.forEach((list) => {
    const visibleTasks = getFilteredTasksForList(list);
    renderTasksIntoList(list, "today", visibleTasks);
  });

  updateStats();
  updateTaskSectionCounts();
}

function updateStats() {
  const stats = getTaskStats(tasks);

  const totalCard = document.querySelector('.stats-card[aria-label="Total Tasks"] .stats-card__value');
  const completedCard = document.querySelector('.stats-card[aria-label="Completed"] .stats-card__value');
  const pendingCard = document.querySelector('.stats-card[aria-label="Pending"] .stats-card__value');
  const overdueCard = document.querySelector('.stats-card[aria-label="Overdue"] .stats-card__value');

  if (totalCard) totalCard.textContent = stats.total;
  if (completedCard) completedCard.textContent = stats.completed;
  if (pendingCard) pendingCard.textContent = stats.pending;
  if (overdueCard) overdueCard.textContent = stats.overdue;

  updateProductivityRing(stats.total, stats.completed);
}

function updateProductivityRing(total = tasks.length, completed = tasks.filter((task) => task.completed).length) {
  const ring = document.querySelector(".progress-ring");
  const valueElement = document.querySelector(".progress-ring__value");
  const labelElement = document.querySelector(".progress-ring__label");
  const progressCircle = document.querySelector(".progress-ring__progress");

  const percentage = total ? Math.round((completed / total) * 100) : 0;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (percentage / 100) * circumference;

  if (valueElement) {
    valueElement.textContent = `${percentage}%`;
  }

  if (labelElement) {
    labelElement.textContent = percentage >= 100 ? "Goal reached" : "Target met";
  }

  if (ring) {
    ring.setAttribute("aria-label", `${percentage} percent productivity target met`);
  }

  if (progressCircle) {
    progressCircle.style.strokeDasharray = `${circumference}`;
    progressCircle.style.strokeDashoffset = `${dashOffset}`;
  }
}

function updateTaskSectionCounts() {
  const taskSections = document.querySelectorAll(".task-section");
  taskSections.forEach((section) => {
    const countBadge = section.querySelector(".task-section__count");
    const taskList = section.querySelector(".task-section__list");
    const visibleCount = taskList ? taskList.querySelectorAll(".task-item").length : 0;

    if (countBadge) {
      countBadge.textContent = visibleCount;
    }
  });
}

function toggleTaskCompletion(taskItem) {
  if (!taskItem) return;

  const taskId = taskItem.dataset.taskId;
  const task = getTaskById(taskId);
  if (!task) return;

  task.completed = !task.completed;
  saveTasks(tasks);
  renderTasks();
}

function populateTaskForm(taskItem) {
  const form = document.querySelector("#create-task-form");
  if (!form || !taskItem) return;

  const titleInput = form.querySelector("#task-title");
  const descriptionInput = form.querySelector("#task-description");
  const dueDateInput = form.querySelector("#task-due-date");
  const hiddenInput = form.querySelector("#task-priority");
  const priorityButtons = form.querySelectorAll(".task-form__priority-button");
  const submitButton = form.querySelector(".task-form__submit");

  if (!titleInput || !descriptionInput || !hiddenInput) return;

  const taskId = taskItem.dataset.taskId;
  const task = getTaskById(taskId);
  if (!task) return;

  titleInput.value = task.title;
  descriptionInput.value = task.description || "";
  if (dueDateInput) {
    dueDateInput.value = task.dueDate || getLocalDateString();
  }
  hiddenInput.value = task.priority || "medium";
  setActivePriority(priorityButtons, task.priority || "medium");

  if (submitButton) {
    submitButton.textContent = "Update Task";
  }

  form.dataset.editingTaskId = task.id;
  form.scrollIntoView({ behavior: "smooth", block: "start" });
  titleInput.focus();
  titleInput.select();
}

function removeTaskCard(taskItem) {
  const taskId = taskItem?.dataset.taskId;
  if (!taskId) return;

  const task = getTaskById(taskId);
  if (!task) return;

  const shouldDelete = window.confirm(`Delete "${task.title}"?`);
  if (!shouldDelete) return;

  const nextTasks = tasks.filter((item) => item.id !== taskId);
  saveTasks(nextTasks);
  renderTasks();
}

function createTaskDetailsModal() {
  if (document.querySelector(".task-modal")) {
    return;
  }

  const modal = document.createElement("div");
  modal.className = "task-modal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "task-modal-title");
  modal.hidden = true;

  modal.innerHTML = `
    <div class="task-modal__overlay" data-close-modal></div>
    <div class="task-modal__card">
      <button class="task-modal__close" type="button" aria-label="Close task details" data-close-modal>
        <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
          <path d="M18.3 5.71 12 12l6.3 6.29-1.41 1.42L10.59 13.4 4.3 19.71 2.89 18.3 9.18 12 2.89 5.71 4.3 4.3 10.59 10.6l6.3-6.3 1.41 1.41Z" />
        </svg>
      </button>
      <span class="badge badge--medium task-modal__badge" data-modal-badge></span>
      <h3 class="task-modal__title" id="task-modal-title"></h3>
      <p class="task-modal__description"></p>
      <div class="task-modal__meta">
        <span class="task-modal__due" data-modal-due></span>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  modal.querySelectorAll("[data-close-modal]").forEach((element) => {
    element.addEventListener("click", closeTaskDetailsModal);
  });
}

// Open the shared task-details modal with the selected task's full data.
function openTaskDetailsModal(taskItem) {
  const modal = document.querySelector(".task-modal");
  if (!modal || !taskItem) return;

  const taskId = taskItem.dataset.taskId;
  const task = getTaskById(taskId);
  if (!task) return;

  const titleElement = modal.querySelector("#task-modal-title");
  const descriptionElement = modal.querySelector(".task-modal__description");
  const badgeElement = modal.querySelector("[data-modal-badge]");
  const dueElement = modal.querySelector("[data-modal-due]");

  if (titleElement) {
    titleElement.textContent = task.title;
  }

  if (descriptionElement) {
    descriptionElement.textContent = task.description?.trim() || "No description added";
  }

  if (badgeElement) {
    badgeElement.className = `badge badge--${task.priority} task-modal__badge`;
    badgeElement.textContent = task.priority.charAt(0).toUpperCase() + task.priority.slice(1);
  }

  if (dueElement) {
    dueElement.innerHTML = `
      <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
        <path d="M7 2h2v2h6V2h2v2h3v18H4V4h3V2Zm11 8H6v10h12V10Z" />
      </svg>
      ${task.completed ? "Completed" : formatDueDate(task.dueDate)}
    `;
  }

  modal.hidden = false;
  modal.classList.add("task-modal--open");
  document.body.classList.add("modal-open");
}

// Close the task-details modal with a simple fade/scale reset.
function closeTaskDetailsModal() {
  const modal = document.querySelector(".task-modal");
  if (!modal) return;

  modal.classList.remove("task-modal--open");
  modal.hidden = true;
  document.body.classList.remove("modal-open");
}

function handleTaskListClick(event) {
  const titleButton = event.target.closest(".task-item__title--clickable");
  if (titleButton) {
    event.preventDefault();
    event.stopPropagation();
    const taskItem = titleButton.closest(".task-item");
    openTaskDetailsModal(taskItem);
    return;
  }

  const editButton = event.target.closest(".task-item__action--edit");
  if (editButton) {
    event.preventDefault();
    event.stopPropagation();
    const taskItem = editButton.closest(".task-item");
    populateTaskForm(taskItem);
    return;
  }

  const deleteButton = event.target.closest(".task-item__action--delete");
  if (deleteButton) {
    event.preventDefault();
    event.stopPropagation();
    const taskItem = deleteButton.closest(".task-item");
    removeTaskCard(taskItem);
  }
}

function handleAddTaskButtonClick(event) {
  event.preventDefault();

  const form = document.querySelector("#create-task-form");
  const titleInput = document.querySelector("#task-title");
  if (!form || !titleInput) return;

  resetTaskForm(form);
  closeSidebar();
  form.scrollIntoView({ behavior: "smooth", block: "start" });
  titleInput.focus();
  titleInput.select();
}

function handleCreateTaskSubmit(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const titleInput = form.querySelector("#task-title");
  const descriptionInput = form.querySelector("#task-description");
  const hiddenInput = form.querySelector("#task-priority");

  if (!titleInput) return;

  const title = titleInput.value.trim();
  if (!title) {
    titleInput.focus();
    return;
  }

  const priority = hiddenInput ? hiddenInput.value : "medium";
  const description = descriptionInput ? descriptionInput.value.trim() : "";
  const dueDate = form.querySelector("#task-due-date")?.value || getLocalDateString();
  const editingTaskId = form.dataset.editingTaskId || "";

  if (editingTaskId) {
    const task = getTaskById(editingTaskId);
    if (task) {
      task.title = title;
      task.description = description;
      task.priority = priority;
      task.dueDate = dueDate;
    }
  } else {
    tasks.unshift({
      id: getNextTaskId(),
      title,
      description,
      priority,
      dueDate,
      completed: false,
      group: getDefaultGroup()
    });
  }

  saveTasks(tasks);
  resetTaskForm(form);
  renderTasks();
  titleInput.focus();
}

function filterTodayTasks(activeFilter = "all") {
  const normalizedFilter = (activeFilter || "all").toLowerCase();
  activeTodayFilter = normalizedFilter;

  const buttons = document.querySelectorAll(".view-toolbar__pill");
  buttons.forEach((button) => {
    const isActive = button.textContent.trim().toLowerCase() === normalizedFilter;
    button.classList.toggle("view-toolbar__pill--active", isActive);
  });

  renderTasks();
}

function handleFilterTabClick(event) {
  const button = event.target.closest(".view-toolbar__pill");
  if (!button) return;

  event.preventDefault();
  event.stopPropagation();

  const activeFilter = (button.dataset.filter || button.textContent.trim()).toLowerCase();
  filterTodayTasks(activeFilter);
}

function handleSearchInput(event) {
  const input = event.currentTarget;
  const trimmedQuery = input.value.trim().toLowerCase();

  searchQuery = trimmedQuery;
  clearTimeout(searchDebounceTimer);

  // Debounce the live filter so it does not run on every single keystroke.
  searchDebounceTimer = window.setTimeout(() => {
    renderTasks();
  }, 250);
}

function syncSidebarActiveState() {
  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  const sidebarLinks = document.querySelectorAll(".sidebar__item");

  sidebarLinks.forEach((link) => {
    const href = link.getAttribute("href") || "";
    const hrefPage = href.split("/").pop() || "index.html";
    const isActive = hrefPage === currentPage;

    link.classList.toggle("sidebar__item--active", isActive);
    if (isActive) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function toggleSidebar(forceOpen) {
  const sidebar = document.querySelector(".sidebar");
  const toggleButton = document.querySelector(".topbar__menu-toggle");
  if (!sidebar || !toggleButton) return;

  const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : !sidebar.classList.contains("sidebar--open");
  sidebar.classList.toggle("sidebar--open", shouldOpen);
  toggleButton.classList.toggle("topbar__menu-toggle--active", shouldOpen);
  toggleButton.setAttribute("aria-expanded", String(shouldOpen));
}

function closeSidebar() {
  toggleSidebar(false);
}

let initHasRun = false;

function init() {
  if (initHasRun) return;
  initHasRun = true;

  tasks = loadTasks();

  const taskLists = document.querySelectorAll(".recent-tasks__list, .task-section__list");
  taskLists.forEach((list) => {
    list.addEventListener("click", handleTaskListClick);
  });

  document.addEventListener("click", (event) => {
    const menuToggleButton = event.target.closest(".topbar__menu-toggle");
    if (menuToggleButton) {
      event.preventDefault();
      toggleSidebar();
      return;
    }

    const addTaskButton = event.target.closest(".sidebar__add-task");
    if (addTaskButton) {
      handleAddTaskButtonClick(event);
      return;
    }

    const sidebarLink = event.target.closest(".sidebar__item");
    if (sidebarLink && window.innerWidth <= 900) {
      closeSidebar();
    }

    const checkboxButton = event.target.closest(".task-item__checkbox");
    if (checkboxButton) {
      const taskItem = checkboxButton.closest(".task-item");
      toggleTaskCompletion(taskItem);
      return;
    }

    if (window.innerWidth <= 900 && !event.target.closest(".sidebar") && !event.target.closest(".topbar__menu-toggle")) {
      closeSidebar();
    }

    handlePrioritySelection(event);
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 900) {
      closeSidebar();
    }
  });

  const createTaskForm = document.querySelector("#create-task-form");
  if (createTaskForm) {
    createTaskForm.addEventListener("submit", handleCreateTaskSubmit);
  }

  const searchInput = document.querySelector(".topbar__search-input");
  if (searchInput) {
    searchInput.addEventListener("input", handleSearchInput);
  }

  const filterToolbar = document.querySelector(".view-toolbar");
  if (filterToolbar) {
    filterToolbar.addEventListener("click", handleFilterTabClick);
  }

  const filterButtons = document.querySelectorAll(".view-toolbar__pill");

  createTaskDetailsModal();
  syncSidebarActiveState();
  renderTasks();

  if (filterButtons.length) {
    const activeButton = document.querySelector(".view-toolbar__pill--active");
    if (activeButton) {
      filterTodayTasks(activeButton.textContent.trim().toLowerCase());
    } else {
      filterTodayTasks("all");
    }
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
