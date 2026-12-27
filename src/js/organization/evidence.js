import { getAllActivities } from "../student/activities.js";
import { resolveEvidenceAppeal } from "../share/storage.js";

export const EVIDENCE_STORAGE_KEY = "drl_evidences";

const SEED_EVIDENCES = [
    {
        id: "EVI001",
        studentId: "ST001",
        studentName: "Nguyen Van A",
        activityId: "ACT001",
        activityName: "Voluntary Blood Donation Day",
        evidenceUrl: "https://drive.google.com/file/d/sample-blood-donation-cert",
        note: "Voluntary blood donation certificate (November drive)",
        submittedAt: "2026-11-28T09:15:00.000Z",
        status: "PENDING",
        reviewNote: ""
    }
];

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

export function getAllEvidences() {
    const raw = localStorage.getItem(EVIDENCE_STORAGE_KEY);
    if (raw !== null) {
        try {
            return JSON.parse(raw);
        } catch {
            // fallback below
        }
    }
    localStorage.setItem(EVIDENCE_STORAGE_KEY, JSON.stringify(SEED_EVIDENCES));
    return [...SEED_EVIDENCES];
}

function saveAllEvidences(list) {
    localStorage.setItem(EVIDENCE_STORAGE_KEY, JSON.stringify(list));
}

function resolveActivityName(evidence) {
    if (evidence.activityName) return evidence.activityName;
    const found = getAllActivities().find((a) => a.id === evidence.activityId);
    return found ? found.name : evidence.activityId;
}

function updatePendingCounter(list) {
    const pendingEl = document.getElementById("pendingEvidenceCount");
    if (pendingEl) {
        pendingEl.textContent = list.filter((e) => e.status === "PENDING").length;
    }
}

function renderEvidenceTable() {
    const tbody = document.getElementById("orgEvidenceTableBody");
    const filterEl = document.getElementById("evidenceStatusFilter");
    const selectedStatus = filterEl ? filterEl.value : "ALL";

    const allEvidences = getAllEvidences();
    updatePendingCounter(allEvidences);

    if (!tbody) return;

    const filtered =
        selectedStatus === "ALL"
            ? allEvidences
            : allEvidences.filter((e) => e.status === selectedStatus);

    if (filtered.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center; color:#6b7280;">No matching evidence found.</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = filtered
        .map((item) => {
            let badgeClass = "badge-pending";

            if (item.status === "APPROVED") {
                badgeClass = "badge-approved";
            } else if (item.status === "REJECTED") {
                badgeClass = "badge-rejected";
            } else if (item.status === "REQUIRES ADDITIONAL EVIDENCE") {
                badgeClass = "badge-pending";
            }

            const isUrl = /^https?:\/\//i.test(item.evidenceUrl);
            const proofHtml = isUrl
                ? `<a href="${escapeHtml(item.evidenceUrl)}" target="_blank" rel="noopener noreferrer" style="color:#2563eb; text-decoration:underline;">View evidence link ↗</a>`
                : `<span>📄 ${escapeHtml(item.evidenceUrl)}</span>`;

            return `
                <tr>
                    <td><strong>${escapeHtml(item.id)}</strong></td>
                    <td>
                        <strong>${escapeHtml(item.studentName || item.studentId)}</strong>
                        <div style="font-size:12px; color:#6b7280;">ID: ${escapeHtml(item.studentId)}</div>
                    </td>
                    <td>
                        <strong>${escapeHtml(resolveActivityName(item))}</strong>
                        <div style="font-size:12px; color:#6b7280;">(${escapeHtml(item.activityId)})</div>
                    </td>
                    <td>
                        <div>${proofHtml}</div>
                        ${item.note ? `<div style="font-size:12px; color:#4b5563; margin-top:4px;">Note: ${escapeHtml(item.note)}</div>` : ""}
                    </td>
                    <td>${new Date(item.submittedAt).toLocaleString("vi-VN")}</td>
                    <td>
                        <span class="badge ${badgeClass}">${escapeHtml(item.status)}</span>
                        ${item.reviewNote ? `<div style="font-size:12px; color:#4b5563; margin-top:4px;">Feedback: ${escapeHtml(item.reviewNote)}</div>` : ""}
                    </td>
                    <td>
                        <div class="action-group" style="display:flex; flex-direction:column; gap:6px; width:fit-content;">
                                        <div style="display:flex; gap:6px;">
                                            <button type="button" class="btn btn-success" style="flex:1; padding:6px 12px; font-size:13px; line-height:1.2; white-space:nowrap;" data-action="approve" data-id="${escapeHtml(item.id)}"> Approve </button>
                                            <button type="button" class="btn btn-danger" style="flex:1; padding:6px 12px; font-size:13px; line-height:1.2; white-space:nowrap;" data-action="reject" data-id="${escapeHtml(item.id)}"> Reject </button>
                                        </div>

                                        <button type="button" class="btn btn-secondary" style="padding:6px 12px; font-size:13px; line-height:1.2; white-space:nowrap;" data-action="request-additional" data-id="${escapeHtml(item.id)}"> Request Additional Evidence </button>
                        </div>
                    </td>
                </tr>
            `;
        })
        .join("");
}

export function initOrganizationEvidence() {
    const filterEl = document.getElementById("evidenceStatusFilter");
    const tbody = document.getElementById("orgEvidenceTableBody");

    filterEl?.addEventListener("change", renderEvidenceTable);

    tbody?.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-action]");
        if (!btn) return;

        const { action, id } = btn.dataset;
        const list = getAllEvidences();
        const target = list.find((item) => item.id === id);
        if (!target) return;

        if (target.status !== "PENDING") {
            alert("Only pending evidence can be reviewed.");
            return;
        }

        if (action === "approve") {
            const note = prompt(
                "Enter approval note (optional):",
                "Valid evidence"
            );

            if (note === null) return;

            const statusUpdatedAt = new Date().toISOString();

            target.status = "APPROVED";
            target.reviewNote = note.trim() || "Valid evidence";
            target.verifiedAt = statusUpdatedAt;
            target.statusUpdatedAt = statusUpdatedAt;
            target.verifiedBy = "ORG001";

            saveAllEvidences(list);
            resolveEvidenceAppeal(target, "APPROVED", "ORG001");

            renderEvidenceTable();
            alert(`Evidence ${id} approved!`);

        } else if (action === "reject") {
            const reason = prompt(
                "Enter rejection reason for the evidence (required):"
            );

            if (reason === null) return;

            if (!reason.trim()) {
                alert("Please enter a rejection reason.");
                return;
            }

            const statusUpdatedAt = new Date().toISOString();

            target.status = "REJECTED";
            target.reviewNote = reason.trim();
            target.reviewedAt = statusUpdatedAt;
            target.statusUpdatedAt = statusUpdatedAt;

            saveAllEvidences(list);
            resolveEvidenceAppeal(target, "REJECTED", "ORG001");

            renderEvidenceTable();
            alert(`Evidence ${id} rejected.`);

        } else if (action === "request-additional") {
            const reason = prompt(
                "Enter additional evidence request (required):"
            );

            if (reason === null) return;

            if (!reason.trim()) {
                alert("Please enter the additional evidence request.");
                return;
            }

            const statusUpdatedAt = new Date().toISOString();

            target.status = "REQUIRES ADDITIONAL EVIDENCE";
            target.reviewNote = reason.trim();
            target.reviewedAt = statusUpdatedAt;
            target.statusUpdatedAt = statusUpdatedAt;

            saveAllEvidences(list);
            resolveEvidenceAppeal(
                target,
                "REQUIRES ADDITIONAL EVIDENCE",
                "ORG001"
            );

            renderEvidenceTable();
            alert(`Requested additional evidence for ${id}.`);
        }
    });

    renderEvidenceTable();
}

