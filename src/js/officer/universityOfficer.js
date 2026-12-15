import { authService } from "../auth/authService.js";
import { protectPage } from "../auth/authGuard.js";
import { ROLES } from "../auth/authConstants.js";
import {
    approveOfficialScores,
    getActivities,
    getAssessmentProposals,
    getLockedSemesters,
    initializeSeedData,
    reviewActivity,
    returnAssessmentProposal,
    updateUniversityProposalScore
} from "../share/storage.js";

if (protectPage(ROLES.UNIVERSITY_OFFICER)) {
    initializeSeedData();
    initUniversityOfficer();
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function showError(message) {
    const alert = document.getElementById("officerAlert");
    alert.textContent = message;
    alert.classList.add("visible");
    alert.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function clearError() {
    const alert = document.getElementById("officerAlert");
    alert.textContent = "";
    alert.classList.remove("visible");
}

function renderStatus(status) {
    let style = "";
    if (status === "Approved" || status === "UNIVERSITY APPROVED") style = "approved";
    if (status === "Draft" || status === "RETURNED TO FACULTY") style = "draft";
    return `<span class="officer-status ${style}">${escapeHtml(status)}</span>`;
}

function getActivityLevel(activity) {
    const level = String(activity.approvalLevel || activity.managementLevel || activity.level || "").toUpperCase();
    if (level.includes("UNIVERSITY") || level.includes("SCHOOL") || level.includes("TRƯỜNG")) {
        return "UNIVERSITY";
    }
    return "FACULTY";
}

function initUniversityOfficer() {
    const user = authService.getCurrentUser();
    const semesterSelect = document.getElementById("universitySemesterSelect");
    const proposalSelect = document.getElementById("proposalSelect");
    const activityBody = document.getElementById("universityActivityBody");
    const proposalBody = document.getElementById("universityProposalBody");
    const returnReason = document.getElementById("returnProposalReason");
    const returnButton = document.getElementById("returnProposalButton");
    const approveButton = document.getElementById("approveOfficialScoresButton");
    const name = user.name || "University Officer";

    document.getElementById("officerName").textContent = name;
    document.getElementById("officerAvatar").textContent = name.trim().charAt(0).toUpperCase() || "U";
    document.getElementById("logoutLink").addEventListener("click", () => {
        authService.logout();
        localStorage.removeItem("currentUser");
        sessionStorage.removeItem("currentUser");
    });

    function renderActivities() {
        const activities = getActivities().filter((activity) =>
            activity.status === "Pending Approval" &&
            getActivityLevel(activity) === "UNIVERSITY"
        );
        document.getElementById("pendingActivityCount").textContent = activities.length;
        activityBody.innerHTML = activities.length
            ? activities.map((activity) => `
                <tr data-id="${escapeHtml(activity.id)}">
                    <td><strong>${escapeHtml(activity.name)}</strong><div class="officer-note">${escapeHtml(activity.id)}</div><p>${escapeHtml(activity.description || "")}</p></td>
                    <td>${escapeHtml(activity.organization || "University-wide")}<div class="officer-note">University-level</div></td>
                    <td>${activity.startTime ? escapeHtml(new Date(activity.startTime).toLocaleString("vi-VN")) : "—"}<div class="officer-note">${escapeHtml(activity.location || "")}</div></td>
                    <td>${escapeHtml((activity.criteria || []).join(", ") || "—")}</td>
                    <td>${renderStatus(activity.status)}</td>
                    <td><div class="officer-inline-form"><input class="officer-input" data-reason type="text" placeholder="Reason required to reject" aria-label="Rejection reason for ${escapeHtml(activity.name)}"><div class="officer-actions"><button class="officer-button success" data-action="approve-activity" type="button">Approve</button><button class="officer-button danger" data-action="reject-activity" type="button">Reject</button></div></div></td>
                </tr>
            `).join("")
            : `<tr><td class="officer-empty" colspan="6">No university activities are awaiting approval.</td></tr>`;
    }

    function renderSemesterOptions() {
        const proposals = getAssessmentProposals();
        const semesters = [...new Set(proposals.map((proposal) => proposal.semester))]
            .filter(Boolean)
            .sort()
            .reverse();
        const current = semesterSelect.value;
        semesterSelect.innerHTML = semesters.length
            ? semesters.map((semester) => `<option value="${escapeHtml(semester)}">${escapeHtml(semester)}</option>`).join("")
            : `<option value="">No semesters available</option>`;
        if (semesters.includes(current)) semesterSelect.value = current;
        return semesters;
    }

    function renderProposal() {
        const semesters = renderSemesterOptions();
        const semester = semesterSelect.value;
        const proposals = getAssessmentProposals().filter((proposal) => proposal.semester === semester);
        const selectedProposalId = proposalSelect.value;
        proposalSelect.innerHTML = proposals.length
            ? proposals.map((proposal) => `<option value="${escapeHtml(proposal.id)}">${escapeHtml(proposal.facultyName || proposal.facultyId)} · ${escapeHtml(proposal.status)}</option>`).join("")
            : `<option value="">No faculty proposals for this semester</option>`;
        if (proposals.some((proposal) => proposal.id === selectedProposalId)) {
            proposalSelect.value = selectedProposalId;
        }

        const proposal = proposals.find((item) => item.id === proposalSelect.value);
        const locked = getLockedSemesters().includes(semester);
        const editable = proposal?.status === "FACULTY RECOMMENDED" && !locked;
        if (!proposal) {
            document.getElementById("proposalStatusNote").textContent =
                semesters.length ? "No faculty proposal is available for this semester." : "No assessment proposals are available.";
            proposalBody.innerHTML = `<tr><td class="officer-empty" colspan="5">Select a semester with a faculty proposal.</td></tr>`;
        } else {
            const lockedText = locked ? " This semester is locked after official approval." : "";
            document.getElementById("proposalStatusNote").textContent =
                `${proposal.facultyName || proposal.facultyId} · ${proposal.status}.${proposal.returnReason ? ` Return reason: ${proposal.returnReason}.` : ""}${lockedText}`;
            const rows = proposal.students || [];
            proposalBody.innerHTML = rows.length
                ? rows.map((student) => `
                    <tr data-student-id="${escapeHtml(student.studentId)}">
                        <td><strong>${escapeHtml(student.studentName || student.studentId)}</strong><div class="officer-note">${escapeHtml(student.studentId)}</div></td>
                        <td>${escapeHtml(student.predictedScore ?? "—")}</td>
                        <td><input class="officer-input" data-score type="number" min="0" max="100" step="0.5" value="${escapeHtml(student.proposedScore ?? student.predictedScore ?? 0)}" aria-label="University reviewed score for ${escapeHtml(student.studentName || student.studentId)}" ${editable ? "" : "disabled"}></td>
                        <td><input class="officer-input" data-reason type="text" placeholder="Required if score changes" aria-label="Score adjustment reason" ${editable ? "" : "disabled"}></td>
                        <td><button class="officer-button primary" data-action="save-university-score" type="button" ${editable ? "" : "disabled"}>Save Adjustment</button></td>
                    </tr>
                `).join("")
                : `<tr><td class="officer-empty" colspan="5">This proposal has no student scores.</td></tr>`;
        }

        returnReason.disabled = !editable;
        returnButton.disabled = !editable;
        approveButton.disabled = !editable || !(proposal?.students || []).length;
        if (!editable) returnReason.value = "";
    }

    activityBody.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;
        const row = button.closest("tr");
        const decision = button.dataset.action === "approve-activity" ? "approve" : "reject";
        const reason = row.querySelector("[data-reason]").value;
        if (decision === "reject" && !reason.trim()) {
            showError("A rejection reason is required.");
            return;
        }
        try {
            clearError();
            reviewActivity(row.dataset.id, decision, reason, user);
            renderActivities();
        } catch (error) {
            showError(error.message);
        }
    });

    proposalBody.addEventListener("click", (event) => {
        const button = event.target.closest('button[data-action="save-university-score"]');
        if (!button) return;
        const row = button.closest("tr");
        const current = getAssessmentProposals()
            .find((proposal) => proposal.id === proposalSelect.value)
            ?.students?.find((student) => student.studentId === row.dataset.studentId);
        if (!current) {
            showError("Could not find the selected student's proposal.");
            return;
        }
        const newScore = row.querySelector("[data-score]").value;
        if (Number(newScore) === Number(current.proposedScore ?? current.predictedScore ?? 0)) return;
        try {
            clearError();
            updateUniversityProposalScore(
                proposalSelect.value,
                row.dataset.studentId,
                newScore,
                row.querySelector("[data-reason]").value,
                user
            );
            renderProposal();
        } catch (error) {
            showError(error.message);
        }
    });

    semesterSelect.addEventListener("change", renderProposal);
    proposalSelect.addEventListener("change", renderProposal);
    returnButton.addEventListener("click", () => {
        try {
            clearError();
            returnAssessmentProposal(proposalSelect.value, returnReason.value, user);
            renderProposal();
        } catch (error) {
            showError(error.message);
        }
    });
    approveButton.addEventListener("click", () => {
        try {
            clearError();
            approveOfficialScores(proposalSelect.value, user);
            renderProposal();
            updateSummary();
        } catch (error) {
            showError(error.message);
        }
    });

    function updateSummary() {
        document.getElementById("pendingProposalCount").textContent =
            getAssessmentProposals().filter((proposal) => proposal.status === "FACULTY RECOMMENDED").length;
        document.getElementById("lockedSemesterCount").textContent = getLockedSemesters().length;
    }

    renderActivities();
    renderProposal();
    updateSummary();
}
