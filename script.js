const API_BASE = "/api";

// Load tasks on page load
document.addEventListener("DOMContentLoaded", loadTasks);

async function loadTasks() {
  try {
    const res = await fetch(`${API_BASE}/tasks`);
    const tasks = await res.json();
    const tbody = document.getElementById("taskList");
    tbody.innerHTML = "";

    tasks.forEach((task) => {
      const tr = document.createElement("tr");
      if (task.status === "Done") tr.className = "done-row";
      tr.innerHTML =
        '<td class="task-title">' + escapeHtml(task.title) + "</td>" +
        "<td>" + escapeHtml(task.status) + "</td>" +
        "<td>" +
        '<a class="view" onclick="openModal(' + task.id + ",'view'" + ')">View</a> | ' +
        '<a class="delete" onclick="showDeleteConfirm(' + task.id + ')">Delete</a>' +
        "</td>";
      tbody.appendChild(tr);
    });
  } catch (err) {
    console.error("Failed to load tasks:", err);
  }
}

function escapeHtml(text) {
  if (!text) return "";
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Add task modal
function openAddTask() {
  document.getElementById("modalContent").innerHTML =
    '<div class="modal-header"><h3>Add New Task</h3></div>' +
    '<div class="modal-body">' +
    '<form id="addTaskForm" onsubmit="submitAddTask(event)">' +
    "<label>Title</label>" +
    '<input type="text" id="new-title" required>' +
    "<label>Description</label>" +
    '<textarea id="new-desc"></textarea>' +
    '<div style="margin-top:10px">' +
    '<button type="submit" class="save">Add Task</button>' +
    "</div></form></div>";
  document.getElementById("taskModal").style.display = "block";
}

async function submitAddTask(e) {
  e.preventDefault();

  const title = document.getElementById("new-title").value;
  const description = document.getElementById("new-desc").value;

  try {
    await fetch(`${API_BASE}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description }),
    });
    closeModal();
    showSavePopup();
    setTimeout(() => loadTasks(), 1500);
  } catch (err) {
    alert("Error adding task: " + err.message);
  }
}

// Open modal (view or edit)
async function openModal(id, mode) {
  mode = mode || "view";
  try {
    const res = await fetch(`${API_BASE}/tasks?id=${id}`);
    const data = await res.json();
    const task = data.task;
    const subtasks = data.subtasks || [];

    const readonly = mode === "view" ? "readonly" : "";
    const disabled = mode === "view" ? "disabled" : "";

    let subtasksHtml = '<div class="subtask-list"><h4>Subtasks</h4>';
    subtasks.forEach((sub) => {
      subtasksHtml +=
        '<div class="subtask-item">' +
        '<div class="subtask-left">' +
        '<input type="checkbox" id="sub-' + sub.id + '"' +
        ' onclick="toggleSubtask(' + sub.id + ')"' +
        (sub.checked ? " checked" : "") +
        " " + disabled + ">" +
        '<label for="sub-' + sub.id + '"' +
        ' class="' + (sub.checked ? "checked" : "") + '">' +
        escapeHtml(sub.title) +
        "</label></div>";
      if (mode === "edit") {
        subtasksHtml += '<button onclick="deleteSubtask(' + sub.id + ', ' + task.id + ')">&#128465;</button>';
      }
      subtasksHtml += "</div>";
    });

    if (mode === "edit") {
      subtasksHtml +=
        '<div class="add-subtask">' +
        '<input type="text" id="newSubtask" placeholder="New subtask">' +
        '<button onclick="addSubtask(' + task.id + ')">Add</button>' +
        "</div>";
    }
    subtasksHtml += "</div>";

    let footerHtml = "";
    if (mode === "view") {
      footerHtml =
        '<div class="modal-footer">' +
        '<button class="save" onclick="openModal(' + task.id + ",'edit'" + ')">Edit Task</button>' +
        "</div>";
    } else {
      footerHtml =
        '<div class="modal-footer">' +
        '<button class="save" onclick="saveTask(' + task.id + ')">Save</button>' +
        "</div>";
    }

    document.getElementById("modalContent").innerHTML =
      '<div class="modal-header"><h3>' + (mode === "edit" ? "Edit Task" : "View Task") + "</h3></div>" +
      '<div class="modal-body">' +
      '<input type="hidden" id="task-id" value="' + task.id + '">' +
      "<label>Title</label>" +
      '<input type="text" id="task-title" value="' + escapeHtml(task.title) + '" ' + readonly + ">" +
      "<label>Description</label>" +
      '<textarea id="task-desc" ' + readonly + ">" + escapeHtml(task.description) + "</textarea>" +
      "<label>Status</label>" +
      '<select id="task-status" ' + disabled + ">" +
      '<option' + (task.status === "Pending" ? " selected" : "") + ">Pending</option>" +
      '<option' + (task.status === "Done" ? " selected" : "") + ">Done</option>" +
      "</select>" +
      subtasksHtml +
      "</div>" +
      footerHtml;

    document.getElementById("taskModal").style.display = "block";
  } catch (err) {
    alert("Error loading task: " + err.message);
  }
}

function closeModal() {
  document.getElementById("taskModal").style.display = "none";
}

// Delete confirmation
let deleteId = null;
function showDeleteConfirm(id) {
  deleteId = id;
  document.getElementById("deleteConfirm").style.display = "block";
}
function closeDeleteConfirm() {
  document.getElementById("deleteConfirm").style.display = "none";
}
document.getElementById("deleteYes").onclick = async function () {
  try {
    await fetch(`${API_BASE}/tasks?id=${deleteId}`, { method: "DELETE" });
    closeDeleteConfirm();
    loadTasks();
  } catch (err) {
    alert("Error deleting task: " + err.message);
  }
};

// Subtasks
async function toggleSubtask(subId) {
  const checkbox = document.getElementById("sub-" + subId);
  const checked = checkbox.checked;
  try {
    await fetch(`${API_BASE}/subtasks`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: subId, checked }),
    });
    if (checked) {
      checkbox.nextElementSibling.classList.add("checked");
    } else {
      checkbox.nextElementSibling.classList.remove("checked");
    }
  } catch (err) {
    console.error("Error toggling subtask:", err);
  }
}

async function deleteSubtask(subId, taskId) {
  try {
    await fetch(`${API_BASE}/subtasks?id=${subId}`, { method: "DELETE" });
    openModal(taskId, "edit");
  } catch (err) {
    console.error("Error deleting subtask:", err);
  }
}

async function addSubtask(taskId) {
  const input = document.getElementById("newSubtask");
  const subInput = input.value.trim();
  if (subInput === "") return;

  try {
    await fetch(`${API_BASE}/subtasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task_id: taskId, title: subInput }),
    });
    input.value = "";
    openModal(taskId, "edit");
  } catch (err) {
    console.error("Error adding subtask:", err);
  }
}

// Save popup
function showSavePopup() {
  const popup = document.getElementById("savePopup");
  popup.style.display = "block";
  popup.style.opacity = "1";
  popup.style.transition = "opacity 2s ease";
  setTimeout(() => {
    popup.style.opacity = "0";
    setTimeout(() => {
      popup.style.display = "none";
    }, 2000);
  }, 2000);
}

// Save task
async function saveTask(id) {
  const title = document.getElementById("task-title").value;
  const description = document.getElementById("task-desc").value;
  const status = document.getElementById("task-status").value;

  try {
    const res = await fetch(`${API_BASE}/tasks`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, title, description, status }),
    });
    const result = await res.json();
    if (res.ok) {
      showSavePopup();
      setTimeout(() => loadTasks(), 2000);
      closeModal();
    } else {
      alert("Error saving task: " + (result.error || "Unknown error"));
    }
  } catch (err) {
    alert("Error saving task: " + err.message);
  }
}
