import { authService } from "../auth/authService.js";
import { protectPage } from "../auth/authGuard.js";
import { ROLES } from "../auth/authConstants.js";
import {
    approveOfficialScores,
    getActivities,
    getAssessmentProposals,
    getExceptionalActivities,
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

function getStudentReviewRecords(studentId, semester) {
    const activities = getActivities();
    const activityMap = new Map(
        activities.map(activity => [activity.id, activity])
    );

    const regularEvidence = JSON.parse(
        localStorage.getItem("drl_evidences") || "[]"
    ).filter(evidence =>
        evidence.studentId === studentId &&
        evidence.semester === semester
    );

    const exceptionalEvidence = getExceptionalActivities().filter(record =>
        record.studentId === studentId &&
        record.semester === semester
    );

    const universityActivityResults = regularEvidence.filter(evidence => {
        const activity = activityMap.get(evidence.activityId);
        return activity && getActivityLevel(activity) === "UNIVERSITY";
    });

    return {
        regularEvidence,
        exceptionalEvidence,
        universityActivityResults,
        activityMap
    };
}

function renderEvidenceLink(url) {
    if (!url) return "No evidence link";

    try {
        const parsed = new URL(url);
        if (!["http:", "https:"].includes(parsed.protocol)) {
            return escapeHtml(url);
        }

        return `<a href="${escapeHtml(parsed.href)}"
                   target="_blank"
                   rel="noopener noreferrer">View evidence</a>`;
    } catch {
        return escapeHtml(url);
    }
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
                    <td>${escapeHtml(activity.criteriaId || "—")}</td>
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

    function openStudentRecordsModal(student, proposal) {
        const records = getStudentReviewRecords(
            student.studentId,
            proposal.semester
        );

        const regularEvidenceHtml = records.regularEvidence.length
            ? records.regularEvidence.map(evidence => {
                const activity = records.activityMap.get(evidence.activityId);

                return `
                    <div class="review-evidence-item">
                        <strong>${escapeHtml(evidence.activityName || activity?.name || "Activity")}</strong>
                        <div>Status: ${escapeHtml(evidence.status || "—")}</div>
                        <div>Criteria: ${escapeHtml(evidence.criteriaId || activity?.criteriaId || "—")}</div>
                        <div>Submitted: ${escapeHtml(evidence.submittedAt || "—")}</div>
                        <div>${renderEvidenceLink(evidence.evidenceUrl)}</div>
                        <div>Note: ${escapeHtml(evidence.note || "—")}</div>
                        ${evidence.reviewNote
                            ? `<div>Review note: ${escapeHtml(evidence.reviewNote)}</div>`
                            : ""}
                    </div>
                `;
            }).join("")
            : "<p>No regular evidence found.</p>";

        const exceptionalHtml = records.exceptionalEvidence.length
            ? records.exceptionalEvidence.map(record => `
                <div class="review-evidence-item">
                    <strong>${escapeHtml(record.name || "Exceptional activity")}</strong>
                    <div>Status: ${escapeHtml(record.status || "—")}</div>
                    <div>Criteria: ${escapeHtml(record.criteriaId || record.assignedCriteria || "Not assigned")}</div>
                    <div>Organization: ${escapeHtml(record.organization || "—")}</div>
                    <div>Description: ${escapeHtml(record.description || "—")}</div>
                    <div>Activity date: ${escapeHtml(record.activityDate || "—")}</div>
                    <div>${renderEvidenceLink(record.evidenceLink)}</div>
                    ${record.reviewNote
                        ? `<div>Review note: ${escapeHtml(record.reviewNote)}</div>`
                        : ""}
                </div>
            `).join("")
            : "<p>No exceptional records found.</p>";

        const universityResultsHtml = records.universityActivityResults.length
            ? records.universityActivityResults.map(evidence => {
                const activity = records.activityMap.get(evidence.activityId);

                return `
                    <div class="review-evidence-item">
                        <strong>${escapeHtml(activity?.name || evidence.activityName || "University activity")}</strong>
                        <div>Status: ${escapeHtml(evidence.status || "—")}</div>
                        <div>Criteria: ${escapeHtml(evidence.criteriaId || activity?.criteriaId || "—")}</div>
                        <div>${renderEvidenceLink(evidence.evidenceUrl)}</div>
                    </div>
                `;
            }).join("")
            : "<p>No university-level activity results found.</p>";

        document.getElementById("studentRecordsTitle").textContent =
            `Supporting Records — ${student.studentName || student.studentId}`;

        document.getElementById("studentRecordsSubtitle").textContent =
            `${student.studentId} · ${proposal.facultyName || proposal.facultyId} · ${proposal.semester}`;

        document.getElementById("studentRecordsContent").innerHTML = `
            <section class="review-record-section">
                <strong>Regular Evidence (${records.regularEvidence.length})</strong>
                ${regularEvidenceHtml}
            </section>

            <section class="review-record-section">
                <strong>Exceptional Records (${records.exceptionalEvidence.length})</strong>
                ${exceptionalHtml}
            </section>

            <section class="review-record-section">
                <strong>University-level Activity Results (${records.universityActivityResults.length})</strong>
                ${universityResultsHtml}
            </section>
        `;

        const modal = document.getElementById("studentRecordsModal");
        modal.classList.add("visible");
        modal.setAttribute("aria-hidden", "false");
        document.body.classList.add("modal-open");

        document.getElementById("closeStudentRecordsModal").focus();
    }

    function closeStudentRecordsModal() {
        const modal = document.getElementById("studentRecordsModal");
        modal.classList.remove("visible");
        modal.setAttribute("aria-hidden", "true");
        document.body.classList.remove("modal-open");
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
        const editable = proposal?.status === "FACULTY RECOMMENDED";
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
                        <td>
                            <strong>${escapeHtml(student.studentName || student.studentId)}</strong>
                            <div class="officer-note">${escapeHtml(student.studentId)}</div>

                            <button
                                class="officer-button primary view-records-button"
                                data-action="view-records"
                                data-student-id="${escapeHtml(student.studentId)}"
                                type="button"
                            >View Records</button>
                        </td>

                        <td>${escapeHtml(student.predictedScore ?? "—")}</td>

                        <td>
                            <input
                                class="officer-input"
                                data-score
                                type="number"
                                min="0"
                                max="100"
                                step="0.5"
                                value="${escapeHtml(student.proposedScore ?? student.predictedScore ?? 0)}"
                                aria-label="University reviewed score for ${escapeHtml(student.studentName || student.studentId)}"
                                ${editable ? "" : "disabled"}
                            >
                        </td>

                        <td>
                            <input
                                class="officer-input"
                                data-reason
                                type="text"
                                placeholder="Required if score changes"
                                aria-label="Score adjustment reason"
                                ${editable ? "" : "disabled"}
                            >
                        </td>

                        <td>
                            <button
                                class="officer-button primary"
                                data-action="save-university-score"
                                type="button"
                                ${editable ? "" : "disabled"}
                            >Save Adjustment</button>
                        </td>
                    </tr>
                `).join("")
                : `<tr><td class="officer-empty" colspan="5">No students found in this proposal.</td></tr>`;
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
        const button = event.target.closest("button[data-action]");
        if (!button) return;

        if (button.dataset.action === "view-records") {
            const proposal = getAssessmentProposals()
                .find(item => item.id === proposalSelect.value);

            const student = proposal?.students?.find(item =>
                item.studentId === button.dataset.studentId
            );

            if (!proposal || !student) {
                showError("Could not find the selected student's records.");
                return;
            }

            openStudentRecordsModal(student, proposal);
            return;
        }

        if (button.dataset.action !== "save-university-score") return;

        const row = button.closest("tr");

        const current = getAssessmentProposals()
            .find(proposal => proposal.id === proposalSelect.value)
            ?.students?.find(student =>
                student.studentId === row.dataset.studentId
            );

        if (!current) {
            showError("Could not find the selected student's proposal.");
            return;
        }

        const newScore = row.querySelector("[data-score]").value;

        if (
            Number(newScore) ===
            Number(current.proposedScore ?? current.predictedScore ?? 0)
        ) return;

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

    document.getElementById("closeStudentRecordsModal")
        .addEventListener("click", closeStudentRecordsModal);

    document.getElementById("closeStudentRecordsButton")
        .addEventListener("click", closeStudentRecordsModal);

    document.querySelector("#studentRecordsModal [data-close-modal]")
        .addEventListener("click", closeStudentRecordsModal);

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeStudentRecordsModal();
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

    // Auto-refresh pending activities when Organization updates activities in another tab
    window.addEventListener("storage", (event) => {
        if (event.key === "activities") {
            renderActivities();
        }

        // Faculty submits or updates an assessment proposal
        if (event.key === "assessmentProposals") {
            renderProposal();
            updateSummary();
        }

        // Faculty updates proposed scores
        if (event.key === "scores") {
            renderProposal();
            updateSummary();
        }
    });
}
