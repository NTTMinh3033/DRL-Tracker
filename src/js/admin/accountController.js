import {
    getAccounts,
    saveAccounts,
    getAccountRequests,
    saveAccountRequests,
    recordAction
} from "../share/storage.js";
import { authService } from "../auth/authService.js";

const accountsView = document.getElementById("accountsView");

const MANAGEABLE_ROLES = [
    "ORGANIZATION",
    "FACULTY_OFFICER",
    "UNIVERSITY_OFFICER"
];

const ROLE_LABELS = {
    STUDENT: "Student",
    ORGANIZATION: "Organization",
    FACULTY_OFFICER: "Faculty Assessment Officer",
    UNIVERSITY_OFFICER: "University Assessment Officer",
    ADMIN: "Admin"
};

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString();
}

function getRoleLabel(role) {
    return ROLE_LABELS[role] || role || "Unknown";
}

function getMessageElement() {
    let messageElement = accountsView.querySelector("#accountMessage");

    if (!messageElement) {
        messageElement = document.createElement("div");
        messageElement.id = "accountMessage";
        messageElement.className = "account-message";

        const header = accountsView.querySelector(".top-header");

        if (header) {
            header.insertAdjacentElement("afterend", messageElement);
        } else {
            accountsView.prepend(messageElement);
        }
    }

    return messageElement;
}

function showMessage(message, type = "error") {
    const messageElement = getMessageElement();

    messageElement.textContent = message;
    messageElement.dataset.type = type;
    messageElement.hidden = false;
}

function clearMessage() {
    const messageElement = accountsView.querySelector("#accountMessage");

    if (messageElement) {
        messageElement.hidden = true;
        messageElement.textContent = "";
    }
}

function renderSummary() {
    const accounts = getAccounts();
    const requests = getAccountRequests();

    const activeAccounts = accounts.filter(
        (account) => (account.status || "ACTIVE") === "ACTIVE"
    ).length;

    const pendingRequests = requests.filter(
        (request) => request.status === "PENDING"
    ).length;

    document.getElementById("totalAccounts").textContent = accounts.length;
    document.getElementById("activeAccounts").textContent = activeAccounts;
    document.getElementById("pendingAccountRequests").textContent = pendingRequests;

    document.getElementById("pendingRequestLabel").textContent =
        `${pendingRequests} pending`;
}

function renderAccountRequests() {
    const requests = getAccountRequests();

    const pendingRequests = requests.filter(
        (request) => request.status === "PENDING"
    );

    const tableBody = document.getElementById("accountRequestsTableBody");
    const emptyState = document.getElementById("accountRequestsEmptyState");

    emptyState.hidden = pendingRequests.length > 0;

    tableBody.innerHTML = pendingRequests.map((request) => {
        const requestedRole = request.requestedRole;

        const roleOptions = MANAGEABLE_ROLES.map((role) => `
            <option
                value="${escapeHTML(role)}"
                ${role === requestedRole ? "selected" : ""}
            >
                ${escapeHTML(getRoleLabel(role))}
            </option>
        `).join("");

        return `
            <tr>
                <td>
                    <span class="account-primary-text">
                        ${escapeHTML(request.name)}
                    </span>
                    <span class="account-secondary-text">
                        ${escapeHTML(request.requesterId)}
                    </span>
                </td>

                <td>${escapeHTML(request.username)}</td>

                <td>
                    <span class="account-role-label">
                        ${escapeHTML(getRoleLabel(requestedRole))}
                    </span>
                </td>

                <td>${escapeHTML(formatDate(request.submittedAt))}</td>

                <td>
                    <select
                        class="account-role-select"
                        data-request-role="${escapeHTML(request.id)}"
                        aria-label="Assign role"
                    >
                        ${roleOptions}
                    </select>
                </td>

                <td>
                    <button
                        type="button"
                        class="account-approve-btn"
                        data-action="approve"
                        data-id="${escapeHTML(request.id)}"
                    >
                        Approve
                    </button>
                </td>
            </tr>
        `;
    }).join("");
}

function renderAccounts() {
    const accounts = getAccounts();

    const searchInput = document.getElementById("accountSearchInput");
    const roleFilter = document.getElementById("accountRoleFilter");
    const statusFilter = document.getElementById("accountStatusFilter");

    const keyword = searchInput.value.trim().toLowerCase();
    const selectedRole = roleFilter.value;
    const selectedStatus = statusFilter.value;

    const filteredAccounts = accounts.filter((account) => {
        const accountStatus = account.status || "ACTIVE";

        const matchesKeyword =
            !keyword ||
            String(account.id || "").toLowerCase().includes(keyword) ||
            String(account.name || "").toLowerCase().includes(keyword) ||
            String(account.username || "").toLowerCase().includes(keyword);

        const matchesRole =
            !selectedRole || account.role === selectedRole;

        const matchesStatus =
            !selectedStatus || accountStatus === selectedStatus;

        return matchesKeyword && matchesRole && matchesStatus;
    });

    const tableBody = document.getElementById("accountsTableBody");
    const emptyState = document.getElementById("accountsEmptyState");

    emptyState.hidden = filteredAccounts.length > 0;

    tableBody.innerHTML = filteredAccounts.map((account) => {
        const accountStatus = account.status || "ACTIVE";

        const canRevoke =
            MANAGEABLE_ROLES.includes(account.role) &&
            accountStatus === "ACTIVE";

        const statusClass = accountStatus === "ACTIVE"
            ? "account-status-active"
            : "account-status-revoked";

        return `
            <tr>
                <td>
                    <span class="account-primary-text">
                        ${escapeHTML(account.name)}
                    </span>
                    <span class="account-secondary-text">
                        ${escapeHTML(account.id)}
                    </span>
                </td>

                <td>${escapeHTML(account.username)}</td>

                <td>
                    <span class="account-role-label">
                        ${escapeHTML(getRoleLabel(account.role))}
                    </span>
                </td>

                <td>${escapeHTML(account.facultyId || "—")}</td>

                <td>
                    <span class="account-status-label ${statusClass}">
                        ${escapeHTML(accountStatus)}
                    </span>
                </td>

                <td>
                    ${
                        canRevoke
                            ? `
                                <button
                                    type="button"
                                    class="account-revoke-btn"
                                    data-action="revoke"
                                    data-id="${escapeHTML(account.id)}"
                                >
                                    Revoke Role
                                </button>
                            `
                            : "—"
                    }
                </td>
            </tr>
        `;
    }).join("");
}

function render() {
    if (!accountsView) return;

    renderSummary();
    renderAccountRequests();
    renderAccounts();
}

function approveAccountRequest(requestId) {
    const requests = getAccountRequests();

    const request = requests.find(
        (item) =>
            item.id === requestId &&
            item.status === "PENDING"
    );

    if (!request) {
        throw new Error("Pending account request not found.");
    }

    if (
        !request.requesterId ||
        !request.username ||
        !request.name
    ) {
        throw new Error("Account request is missing required information.");
    }

    const roleSelect = accountsView.querySelector(
        `[data-request-role="${CSS.escape(requestId)}"]`
    );

    const assignedRole = roleSelect?.value;

    if (!MANAGEABLE_ROLES.includes(assignedRole)) {
        throw new Error("Invalid account role.");
    }

    const accounts = getAccounts();

    const duplicateAccount = accounts.some(
        (account) =>
            account.id === request.requesterId ||
            String(account.username || "").toLowerCase() ===
            String(request.username || "").toLowerCase()
    );

    if (duplicateAccount) {
        throw new Error("An account with this ID or username already exists.");
    }

    const approvedAt = new Date().toISOString();

    const newAccount = {
        id: request.requesterId,
        username: request.username,
        name: request.name,
        role: assignedRole,
        status: "ACTIVE",
        organizationName: request.organizationName || "",
        facultyId: request.facultyId || "",
        createdAt: approvedAt
    };

    request.status = "APPROVED";
    request.approvedAt = approvedAt;
    request.approvedRole = assignedRole;

    accounts.push(newAccount);

    saveAccounts(accounts);
    saveAccountRequests(requests);

    recordAction({
        action: "APPROVE_ACCOUNT_REQUEST",
        entityType: "AccountRequest",
        entityId: request.id,
        reason: `Approved role: ${assignedRole}`
    });

    render();
    showMessage("Account request approved successfully.", "success");
}

function openRevokeForm(accountId) {
    const accounts = getAccounts();

    const account = accounts.find(
        (item) => item.id === accountId
    );

    if (!account) {
        throw new Error("Account not found.");
    }

    if (
        !MANAGEABLE_ROLES.includes(account.role) ||
        account.status !== "ACTIVE"
    ) {
        throw new Error("This account cannot have its role revoked.");
    }

    document.getElementById("revokeAccountId").value = account.id;
    document.getElementById("revokeAccountName").textContent = account.name;
    document.getElementById("revokeAccountRole").textContent =
        getRoleLabel(account.role);

    document.getElementById("revokeReason").value = "";
    document.getElementById("revokeRoleSection").hidden = false;

    document.getElementById("revokeRoleSection").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

function revokeAccountRole(accountId, reason) {
    const normalizedReason = reason.trim();

    if (!normalizedReason) {
        throw new Error("A reason is required to revoke a role.");
    }

    const accounts = getAccounts();

    const account = accounts.find(
        (item) => item.id === accountId
    );

    if (!account) {
        throw new Error("Account not found.");
    }

    if (
        !MANAGEABLE_ROLES.includes(account.role) ||
        account.status !== "ACTIVE"
    ) {
        throw new Error("This account cannot have its role revoked.");
    }

    const previousRole = account.role;

    account.status = "REVOKED";
    account.revokedAt = new Date().toISOString();
    account.revocationReason = normalizedReason;

    saveAccounts(accounts);

    recordAction({
        action: "REVOKE_ACCOUNT_ROLE",
        entityType: "Account",
        entityId: account.id,
        reason: normalizedReason,
        previousRole
    });

    document.getElementById("revokeRoleSection").hidden = true;
    document.getElementById("revokeRoleForm").reset();

    render();
    showMessage("Account role revoked successfully.", "success");
}

if (accountsView) {
    const currentUser = authService.getCurrentUser();

    if (!currentUser || currentUser.role !== "ADMIN") {
        window.location.replace("./login.html");
    } else {
        accountsView.addEventListener("click", (event) => {
        const button = event.target.closest("[data-action]");

        if (!button) return;

        clearMessage();

        try {
            const action = button.dataset.action;
            const recordId = button.dataset.id;

            if (action === "approve") {
                approveAccountRequest(recordId);
            }

            if (action === "revoke") {
                openRevokeForm(recordId);
            }
        } catch (error) {
            showMessage(error.message);
        }
    });

    document.getElementById("accountSearchInput")
        .addEventListener("input", renderAccounts);

    document.getElementById("accountRoleFilter")
        .addEventListener("change", renderAccounts);

    document.getElementById("accountStatusFilter")
        .addEventListener("change", renderAccounts);

    document.getElementById("resetAccountFiltersBtn")
        .addEventListener("click", () => {
            document.getElementById("accountSearchInput").value = "";
            document.getElementById("accountRoleFilter").value = "";
            document.getElementById("accountStatusFilter").value = "";

            renderAccounts();
        });

    document.getElementById("revokeRoleForm")
        .addEventListener("submit", (event) => {
            event.preventDefault();
            clearMessage();

            const accountId = document.getElementById("revokeAccountId").value;
            const reason = document.getElementById("revokeReason").value;

            try {
                revokeAccountRole(accountId, reason);
            } catch (error) {
                showMessage(error.message);
            }
        });

    document.getElementById("cancelRevokeRoleBtn")
        .addEventListener("click", () => {
            document.getElementById("revokeRoleSection").hidden = true;
            document.getElementById("revokeRoleForm").reset();
            clearMessage();
        });

    render();
}}
