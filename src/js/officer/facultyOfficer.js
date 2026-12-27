import { authService } from "../auth/authService.js";
import { protectPage } from "../auth/authGuard.js";
import { ROLES } from "../auth/authConstants.js";
import { calculatePredictedScore } from "../student/scoreCalculator.js";
import {
    getActivities,
    getAssessmentProposals,
    getAppeals,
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

function getEvidenceUrl(evidence) {
    if (evidence.evidenceUrl || evidence.evidenceLink) {
        return evidence.evidenceUrl || evidence.evidenceLink;
    }

    const evidenceId = evidence.evidenceId || evidence.id;

    if (!evidenceId) return "";

    const regularEvidence = JSON.parse(
        localStorage.getItem("drl_evidences") || "[]"
    );

    const regularRecord = regularEvidence.find(
        item => item.id === evidenceId
    );

    if (regularRecord) {
        return regularRecord.evidenceUrl || regularRecord.evidenceLink || "";
    }

    const exceptionalRecord = getExceptionalActivities().find(
        item => item.id === evidenceId
    );

    if (exceptionalRecord) {
        return exceptionalRecord.evidenceLink ||
            exceptionalRecord.evidenceUrl ||
            "";
    }

    return "";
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

    function openFacultyDetailsModal(title, subtitle, content) {
        document.getElementById("facultyDetailsTitle").textContent = title;
        document.getElementById("facultyDetailsSubtitle").textContent = subtitle;
        document.getElementById("facultyDetailsContent").innerHTML = content;

        const modal = document.getElementById("facultyDetailsModal");

        modal.classList.add("visible");
        modal.setAttribute("aria-hidden", "false");
        document.body.classList.add("modal-open");

        document.getElementById("closeFacultyDetailsModal").focus();
    }

    function closeFacultyDetailsModal() {
        const modal = document.getElementById("facultyDetailsModal");

        modal.classList.remove("visible");
        modal.setAttribute("aria-hidden", "true");
        document.body.classList.remove("modal-open");
    }

    function showExceptionalDetails(record) {
        const proof = record.evidenceLink || record.evidenceUrl || "";

        const content = `
            <section class="review-record-section">
                <strong>Activity Information</strong>

                <div class="review-evidence-item">
                    <div>
                        <strong>Activity Name:</strong>
                        ${escapeHtml(record.name || record.activityName || "Exceptional activity")}
                    </div>

                    <div>
                        <strong>Activity Date:</strong>
                        ${escapeHtml(record.activityDate || "Not provided")}
                    </div>

                    <div>
                        <strong>Organizing Unit:</strong>
                        ${escapeHtml(record.organization || "Not provided")}
                    </div>

                    <div>
                        <strong>Student:</strong>
                        ${escapeHtml(record.studentName || record.studentId)}
                    </div>

                    <div>
                        <strong>Semester:</strong>
                        ${escapeHtml(record.semester || "—")}
                    </div>
                </div>
            </section>

            <section class="review-record-section">
                <strong>Criteria Information</strong>

                <div class="review-evidence-item">
                    <div>
                        <strong>Student's Suggested Criteria:</strong>
                        ${escapeHtml(record.suggestedCriteriaId || record.assignedCriteria || "Not provided")}
                    </div>

                    <div>
                        <strong>Current Assigned Criteria:</strong>
                        ${escapeHtml(record.criteriaId || "Not assigned")}
                    </div>
                </div>
            </section>

            <section class="review-record-section">
                <strong>Description and Evidence</strong>

                <div class="review-evidence-item">
                    <p>${escapeHtml(record.description || "No description provided")}</p>

                    <div>
                        <strong>Evidence:</strong>
                        ${renderEvidenceLink(proof)}
                    </div>

                    <div>
                        <strong>Submitted At:</strong>
                        ${record.submittedAt
                            ? escapeHtml(new Date(record.submittedAt).toLocaleString("vi-VN"))
                            : "Not available"}
                    </div>

                    <div>
                        <strong>Faculty:</strong>
                        ${escapeHtml(record.facultyName || facultyName)}
                    </div>
                </div>
            </section>
        `;

        openFacultyDetailsModal(
            "Exceptional Activity Details",
            `${record.studentName || record.studentId} · ${record.semester || "Current semester"}`,
            content
        );
    }

    function showScoreBreakdown(studentId, studentName, semester) {
        const calculatedScore = calculatePredictedScore(studentId, semester);

        const criteriaDetails = calculatedScore.criteriaDetails || {};

        const evidenceHtml = Object.entries(criteriaDetails)
            .map(([criterion, evidences]) => {
                if (!evidences.length) return "";

                return `
                    <section class="review-record-section">
                        <strong>${escapeHtml(criterion)}</strong>

                        ${evidences.map(evidence => {
                            const evidenceUrl = getEvidenceUrl(evidence);

                            return `
                                <div class="review-evidence-item">
                                    <strong>${escapeHtml(evidence.name || "Unnamed evidence")}</strong>

                                    <div>
                                        Awarded Points:
                                        ${escapeHtml(evidence.awardedPoints ?? 0)}
                                    </div>

                                    <div>
                                        Status:
                                        ${escapeHtml(evidence.status || "—")}
                                    </div>

                                    <div>
                                        Source:
                                        ${escapeHtml(evidence.source || "—")}
                                    </div>

                                    <div>
                                        Organization:
                                        ${escapeHtml(evidence.organization || "—")}
                                    </div>

                                    <div>
                                        Date:
                                        ${evidence.timestamp
                                            ? escapeHtml(new Date(evidence.timestamp).toLocaleString("vi-VN"))
                                            : "—"}
                                    </div>

                                    <p>${escapeHtml(evidence.description || "No description")}</p>

                                    <div>
                                        <strong>Evidence:</strong>
                                        ${renderEvidenceLink(evidenceUrl)}
                                    </div>
                                </div>
                            `;
                        }).join("")}
                    </section>
                `;
            })
            .join("");

        openFacultyDetailsModal(
            "Student Score Breakdown",
            `${studentName || studentId} · ${semester}`,
            evidenceHtml || "<p>No valid evidence for this semester.</p>"
        );
    }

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
                    <td>${escapeHtml(activity.criteriaId || "—")}</td>
                    <td>${renderStatus(activity.status)}</td>
                    <td><div class="officer-inline-form"><input class="officer-input" data-reason type="text" placeholder="Reason required to reject" aria-label="Rejection reason for ${escapeHtml(activity.name)}"><div class="officer-actions"><button class="officer-button success" data-action="approve-activity" type="button">Approve</button><button class="officer-button danger" data-action="reject-activity" type="button">Reject</button></div></div></td>
                </tr>
            `).join("")
            : `<tr><td class="officer-empty" colspan="6">No faculty activities are awaiting approval.</td></tr>`;
    }

    //UC11
    function renderExceptionalActivities() {
        const records = getExceptionalActivities().filter((record) =>
            record.status === "PENDING" &&
            (!record.facultyId || record.facultyId === facultyId)
        );

        document.getElementById("pendingExceptionalCount").textContent =
            records.length;

        exceptionalBody.innerHTML = records.length
            ? records.map((record) => {
                const proof = record.evidenceLink || record.evidenceUrl || "";

                const safeLink = /^https?:\/\//i.test(proof)
                    ? `<a href="${escapeHtml(proof)}"
                        target="_blank"
                        rel="noopener noreferrer">
                        Open evidence ↗
                    </a>`
                    : escapeHtml(proof || "No evidence link");

                const criteriaOptions = [
                    "ACADEMIC",
                    "VOLUNTEER",
                    "SPORTS",
                    "CULTURAL",
                ];

                return `
                    <tr data-id="${escapeHtml(record.id)}">
                        <td>
                            <strong>${escapeHtml(
                                record.studentName || record.studentId
                            )}</strong>

                            <div class="officer-note">
                                ${escapeHtml(record.studentId)}
                                · ${escapeHtml(record.semester || "Current semester")}
                            </div>

                            <p>
                                ${escapeHtml(record.name || record.activityName || "Exceptional activity")}
                            </p>

                            <button
                                class="officer-button primary"
                                data-action="view-exception-details"
                                type="button"
                            >
                                View Details
                            </button>
                            <p> ${escapeHtml(record.name || record.activityName || "Exceptional activity")} </p>
                        </td>

                        <td>
                            ${safeLink}
                        </td>

                        <td>
                            <div class="officer-inline-form">
                                <label class="officer-note">Confirmed criterion</label>

                                <select
                                    class="officer-select"
                                    data-criteria
                                    aria-label="Officer confirmed criterion"
                                >
                                    <option value="">Select criterion</option>

                                    ${criteriaOptions.map((item) => `
                                        <option
                                            value="${item}"
                                            ${item === (
                                                record.criteriaId ||
                                                record.suggestedCriteriaId ||
                                                record.assignedCriteria
                                            ) ? "selected" : ""}
                                        >
                                            ${item}
                                        </option>
                                    `).join("")}
                                </select>
                            </div>
                        </td>

                        <td>
                            <input
                                class="officer-input"
                                data-reason
                                type="text"
                                placeholder="Required for request / reject"
                                aria-label="Review reason"
                            >
                        </td>

                        <td>
                            ${renderStatus(
                                record.status === "INVALID" &&
                                appeals.some((appeal) =>
                                    appeal.targetType === "EXCEPTIONAL_ACTIVITY" &&
                                    appeal.targetId === record.id &&
                                    appeal.status === "PENDING"
                                )
                                    ? "PENDING"
                                    : record.status
                            )}
                        </td>

                        <td>
                            <div class="officer-inline-form">
                                <button
                                    class="officer-button success"
                                    data-action="verify-exception"
                                    type="button"
                                >
                                    Verify &amp; Award
                                </button>

                                <button
                                    class="officer-button warning"
                                    data-action="request-evidence"
                                    type="button"
                                >
                                    Request Evidence
                                </button>

                                <button
                                    class="officer-button danger"
                                    data-action="reject-exception"
                                    type="button"
                                >
                                    Reject
                                </button>
                            </div>
                        </td>
                    </tr>
                `;
            }).join("")
            : `<tr>
                <td class="officer-empty" colspan="6">
                    No exceptional activities are awaiting verification.
                </td>
            </tr>`;
    }

    function renderSemesterOptions() {
        const scoreSemesters = getScores()
            .filter((score) => score.facultyId === facultyId)
            .map((score) => score.semester);

        const proposalSemesters = getAssessmentProposals()
            .filter((proposal) => proposal.facultyId === facultyId)
            .map((proposal) => proposal.semester);

        const semesters = [...new Set([
            ...scoreSemesters,
            ...proposalSemesters
        ])]
            .filter(Boolean)
            .sort()
            .reverse();

        const current = semesterSelect.value;

        semesterSelect.innerHTML = semesters.length
            ? semesters.map((semester) => `
                <option value="${escapeHtml(semester)}">
                    ${escapeHtml(semester)}
                </option>
            `).join("")
            : `<option value="">No semesters available</option>`;

        if (semesters.includes(current)) {
            semesterSelect.value = current;
        }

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
                const calculatedScore = calculatePredictedScore(
                    score.studentId,
                    semester
                );

                const predictedScore = calculatedScore.predictedScore;

                const breakdown = Object.entries(
                    calculatedScore.criteriaBreakdown || {}
                )
                    .map(([criterion, points]) =>
                        `<div>${escapeHtml(criterion)}: ${escapeHtml(points)} points</div>`
                    )
                    .join("") || "<div>—</div>";



                const proposed = score.facultyProposedScore ?? predictedScore;

                return `
                    <tr data-student-id="${escapeHtml(score.studentId)}">
                        <td>
                            <strong>${escapeHtml(score.studentName || score.studentId)}</strong>
                            <div class="officer-note">${escapeHtml(score.studentId)}</div>
                        </td>

                        <td>
                            ${breakdown}
                            <button
                                class="officer-button primary"
                                data-action="view-score-breakdown"
                                type="button"
                            >
                                View Breakdown
                            </button>
                        </td>

                        <td>${escapeHtml(predictedScore)}</td>

                        <td>
                            <input
                                class="officer-input"
                                data-score
                                type="number"
                                min="0"
                                max="${escapeHtml(calculatedScore.maxTotalScore ?? 100)}"
                                step="0.5"
                                value="${escapeHtml(proposed)}"
                                aria-label="Proposed score for ${escapeHtml(score.studentName || score.studentId)}"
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
                                data-action="save-faculty-score"
                                type="button"
                                ${editable ? "" : "disabled"}
                            >
                                Save Adjustment
                            </button>
                        </td>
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
        if (button.dataset.action === "view-exception-details") {
            const row = button.closest("tr");

            const record = getExceptionalActivities().find(
                item => item.id === row.dataset.id
            );

            if (!record) {
                showError("Could not find the selected exceptional activity.");
                return;
            }

            showExceptionalDetails(record);
            return;
        }
        const row = button.closest("tr");
        const action = button.dataset.action;
        let decision;
        let details;
        if (action === "verify-exception") {
            decision = "VALID";

            const criteriaId = row.querySelector("[data-criteria]").value;

            if (!criteriaId) {
                showError("Please select a criterion.");
                return;
            }

            details = { criteriaId };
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
        const button = event.target.closest("button[data-action]");

        if (!button) return;

        if (button.dataset.action === "view-score-breakdown") {
            const row = button.closest("tr");
            const studentId = row.dataset.studentId;
            const semester = semesterSelect.value;

            const score = getScores().find(item =>
                item.studentId === studentId &&
                item.semester === semester &&
                item.facultyId === facultyId
            );

            if (!score) {
                showError("Could not find the selected student's score.");
                return;
            }

            showScoreBreakdown(
                studentId,
                score.studentName,
                semester
            );

            return;
        }

        if (button.dataset.action !== "save-faculty-score") return;

        const row = button.closest("tr");
        const studentId = row.dataset.studentId;
        const semester = semesterSelect.value;

        const score = getScores().find((item) =>
            item.studentId === studentId &&
            item.semester === semester &&
            item.facultyId === facultyId
        );

        if (!score) {
            showError("Could not find the selected student's score.");
            return;
        }

        const proposed = row.querySelector("[data-score]").value;
        const reason = row.querySelector("[data-reason]").value;

        try {
            clearError();

            // Lấy lại kết quả mới nhất từ UC03
            const calculatedResult = calculatePredictedScore(
                studentId,
                semester
            );

            // Không cần lưu nếu điểm đề xuất không thay đổi
            const currentProposed = Number(
                score.facultyProposedScore ?? calculatedResult.predictedScore
            );

            if (Number(proposed) === currentProposed) {
                return;
            }

            updateFacultyProposedScore(
                studentId,
                proposed,
                reason,
                user,
                semester,
                facultyId,
                calculatedResult
            );

            renderScores();
        } catch (error) {
            showError(error.message);
        }
    });

    document.getElementById("closeFacultyDetailsModal")
        .addEventListener("click", closeFacultyDetailsModal);

    document.getElementById("closeFacultyDetailsButton")
        .addEventListener("click", closeFacultyDetailsModal);

    document.querySelector("#facultyDetailsModal [data-close-modal]")
        .addEventListener("click", closeFacultyDetailsModal);

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeFacultyDetailsModal();
        }
    });

    semesterSelect.addEventListener("change", renderScores);

    document.getElementById("proposeResultsButton").addEventListener("click", () => {
        try {
            clearError();

            const semester = semesterSelect.value;

            const scores = getScores().filter((score) =>
                score.facultyId === facultyId &&
                score.semester === semester
            );

            // Tính lại điểm cho tất cả sinh viên bằng UC03
            const calculatedResults = scores.map((score) => {
                const result = calculatePredictedScore(
                    score.studentId,
                    semester
                );

                return {
                    studentId: score.studentId,
                    predictedScore: result.predictedScore,
                    criteriaBreakdown: result.criteriaBreakdown
                };
            });

            submitFacultyProposal(
                semester,
                facultyId,
                facultyName,
                user,
                calculatedResults
            );

            renderScores();
        } catch (error) {
            showError(error.message);
        }
    });

    renderActivities();
    renderExceptionalActivities();
    renderScores();

    // Auto reload when University Officer updates assessment results
    let reloadTimer = null;

    // Auto-refresh pending activities when Organization updates activities in another tab
    window.addEventListener("storage", (event) => {
        if (event.key === "activities") {
            renderActivities();
        }

        if (event.key === "exceptionalActivities") {
            renderExceptionalActivities();
        }

        const watchedKeys = [
            "assessmentProposals",
            "scores"
        ];

        if (!watchedKeys.includes(event.key)) return;
        clearTimeout(reloadTimer);

        reloadTimer = setTimeout(() => {
            window.location.reload();
        }, 300);
    });

}
