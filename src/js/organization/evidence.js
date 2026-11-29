import { getAllActivities } from "../student/activities.js";

export const EVIDENCE_STORAGE_KEY = "drl_evidences";

const SEED_EVIDENCES = [
    {
        id: "EVI001",
        studentId: "ST001",
        studentName: "Nguyen Van A",
        activityId: "ACT001",
        activityName: "Ngày hội hiến máu tình nguyện",
        evidenceUrl: "https://drive.google.com/file/d/sample-blood-donation-cert",
        note: "Giấy chứng nhận hiến máu tình nguyện đợt tháng 11",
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
            // fallback bên dưới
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
                <td colspan="7" style="text-align:center; color:#6b7280;">Không có minh chứng nào phù hợp.</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = filtered
        .map((item) => {
            let badgeClass = "badge-pending";
            if (item.status === "APPROVED") badgeClass = "badge-approved";
            if (item.status === "REJECTED") badgeClass = "badge-rejected";

            const isUrl = /^https?:\/\//i.test(item.evidenceUrl);
            const proofHtml = isUrl
                ? `<a href="${escapeHtml(item.evidenceUrl)}" target="_blank" rel="noopener noreferrer" style="color:#2563eb; text-decoration:underline;">Xem link minh chứng ↗</a>`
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
                        <div class="action-group">
                            <button type="button" class="btn btn-success" data-action="approve" data-id="${escapeHtml(item.id)}">Approve</button>
                            <button type="button" class="btn btn-danger" data-action="reject" data-id="${escapeHtml(item.id)}">Reject</button>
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

        if (action === "approve") {
            const note = prompt("Nhập ghi chú duyệt (có thể bỏ trống):", "Minh chứng hợp lệ");
            if (note === null) return;
            target.status = "APPROVED";
            target.reviewNote = note.trim() || "Minh chứng hợp lệ";
            target.reviewedAt = new Date().toISOString();
            saveAllEvidences(list);
            renderEvidenceTable();
            alert(`Đã duyệt minh chứng ${id}!`);
        } else if (action === "reject") {
            const reason = prompt("Nhập lý do từ chối minh chứng (bắt buộc):");
            if (reason === null) return;
            if (!reason.trim()) {
                alert("Vui lòng nhập lý do từ chối.");
                return;
            }
            target.status = "REJECTED";
            target.reviewNote = reason.trim();
            target.reviewedAt = new Date().toISOString();
            saveAllEvidences(list);
            renderEvidenceTable();
            alert(`Đã từ chối minh chứng ${id}.`);
        }
    });

    renderEvidenceTable();
}