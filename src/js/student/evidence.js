import { getAllActivities } from "./activities.js";
import { getRegistrationsByUser } from "./registration.js";
import { submitExceptionalActivity,
    getExceptionalActivities,
    resubmitExceptionalActivity,
    submitAppeal,
    getAppeals,
    saveAppeals,
    recordAction
} from "../share/storage.js";

const DEFAULT_USER_ID = "ST001";
const EVIDENCE_STORAGE_KEY = "drl_evidences";

function getCurrentUser() {
    try {
        const raw =
            localStorage.getItem("currentUser") ||
            sessionStorage.getItem("currentUser");

        if (!raw) {
            return { id: DEFAULT_USER_ID, name: "Student" };
        }

        const parsed = JSON.parse(raw);

        return {
            id: parsed.id || parsed.userId || DEFAULT_USER_ID,
            name: parsed.name || parsed.fullName || "Student"
        };
    } catch {
        return { id: DEFAULT_USER_ID, name: "Student" };
    }
}

const currentUser = getCurrentUser();

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function isValidHttpUrl(url) {
    try {
        const parsed = new URL(url);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
        return false;
    }
}

function handleAppealSubmission(targetType, targetId) {
    const justification = prompt(
        "Enter your reason for appealing (required):"
    );

    if (justification === null) return;

    if (!justification.trim()) {
        alert("Please enter an appeal reason.");
        return;
    }

    const additionalProofUrl = prompt(
        "Enter an additional proof link (optional):",
        ""
    );

    if (additionalProofUrl === null) return;

    const trimmedProofUrl = additionalProofUrl.trim();

    if (trimmedProofUrl && !isValidHttpUrl(trimmedProofUrl)) {
        alert("Please enter a valid additional proof URL.");
        return;
    }

    try {
        const appeal = submitAppeal({
            studentId: currentUser.id,
            studentName: currentUser.name,
            targetType,
            targetId,
            justification: justification.trim(),
            additionalProofUrl: trimmedProofUrl
        });

        alert(
            `Appeal submitted successfully! Status: ${appeal.status || "PENDING"}.`
        );
    } catch (error) {
        console.error("Appeal submission failed:", error);
        alert(error.message);
    }
}

function initEvidenceForm() {
    const form = document.getElementById("evidenceSubmitForm");
    const urlInput = document.getElementById("evidenceUrlInput");
    const evidenceTable = document.getElementById("studentEvidenceTableBody");

    evidenceTable?.addEventListener("click", (e) => {
        const btn = e.target.closest('button[data-action="resubmit-evidence"]');
        if (!btn) return;

        const evidenceId = btn.dataset.id;
        const allEvidences = getAllEvidences();

        const target = allEvidences.find(
            (item) =>
                item.id === evidenceId &&
                item.studentId === currentUser.id &&
                item.status === "REQUIRES ADDITIONAL EVIDENCE"
        );

        if (!target) {
            alert("Evidence record for resubmission not found.");
            return;
        }

        const newEvidenceUrl = prompt(
            "Enter the additional evidence link:"
        );

        if (newEvidenceUrl === null) return;

        const trimmedUrl = newEvidenceUrl.trim();
        if (!trimmedUrl) {
            alert("Please enter an evidence link.");
            return;
        }

        if (!isValidHttpUrl(trimmedUrl)) {
            alert("Please enter a valid URL starting with http:// or https://.");
            return;
        }

        const additionalNote = prompt(
            "Enter an additional note (optional):",
            ""
        );

        if (additionalNote === null) return;
        const appeals = getAppeals();

        const linkedAppeal = target.appealId
            ? appeals.find((item) => item.id === target.appealId)
            : null;

        if (
            target.appealId &&
            (
                !linkedAppeal ||
                linkedAppeal.status !== "REQUIRES ADDITIONAL EVIDENCE"
            )
        ) {
            alert("The linked appeal is not available for resubmission.");
            return;
        }

        // Lưu lại phản hồi trước đó để không mất lịch sử xét duyệt.
        if (target.reviewNote) {
            target.reviewHistory = target.reviewHistory || [];
            target.reviewHistory.push({
                note: target.reviewNote,
                reviewedAt: target.reviewedAt || null
            });
        }

        target.evidenceUrl = trimmedUrl;

        if (additionalNote.trim()) {
            target.note = target.note
                ? `${target.note}\nAdditional: ${additionalNote.trim()}`
                : `Additional: ${additionalNote.trim()}`;
        }

        const statusUpdatedAt = new Date().toISOString();

        target.status = "PENDING";
        target.statusUpdatedAt = statusUpdatedAt;
        target.reviewNote = "";
        target.submittedAt = statusUpdatedAt;
        target.reviewedAt = null;
        target.verifiedAt = null;
        target.verifiedBy = null;

        if (linkedAppeal) {
            const resubmission = {
                evidenceUrl: trimmedUrl,
                note: additionalNote.trim(),
                submittedAt: statusUpdatedAt
            };

            linkedAppeal.resubmissionHistory =
                linkedAppeal.resubmissionHistory || [];

            linkedAppeal.resubmissionHistory.push(resubmission);

            linkedAppeal.additionalEvidenceUrl = trimmedUrl;
            linkedAppeal.additionalNote = additionalNote.trim();
            linkedAppeal.resubmittedAt = statusUpdatedAt;
            linkedAppeal.status = "PENDING";
            linkedAppeal.decision = null;
            linkedAppeal.reviewedAt = null;
            linkedAppeal.reviewedBy = null;

            saveAppeals(appeals);
            recordAction(
                {
                    action: "RESUBMIT_APPEAL_EVIDENCE",
                    entityType: "APPEAL",
                    entityId: linkedAppeal.id,
                    actorId: currentUser.id,
                    actorName: currentUser.name,
                    reason: "Student submitted additional evidence."
                },
                {
                    recipientId: linkedAppeal.recipientId,
                    recipientRole: linkedAppeal.recipientRole,
                    type: "APPEAL_RESUBMITTED",
                    title: "Additional Evidence Submitted",
                    message: `${currentUser.name} has submitted additional evidence for appeal ${linkedAppeal.id}.`,
                    relatedId: linkedAppeal.id
                }
            );
        }

        saveAllEvidences(allEvidences);
        renderStudentEvidences();

        alert("Evidence submitted successfully! Current status: PENDING.");
    });

    evidenceTable?.addEventListener("click", (e) => {
        const btn = e.target.closest(
            'button[data-action="appeal-evidence"]'
        );

        if (!btn) return;

        handleAppealSubmission(
            "REGULAR_EVIDENCE",
            btn.dataset.id
        );
    });

    form?.addEventListener("submit", (e) => {
        e.preventDefault();

        const activityId = document.getElementById("evidenceActivitySelect").value;
        const evidenceUrl = urlInput.value.trim();
        const note = document.getElementById("evidenceNoteInput").value.trim();

        if (!activityId) {
            alert("Please select an activity to submit evidence for.");
            return;
        }

        if (!evidenceUrl) {
            alert("Please enter an evidence link.");
            return;
        }

        if (!isValidHttpUrl(evidenceUrl)) {
            alert("Please enter a valid URL starting with http:// or https://.");
            urlInput.focus();
            return;
        }

        const allEvidences = getAllEvidences();
        const duplicate = allEvidences.find(
            (item) =>
                item.studentId === currentUser.id &&
                item.activityId === activityId &&
                (item.status === "PENDING" ||
                    item.status === "APPROVED" ||
                    item.status === "REQUIRES ADDITIONAL EVIDENCE")
        );

        if (duplicate) {
            alert("You have already submitted evidence for this activity.");
            return;
        }

        const allActivities = getAllActivities();
        const selectedAct = allActivities.find((a) => a.id === activityId);
        if (!selectedAct || !selectedAct.criteriaId) {
            alert("Selected activity does not have a valid scoring criterion.");
            return;
        }

        const newEvidence = {
            id: `EVI${String(Date.now()).slice(-4)}`,
            studentId: currentUser.id,
            studentName: currentUser.name,

            activityId,
            activityName: selectedAct ? selectedAct.name : activityId,
            criteriaId: selectedAct?.criteriaId || null,

            semester: "2026-Fall",

            evidenceUrl,
            note,
            submittedAt: new Date().toISOString(),

            status: "PENDING",
            statusUpdatedAt: null,
            reviewNote: "",
            verifiedAt: null,
            verifiedBy: null
        };

        allEvidences.unshift(newEvidence);
        saveAllEvidences(allEvidences);

        form.reset();
        renderStudentEvidences();
        alert("Evidence submitted successfully! Current status: PENDING.");
    });
}

function getAllEvidences() {
    const raw = localStorage.getItem(EVIDENCE_STORAGE_KEY);
    if (raw !== null) {
        try {
            return JSON.parse(raw);
        } catch {
            return [];
        }
    }
    const initialSeed = [
        {
            id: "EVI001",
            studentId: "ST001",
            studentName: "Nguyen Van A",

            activityId: "ACT-UNI-002",
            activityName: "Ngày hội hiến máu tình nguyện",
            criteriaId: "VOLUNTEER",

            semester: "2026-Fall",

            evidenceUrl: "https://drive.google.com/file/d/sample-blood-donation-cert",
            note: "Giấy chứng nhận hiến máu tình nguyện đợt tháng 11",

            submittedAt: "2026-11-28T09:15:00.000Z",

            status: "PENDING",
            reviewNote: "",

            verifiedAt: null,
            verifiedBy: null
        }
    ];
    localStorage.setItem(EVIDENCE_STORAGE_KEY, JSON.stringify(initialSeed));
    return initialSeed;
}

function saveAllEvidences(list) {
    localStorage.setItem(EVIDENCE_STORAGE_KEY, JSON.stringify(list));
}

function populateActivityDropdown() {
    const selectEl = document.getElementById("evidenceActivitySelect");
    if (!selectEl) return;

    const allActivities = getAllActivities();
    const registrations = getRegistrationsByUser(currentUser.id);

    const registeredIds = new Set(
        registrations.map((registration) => registration.activityId)
    );

    const allEvidences = getAllEvidences();

    const registeredActivities = allActivities.filter((activity) => {
        if (!registeredIds.has(activity.id)) {
            return false;
        }

        const hasExistingEvidence = allEvidences.some(
            (item) =>
                item.studentId === currentUser.id &&
                item.activityId === activity.id &&
                [
                    "PENDING",
                    "APPROVED",
                    "REQUIRES ADDITIONAL EVIDENCE"
                ].includes(item.status)
        );

        return !hasExistingEvidence;
    });

    selectEl.innerHTML = `
        <option value="">-- Choose a registered activity --</option>
    `;

    if (registeredActivities.length === 0) {
        selectEl.innerHTML += `
            <option value="" disabled>No registered activities available</option>
        `;
        return;
    }

    registeredActivities.forEach((activity) => {
        const option = document.createElement("option");
        option.value = activity.id;
        option.textContent = `${activity.id} - ${activity.name}`;
        selectEl.appendChild(option);
    });
}

function renderStudentEvidences() {
    const tbody = document.getElementById("studentEvidenceTableBody");
    if (!tbody) return;

    const all = getAllEvidences();

    const appeals = getAppeals().filter(
        (appeal) =>
            appeal.studentId === currentUser.id &&
            appeal.targetType === "REGULAR_EVIDENCE"
    );

    const mine = all.filter(
        (item) => item.studentId === currentUser.id
    );

    if (mine.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align:center; color:#6b7280;">
                    You have not submitted any evidence yet.
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = mine.map((item) => {
        let badgeClass = "ev-pending";

        if (item.status === "APPROVED") {
            badgeClass = "ev-approved";
        } else if (
            item.status === "REJECTED" ||
            item.status === "INVALID"
        ) {
            badgeClass = "ev-rejected";
        }

        const originalTargetId =
            item.originalTargetId ||
            item.originalEvidenceId ||
            item.id;

        const isAppealCopy = Boolean(item.originalEvidenceId);

        // Find all copies belonging to the same original evidence.
        const relatedRecords = mine.filter((record) =>
            (
                record.originalTargetId ||
                record.originalEvidenceId ||
                record.id
            ) === originalTargetId
        );

        const latestRecord = relatedRecords.reduce(
            (latest, record) => {
                if (!latest) return record;

                return new Date(record.submittedAt || 0).getTime() >
                    new Date(latest.submittedAt || 0).getTime()
                    ? record
                    : latest;
            },
            null
        );

        const isLatestRecord = latestRecord?.id === item.id;

        const relatedAppeals = appeals.filter(
            (appeal) =>
                (appeal.originalTargetId || appeal.targetId) ===
                originalTargetId
        );

        const hasPendingAppeal = relatedAppeals.some(
            (appeal) => appeal.status === "PENDING"
        );

        const hasReachedAppealLimit =
            relatedAppeals.length >= 5;

        const isUrl = /^https?:\/\//i.test(item.evidenceUrl || "");

        const linkHtml = isUrl
            ? `<a href="${escapeHtml(item.evidenceUrl)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  style="color:#2563eb; text-decoration:underline;">
                  View Proof ↗
               </a>`
            : `<span>📄 ${escapeHtml(item.evidenceUrl || "-")}</span>`;

        let actionHtml = "-";

        if (
            item.status === "REQUIRES ADDITIONAL EVIDENCE" &&
            (!isAppealCopy || isLatestCopy)
        ) {
            actionHtml = `
                <button
                    type="button"
                    class="btn btn-primary"
                    data-action="resubmit-evidence"
                    data-id="${escapeHtml(item.id)}">
                    Resubmit Evidence
                </button>
            `;
        } else if (
            isLatestRecord &&
            ["REJECTED", "INVALID"].includes(item.status)
        ) {
            if (hasPendingAppeal) {
                actionHtml = `
                    <span class="ev-badge ev-pending">
                        Appeal Pending
                    </span>
                `;
            } else if (hasReachedAppealLimit) {
                actionHtml = `
                    <span class="ev-badge ev-rejected">
                        Appeal Limit Reached
                    </span>
                `;
            } else {
                actionHtml = `
                    <button
                        type="button"
                        class="btn btn-danger"
                        data-action="appeal-evidence"
                        data-id="${escapeHtml(item.id)}">
                        Submit Appeal
                    </button>
                `;
            }
                } else if (
                    isAppealCopy &&
                    item.status === "PENDING"
                ){
                    actionHtml = `
                        <span class="ev-badge ev-pending">
                            Appeal Under Review
                        </span>
                    `;
            }

        return `
            <tr>
                <td><strong>${escapeHtml(item.id)}</strong></td>
                <td>${escapeHtml(item.activityName || item.activityId)}</td>
                <td>${linkHtml}</td>
                <td>${escapeHtml(item.note || "-")}</td>
                <td>
                    ${item.submittedAt
                        ? new Date(item.submittedAt).toLocaleString("vi-VN")
                        : "-"}
                </td>
                <td>
                    <span class="ev-badge ${badgeClass}">
                        ${escapeHtml(item.status)}
                    </span>
                </td>
                <td>${escapeHtml(item.reviewNote || "Waiting for review")}</td>
                <td>${actionHtml}</td>
            </tr>
        `;
    }).join("");
}

function renderStudentExceptionalEvidences() {
    const tbody = document.getElementById(
        "studentExceptionalEvidenceTableBody"
    );

    if (!tbody) return;

    const records = getExceptionalActivities().filter(
        (item) => item.studentId === currentUser.id
    );

    const appeals = getAppeals().filter(
        (appeal) =>
            appeal.studentId === currentUser.id &&
            appeal.targetType === "EXCEPTIONAL_ACTIVITY"
    );

    if (records.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="9" style="text-align:center; color:#6b7280;">
                    You have not submitted any exceptional activity yet.
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = records.map((item) => {
        const isAppealCopy = Boolean(
            item.originalExceptionalId ||
            item.originalEvidenceId
        );
        const originalTargetId = item.originalTargetId || item.id;

        const relatedAppeals = appeals.filter(
            (appeal) =>
                (appeal.originalTargetId || appeal.targetId) === originalTargetId
        );

        const hasPendingAppeal = relatedAppeals.some(
            (appeal) => appeal.status === "PENDING"
        );

        const hasApprovedAppeal = relatedAppeals.some(
            (appeal) =>
                appeal.status === "RESOLVED" &&
                appeal.decision === "VALID"
        );

        const hasReachedAppealLimit = relatedAppeals.length >= 5;

        const proof = item.evidenceLink || "";
        const isUrl = /^https?:\/\//i.test(proof);

        const linkHtml = isUrl
            ? `<a href="${escapeHtml(proof)}"
                  target="_blank"
                  rel="noopener noreferrer">
                  View Proof ↗
               </a>`
            : escapeHtml(proof || "-");

        let actionHtml = "-";

        if (item.status === "REQUIRES ADDITIONAL EVIDENCE") {
            actionHtml = `
                <button
                    type="button"
                    class="btn btn-primary"
                    data-action="resubmit-exception"
                    data-id="${escapeHtml(item.id)}">
                    Resubmit Evidence
                </button>
            `;
        } else if (item.status === "INVALID" && !isAppealCopy) {
            if (hasApprovedAppeal) {
                actionHtml = `
                    <span class="ev-badge ev-approved">
                        Appeal Approved
                    </span>
                `;
            } else if (hasPendingAppeal) {
                actionHtml = `
                    <span class="ev-badge ev-pending">
                        Appeal Submitted
                    </span>
                `;
            } else if (hasReachedAppealLimit) {
                actionHtml = `
                    <span class="ev-badge ev-rejected">
                        Appeal Limit Reached
                    </span>
                `;
            } else {
                actionHtml = `
                    <button
                        type="button"
                        class="btn btn-danger"
                        data-action="appeal-exception"
                        data-id="${escapeHtml(item.id)}">
                        Submit Appeal
                    </button>
                `;
            }
        }
        else if (isAppealCopy && item.status === "PENDING") {
            actionHtml = `
                <span class="ev-badge ev-pending">
                    Appeal Under Review
                </span>
            `;
        }

        return `
            <tr>
                <td><strong>${escapeHtml(item.id)}</strong></td>
                <td>${escapeHtml(item.name || "-")}</td>
                <td>
                    ${escapeHtml(item.activityDate || "-")}
                    <div>${escapeHtml(item.organization || "-")}</div>
                </td>
                <td>${escapeHtml(
                    item.criteriaId ||
                    item.suggestedCriteriaId ||
                    item.assignedCriteria ||
                    "-"
                )}</td>
                <td>${linkHtml}</td>
                <td>
                    ${item.submittedAt
                        ? new Date(item.submittedAt).toLocaleString("vi-VN")
                        : "-"}
                </td>
                <td>
                    <span class="ev-badge ${
                        item.status === "VALID"
                            ? "ev-approved"
                            : item.status === "INVALID"
                                ? "ev-rejected"
                                : "ev-pending"
                    }">
                        ${escapeHtml(item.status)}
                    </span>
                </td>
                <td>${escapeHtml(item.reviewNote || "No feedback")}</td>
                <td>${actionHtml}</td>
            </tr>
        `;
    }).join("");
}


function initExceptionalEvidenceForm() {
    const form = document.getElementById("exceptionalEvidenceForm");

    if (!form) return;

    form.addEventListener("submit", (e) => {
        e.preventDefault();

        const name = document.getElementById("exceptionalActivityName").value.trim();
        const date = document.getElementById("exceptionalActivityDate").value;
        const organization = document.getElementById("exceptionalOrganization").value.trim();
        const suggestedCriteriaId = document
            .getElementById("exceptionalCriteria")
            .value;
        const evidenceUrl = document.getElementById("exceptionalEvidenceUrl").value.trim();
        const description = document.getElementById("exceptionalDescription").value.trim();

        if (!name || !date || !organization || !suggestedCriteriaId  || !evidenceUrl) {
            alert("Please complete all required fields.");
            return;
        }

        // Validate evidence URL
        try {
            const parsedUrl = new URL(evidenceUrl);

            if (!["http:", "https:"].includes(parsedUrl.protocol)) {
                throw new Error("Invalid URL protocol.");
            }
        } catch {
            alert("Please enter a valid evidence URL.");
            return;
        }

        const record = {
            studentId: currentUser.id,
            studentName: currentUser.name,
            name,
            activityDate: date,
            organization,
            suggestedCriteriaId,
            criteriaId: null,
            description,
            evidenceLink: evidenceUrl,
            facultyId: "FAC-CS",
            facultyName: "Khoa Công nghệ thông tin",
            semester: "2026-Fall"
        };

        try {
            submitExceptionalActivity(record);

            form.reset();
            renderStudentExceptionalEvidences();

            alert("Exceptional activity evidence submitted successfully!");
        } catch (error) {
            console.error("Exceptional activity submission failed:", error);
            alert(error.message);
        }
    });
}

function initExceptionalEvidenceResubmission() {
    const tbody = document.getElementById(
        "studentExceptionalEvidenceTableBody"
    );

    if (!tbody) return;

    tbody.addEventListener("click", (e) => {
        const button = e.target.closest(
            'button[data-action="resubmit-exception"]'
        );

        if (!button) return;

        const exceptionalId = button.dataset.id;

        const evidenceLink = prompt(
            "Enter the revised evidence link:"
        );

        if (evidenceLink === null) return;

        if (!evidenceLink.trim()) {
            alert("Please enter an evidence link.");
            return;
        }

        const description = prompt(
            "Enter additional information (optional):",
            ""
        );

        if (description === null) return;

        try {
            resubmitExceptionalActivity(
                exceptionalId,
                currentUser.id,
                evidenceLink,
                description
            );

            renderStudentExceptionalEvidences();

            alert(
                "Exceptional activity resubmitted successfully! Status: PENDING."
            );
        } catch (error) {
            alert(error.message);
        }
    });
}

function initExceptionalAppealSubmission() {
    const tbody = document.getElementById(
        "studentExceptionalEvidenceTableBody"
    );

    if (!tbody) return;

    tbody.addEventListener("click", (e) => {
        const btn = e.target.closest(
            'button[data-action="appeal-exception"]'
        );

        if (!btn) return;

        handleAppealSubmission(
            "EXCEPTIONAL_ACTIVITY",
            btn.dataset.id
        );
    });
}

populateActivityDropdown();
renderStudentEvidences();
renderStudentExceptionalEvidences();
initExceptionalEvidenceResubmission();
initEvidenceForm();
initExceptionalEvidenceForm();
initExceptionalAppealSubmission();