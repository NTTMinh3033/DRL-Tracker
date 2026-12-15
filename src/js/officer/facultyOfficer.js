import { authService } from "../auth/authService.js";
import { protectPage } from "../auth/authGuard.js";
import { ROLES } from "../auth/authConstants.js";
import {
    getActivities,
    getAssessmentProposals,
    getExceptionalActivities,
    getScores,
    initializeSeedData,
    reviewActivity,
    reviewExceptionalActivity,
    submitFacultyProposal,
    updateFacultyProposedScore
} from "../share/storage.js";

if (protectPage(ROLES.FACULTY_OFFICER)) {
    initializeSeedData();
    initFacultyOfficer();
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
    if (status === "Approved" || status === "VALID") style = "approved";
    if (status === "Draft" || status === "INVALID" || status === "RETURNED TO FACULTY") style = "draft";
    return `<span class="officer-status ${style}">${escapeHtml(status)}</span>`;
}

function getActivityLevel(activity) {
    const level = String(activity.approvalLevel || activity.managementLevel || activity.level || "").toUpperCase();
    if (level.includes("UNIVERSITY") || level.includes("SCHOOL") || level.includes("TRƯỜNG")) {
        return "UNIVERSITY";
    }
    return "FACULTY";
}

function getCurrentProposal(proposals, facultyId, semester) {
    return proposals.find((proposal) =>
        proposal.facultyId === facultyId && proposal.semester === semester
    );
}

function initFacultyOfficer() {
    const user = authService.getCurrentUser();
    const facultyId = user.facultyId || "FAC-CS";
    const facultyName = "Khoa Công nghệ thông tin";
    const name = user.name || "Faculty Officer";
    const semesterSelect = document.getElementById("facultySemesterSelect");
    const activityBody = document.getElementById("facultyActivityBody");
    const exceptionalBody = document.getElementById("exceptionalActivityBody");
    const scoreBody = document.getElementById("facultyScoreBody");

    document.getElementById("officerName").textContent = name;
    document.getElementById("officerAvatar").textContent = name.trim().charAt(0).toUpperCase() || "F";
    document.getElementById("facultyName").textContent = facultyName;
    document.getElementById("logoutLink").addEventListener("click", () => {
        authService.logout();
        localStorage.removeItem("currentUser");
        sessionStorage.removeItem("currentUser");
    });

    function renderActivities() {
        const activities = getActivities().filter((activity) =>
            activity.status === "Pending Approval" &&
            getActivityLevel(activity) === "FACULTY" &&
            (!activity.facultyId || activity.facultyId === facultyId)
        );
        document.getElementById("pendingActivityCount").textContent = activities.length;
        activityBody.innerHTML = activities.length
            ? activities.map((activity) => `
                <tr data-id="${escapeHtml(activity.id)}">
                    <td><strong>${escapeHtml(activity.name)}</strong><div class="officer-note">${escapeHtml(activity.id)}</div><p>${escapeHtml(activity.description || "")}</p></td>
                    <td>${escapeHtml(activity.organization || activity.facultyName || facultyName)}<div class="officer-note">Faculty-level</div></td>
                    <td>${activity.startTime ? escapeHtml(new Date(activity.startTime).toLocaleString("vi-VN")) : "—"}<div class="officer-note">${escapeHtml(activity.location || "")}</div></td>
                    <td>${escapeHtml((activity.criteria || []).join(", ") || "—")}</td>
                    <td>${renderStatus(activity.status)}</td>
                    <td><div class="officer-inline-form"><input class="officer-input" data-reason type="text" placeholder="Reason required to reject" aria-label="Rejection reason for ${escapeHtml(activity.name)}"><div class="officer-actions"><button class="officer-button success" data-action="approve-activity" type="button">Approve</button><button class="officer-button danger" data-action="reject-activity" type="button">Reject</button></div></div></td>
                </tr>
            `).join("")
            : `<tr><td class="officer-empty" colspan="6">No faculty activities are awaiting approval.</td></tr>`;
    }

    function renderExceptionalActivities() {
        const records = getExceptionalActivities().filter((record) =>
            record.status === "PENDING" && (!record.facultyId || record.facultyId === facultyId)
        );
        document.getElementById("pendingExceptionalCount").textContent = records.length;
        exceptionalBody.innerHTML = records.length
            ? records.map((record) => {
                const proof = record.evidenceLink || record.evidenceUrl || "";
                const safeLink = /^https?:\/\//i.test(proof)
                    ? `<a href="${escapeHtml(proof)}" target="_blank" rel="noopener noreferrer">Open evidence ↗</a>`
                    : escapeHtml(proof || "No evidence link");
                return `
                    <tr data-id="${escapeHtml(record.id)}">
                        <td><strong>${escapeHtml(record.studentName || record.studentId)}</strong><div class="officer-note">${escapeHtml(record.studentId)} · ${escapeHtml(record.semester || "Current semester")}</div><p>${escapeHtml(record.name || record.activityName || "Exceptional activity")}</p></td>
                        <td>${safeLink}<p>${escapeHtml(record.description || record.note || "")}</p></td>
                        <td><div class="officer-inline-form"><select class="officer-select" data-criteria aria-label="Assigned criterion"><option value="">Select criterion</option>${["ACADEMIC", "VOLUNTEER", "SPORTS", "CULTURAL", "LEADERSHIP"].map((item) => `<option value="${item}">${item}</option>`).join("")}</select><input class="officer-input" data-points type="number" min="0" step="0.5" placeholder="Points awarded" aria-label="Points awarded"></div></td>
                        <td><input class="officer-input" data-reason type="text" placeholder="Required for request / reject" aria-label="Review reason"></td>
                        <td>${renderStatus(record.status)}</td>
                        <td><div class="officer-inline-form"><button class="officer-button success" data-action="verify-exception" type="button">Verify &amp; Award</button><button class="officer-button warning" data-action="request-evidence" type="button">Request Evidence</button><button class="officer-button danger" data-action="reject-exception" type="button">Reject</button></div></td>
                    </tr>
                `;
            }).join("")
            : `<tr><td class="officer-empty" colspan="6">No exceptional activities are awaiting verification.</td></tr>`;
    }

    function renderSemesterOptions() {
        const semesters = [...new Set(getScores()
            .filter((score) => score.facultyId === facultyId)
            .map((score) => score.semester))]
            .sort()
            .reverse();
        const current = semesterSelect.value;
        semesterSelect.innerHTML = semesters.length
            ? semesters.map((semester) => `<option value="${escapeHtml(semester)}">${escapeHtml(semester)}</option>`).join("")
            : `<option value="">No semesters available</option>`;
        if (semesters.includes(current)) semesterSelect.value = current;
        return semesters;
    }

    function renderScores() {
        const semesters = renderSemesterOptions();
        const semester = semesterSelect.value;
        const scores = getScores().filter((score) =>
            score.facultyId === facultyId && score.semester === semester
        );
        const proposal = getCurrentProposal(getAssessmentProposals(), facultyId, semester);
        const editable = proposal?.status !== "FACULTY RECOMMENDED" &&
            proposal?.status !== "UNIVERSITY APPROVED";
        const statusNote = document.getElementById("facultyProposalState");
        if (proposal?.status === "FACULTY RECOMMENDED") {
            statusNote.textContent = "This semester has been proposed and is awaiting University review.";
        } else if (proposal?.status === "RETURNED TO FACULTY") {
            statusNote.textContent = `Returned by University: ${proposal.returnReason || "Please review and propose again."}`;
        } else if (proposal?.status === "UNIVERSITY APPROVED") {
            statusNote.textContent = "Official scores have been approved. This semester is locked.";
        } else {
            statusNote.textContent = "";
        }

        document.getElementById("studentScoreCount").textContent = scores.length;
        scoreBody.innerHTML = scores.length
            ? scores.map((score) => {
                const breakdown = Object.entries(score.criteriaBreakdown || {})
                    .map(([criterion, points]) => `${escapeHtml(criterion)}: ${escapeHtml(points)}`)
                    .join("<br>") || "—";
                const proposed = score.facultyProposedScore ?? score.predictedScore ?? 0;
                return `
                    <tr data-student-id="${escapeHtml(score.studentId)}">
                        <td><strong>${escapeHtml(score.studentName || score.studentId)}</strong><div class="officer-note">${escapeHtml(score.studentId)}</div></td>
                        <td>${breakdown}</td>
                        <td>${escapeHtml(score.predictedScore ?? 0)}</td>
                        <td><input class="officer-input" data-score type="number" min="0" max="100" step="0.5" value="${escapeHtml(proposed)}" aria-label="Proposed score for ${escapeHtml(score.studentName || score.studentId)}" ${editable ? "" : "disabled"}></td>
                        <td><input class="officer-input" data-reason type="text" placeholder="Required if score changes" aria-label="Score adjustment reason" ${editable ? "" : "disabled"}></td>
                        <td><button class="officer-button primary" data-action="save-faculty-score" type="button" ${editable ? "" : "disabled"}>Save Adjustment</button></td>
                    </tr>
                `;
            }).join("")
            : `<tr><td class="officer-empty" colspan="6">${semesters.length ? "No student scores for this semester." : "No student scores are available."}</td></tr>`;

        document.getElementById("proposeResultsButton").disabled =
            !scores.length || proposal?.status === "FACULTY RECOMMENDED" ||
            proposal?.status === "UNIVERSITY APPROVED";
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

    exceptionalBody.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;
        const row = button.closest("tr");
        const action = button.dataset.action;
        let decision;
        let details;
        if (action === "verify-exception") {
            decision = "VALID";
            details = {
                assignedCriteria: row.querySelector("[data-criteria]").value,
                awardedPoints: row.querySelector("[data-points]").value
            };
        } else {
            decision = action === "request-evidence" ? "REQUIRES ADDITIONAL EVIDENCE" : "INVALID";
            details = { reason: row.querySelector("[data-reason]").value };
        }

        try {
            clearError();
            reviewExceptionalActivity(row.dataset.id, decision, details, user);
            renderExceptionalActivities();
            renderScores();
        } catch (error) {
            showError(error.message);
        }
    });

    scoreBody.addEventListener("click", (event) => {
        const button = event.target.closest('button[data-action="save-faculty-score"]');
        if (!button) return;
        const row = button.closest("tr");
        const score = getScores().find((item) =>
            item.studentId === row.dataset.studentId &&
            item.semester === semesterSelect.value &&
            item.facultyId === facultyId
        );
        if (!score) {
            showError("Could not find the selected student's score.");
            return;
        }
        const proposed = row.querySelector("[data-score]").value;
        if (Number(proposed) === Number(score.facultyProposedScore ?? score.predictedScore ?? 0)) return;
        try {
            clearError();
            updateFacultyProposedScore(
                row.dataset.studentId,
                proposed,
                row.querySelector("[data-reason]").value,
                user,
                semesterSelect.value,
                facultyId
            );
            renderScores();
        } catch (error) {
            showError(error.message);
        }
    });

    semesterSelect.addEventListener("change", renderScores);
    document.getElementById("proposeResultsButton").addEventListener("click", () => {
        try {
            clearError();
            submitFacultyProposal(semesterSelect.value, facultyId, facultyName, user);
            renderScores();
        } catch (error) {
            showError(error.message);
        }
    });

    renderActivities();
    renderExceptionalActivities();
    renderScores();
}
