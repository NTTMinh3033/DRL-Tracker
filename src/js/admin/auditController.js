import { getSystemLog } from "../share/storage.js";

const logTableBody = document.getElementById("auditLogBody");
const logCount = document.getElementById("logCount");
const emptyState = document.getElementById("emptyState");

const userIdFilter = document.getElementById("userIdFilter");
const actionFilter = document.getElementById("actionFilter");
const dateFromFilter = document.getElementById("dateFromFilter");
const dateToFilter = document.getElementById("dateToFilter");

const applyFilterBtn = document.getElementById("applyFilterBtn");
const resetFilterBtn = document.getElementById("resetFilterBtn");
const exportBtn = document.getElementById("exportBtn");

let allLogs = getSystemLog();

function formatDate(timestamp) {
    if (!timestamp) return "N/A";

    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) return "N/A";

    return date.toLocaleString("vi-VN");
}

function getLocalDate(timestamp) {
    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) return "";

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function createCell(value) {
    const td = document.createElement("td");
    td.textContent = value ?? "—";
    return td;
}

// Tạo danh sách Action Type dựa trên log hiện có
function initializeActionOptions() {
    const actions = [
        ...new Set(
            allLogs
                .map(log => log.action)
                .filter(Boolean)
        )
    ].sort();

    actions.forEach(action => {
        const option = document.createElement("option");
        option.value = action;
        option.textContent = action;
        actionFilter.appendChild(option);
    });
}

function filterLogs() {
    const userId = userIdFilter.value.trim().toLowerCase();
    const action = actionFilter.value;
    const dateFrom = dateFromFilter.value;
    const dateTo = dateToFilter.value;

    return allLogs.filter(log => {
        const actorId = String(log.actorId || "").toLowerCase();

        if (userId && !actorId.includes(userId)) {
            return false;
        }
        if (action && log.action !== action) {
            return false;
        }
        const logDate = getLocalDate(log.timestamp);

        if (dateFrom && (!logDate || logDate < dateFrom)) {
            return false;
        }
        if (dateTo && (!logDate || logDate > dateTo)) {
            return false;
        }

        return true;
    });
}

function renderAuditLogs(logs) {
    logTableBody.replaceChildren();

    logCount.textContent = logs.length;
    emptyState.hidden = logs.length > 0;

    logs.forEach(log => {
        const row = document.createElement("tr");

    const actorDisplay = log.actorId
        ? `${log.actorId} - ${log.actorName || "Unknown"}`
        : log.actorName || "Unknown";

    row.append(
        createCell(formatDate(log.timestamp)),
        createCell(actorDisplay),
        createCell(log.action),
        createCell(log.entityType),
        createCell(log.entityId),
        createCell(log.reason || "—")
    );

        logTableBody.appendChild(row);
    });
}

function applyFilters() {
    const dateFrom = dateFromFilter.value;
    const dateTo = dateToFilter.value;

    if (dateFrom && dateTo && dateFrom > dateTo) {
        alert("From Date cannot be later than To Date.");
        return;
    }

    renderAuditLogs(filterLogs());
}

function resetFilters() {
    userIdFilter.value = "";
    actionFilter.value = "";
    dateFromFilter.value = "";
    dateToFilter.value = "";

    renderAuditLogs(allLogs);
}

applyFilterBtn.addEventListener("click", applyFilters);
resetFilterBtn.addEventListener("click", resetFilters);

initializeActionOptions();
renderAuditLogs(allLogs);

function escapeCSV(value) {
    let text = String(value ?? "");

    // Prevent CSV formula injection
    if (/^[=+\-@\t\r]/.test(text)) {
        text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
}

function exportLogs() {
    const dateFrom = dateFromFilter.value;
    const dateTo = dateToFilter.value;

    if (dateFrom && dateTo && dateFrom > dateTo) {
        alert("From Date cannot be later than To Date.");
        return;
    }

    const logs = filterLogs();

    if (logs.length === 0) {
        alert("No audit logs available to export.");
        return;
    }

    const headers = [
        "Timestamp",
        "Actor ID",
        "Actor Name",
        "Action",
        "Entity Type",
        "Entity ID",
        "Reason"
    ];

    const rows = logs.map(log => [
        log.timestamp,
        log.actorId,
        log.actorName,
        log.action,
        log.entityType,
        log.entityId,
        log.reason
    ]);

    const csvContent = [
        headers.map(escapeCSV).join(","),
        ...rows.map(row => row.map(escapeCSV).join(","))
    ].join("\r\n");

    const blob = new Blob(
        ["\uFEFF" + csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    const timestamp = new Date()
        .toISOString()
        .replace(/[:.]/g, "-");

    link.href = url;
    link.download = `DRL_Audit_Logs_${timestamp}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
}

exportBtn.addEventListener("click", exportLogs);

function autoRefreshAuditLogs() {
    allLogs = getSystemLog();

    renderAuditLogs(filterLogs());
}

// Automatically refresh Audit Trail every 2 seconds
setInterval(autoRefreshAuditLogs, 2000);