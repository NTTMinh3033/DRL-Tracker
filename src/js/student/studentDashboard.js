import { protectPage } from "../auth/authGuard.js";
import { ROLES } from "../auth/authConstants.js";

import { getAllActivities } from "./activities.js";
import {
    getRegistrationsByUser,
    getRegistrationCount
} from "./registration.js";

protectPage(ROLES.STUDENT);

const DEFAULT_USER_ID = "ST001";
const EVIDENCE_STORAGE_KEY = "drl_evidences";
const currentUser = getCurrentUser();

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

const registeredCountElement = document.getElementById("registeredCount");
const upcomingCountElement = document.getElementById("upcomingCount");
const availableCountElement = document.getElementById("availableCount");
const upcomingActivitiesElement = document.getElementById("upcomingActivities");
const profileNameElement = document.querySelector(".profile-info strong");
const profileAvatarElement = document.querySelector(".avatar");
const logoutLinkElement = document.querySelector(".logout-link");

if (profileNameElement) {
    profileNameElement.textContent = currentUser.name;
}

if (profileAvatarElement && currentUser.name) {
    profileAvatarElement.textContent = currentUser.name.trim().charAt(0).toUpperCase() || "S";
}

if (logoutLinkElement) {
    logoutLinkElement.addEventListener("click", () => {
        localStorage.removeItem("currentUser");
        sessionStorage.removeItem("currentUser");
    });
}

function getStudentActivities() {
    const registrations = getRegistrationsByUser(currentUser.id);
    const allActivities = getAllActivities();
    const activityMap = new Map(allActivities.map((activity) => [activity.id, activity]));

    return registrations
        .map((registration) => activityMap.get(registration.activityId))
        .filter(Boolean);
}

function renderUpcomingActivities(activities) {
    if (!upcomingActivitiesElement) return;

    if (activities.length === 0) {
        upcomingActivitiesElement.innerHTML = `
            <div class="empty-state">
                <h3>No upcoming activities</h3>
                <p>
                    You haven't registered for any upcoming activities.
                    Explore activities and join something new!
                </p>
                <a href="./activities.html">Discover Activities</a>
            </div>
        `;
        return;
    }

    upcomingActivitiesElement.innerHTML = activities
        .map((activity) => {
            const startDate = new Date(activity.startTime);

            const month = startDate.toLocaleString("en-US", {
                month: "short"
            });

            const day = startDate.getDate();

            const dateText = startDate.toLocaleString("en-US", {
                dateStyle: "medium"
            });

            const timeText = startDate.toLocaleTimeString("en-US", {
                hour: "2-digit",
                minute: "2-digit"
            });

            return `
                <article class="upcoming-item">
                    <div class="activity-date">
                        <span class="month">${month}</span>
                        <span class="day">${day}</span>
                    </div>

                    <div class="upcoming-details">
                        <h3>${activity.name}</h3>
                        <p class="activity-organization">
                            ${activity.organization}
                        </p>
                        <p>
                            ${dateText} · ${timeText}
                        </p>
                        <p>
                            Location: ${activity.location}
                        </p>
                    </div>

                    <span class="registered-badge">Registered</span>
                </article>
            `;
        })
        .join("");
}

function updateSummary() {
    const studentActivities = getStudentActivities();
    const allActivities = getAllActivities();
    const now = new Date();

    const upcomingActivities = studentActivities
        .filter((activity) => new Date(activity.startTime) > now)
        .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

    const availableActivities = allActivities.filter((activity) => {
        const currentCount = getRegistrationCount(activity.id);

        return (
            (activity.status === "OPEN" || activity.status === "Approved") &&
            new Date(activity.registrationDeadline) > now &&
            currentCount < activity.capacity
        );
    });

    if (registeredCountElement) {
        registeredCountElement.textContent = studentActivities.length;
    }
    if (upcomingCountElement) {
        upcomingCountElement.textContent = upcomingActivities.length;
    }
    if (availableCountElement) {
        availableCountElement.textContent = availableActivities.length;
    }

    renderUpcomingActivities(upcomingActivities);
}

// =========================
// UC02: EVIDENCE SUBMISSION & TRACKING
// =========================

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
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
            activityId: "ACT001",
            activityName: "Ngày hội hiến máu tình nguyện",
            evidenceUrl: "https://drive.google.com/file/d/sample-blood-donation-cert",
            note: "Giấy chứng nhận hiến máu tình nguyện đợt tháng 11",
            submittedAt: "2026-11-28T09:15:00.000Z",
            status: "PENDING",
            reviewNote: ""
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
    const registeredIds = new Set(registrations.map((r) => r.activityId));

    const sorted = [...allActivities].sort((a, b) => {
        const aReg = registeredIds.has(a.id) ? 0 : 1;
        const bReg = registeredIds.has(b.id) ? 0 : 1;
        return aReg - bReg;
    });

    selectEl.innerHTML = `<option value="">-- Choose an activity --</option>`;
    sorted.forEach((act) => {
        const option = document.createElement("option");
        option.value = act.id;
        const tag = registeredIds.has(act.id) ? " [Registered]" : "";
        option.textContent = `${act.id} - ${act.name}${tag}`;
        selectEl.appendChild(option);
    });
}

function renderStudentEvidences() {
    const tbody = document.getElementById("studentEvidenceTableBody");
    if (!tbody) return;

    const all = getAllEvidences();
    const mine = all.filter((item) => item.studentId === currentUser.id);

    if (mine.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center; color:#6b7280;">Bạn chưa nộp minh chứng nào.</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = mine
        .map((item) => {
            let badgeClass = "ev-pending";
            if (item.status === "APPROVED") badgeClass = "ev-approved";
            if (item.status === "REJECTED") badgeClass = "ev-rejected";

            const isUrl = /^https?:\/\//i.test(item.evidenceUrl);
            const linkHtml = isUrl
                ? `<a href="${escapeHtml(item.evidenceUrl)}" target="_blank" rel="noopener noreferrer" style="color:#2563eb; text-decoration:underline;">View Proof ↗</a>`
                : `<span>📄 ${escapeHtml(item.evidenceUrl)}</span>`;

            return `
                <tr>
                    <td><strong>${escapeHtml(item.id)}</strong></td>
                    <td>${escapeHtml(item.activityName || item.activityId)}</td>
                    <td>${linkHtml}</td>
                    <td>${escapeHtml(item.note || "-")}</td>
                    <td>${new Date(item.submittedAt).toLocaleString("vi-VN")}</td>
                    <td><span class="ev-badge ${badgeClass}">${escapeHtml(item.status)}</span></td>
                    <td>${escapeHtml(item.reviewNote || "Waiting for review")}</td>
                </tr>
            `;
        })
        .join("");
}

function initEvidenceForm() {
    const form = document.getElementById("evidenceSubmitForm");
    const fileInput = document.getElementById("evidenceFileInput");
    const urlInput = document.getElementById("evidenceUrlInput");

    fileInput?.addEventListener("change", () => {
        if (fileInput.files && fileInput.files.length > 0 && !urlInput.value.trim()) {
            urlInput.value = fileInput.files[0].name;
        }
    });

    form?.addEventListener("submit", (e) => {
        e.preventDefault();

        const activityId = document.getElementById("evidenceActivitySelect").value;
        const evidenceUrl = urlInput.value.trim();
        const note = document.getElementById("evidenceNoteInput").value.trim();

        if (!activityId) {
            alert("Vui lòng chọn hoạt động cần nộp minh chứng.");
            return;
        }

        if (!evidenceUrl) {
            alert("Vui lòng nhập link hoặc chọn file minh chứng.");
            return;
        }

        const allEvidences = getAllEvidences();
        const duplicate = allEvidences.find(
            (item) =>
                item.studentId === currentUser.id &&
                item.activityId === activityId &&
                (item.status === "PENDING" || item.status === "APPROVED")
        );

        if (duplicate) {
            alert("Bạn đã nộp minh chứng cho hoạt động này rồi (đang chờ duyệt hoặc đã được duyệt).");
            return;
        }

        const allActivities = getAllActivities();
        const selectedAct = allActivities.find((a) => a.id === activityId);

        const newEvidence = {
            id: `EVI${String(Date.now()).slice(-4)}`,
            studentId: currentUser.id,
            studentName: currentUser.name,
            activityId,
            activityName: selectedAct ? selectedAct.name : activityId,
            evidenceUrl,
            note,
            submittedAt: new Date().toISOString(),
            status: "PENDING",
            reviewNote: ""
        };

        allEvidences.unshift(newEvidence);
        saveAllEvidences(allEvidences);

        form.reset();
        renderStudentEvidences();
        alert("Nộp minh chứng thành công! Trạng thái hiện tại: PENDING.");
    });
}

updateSummary();
populateActivityDropdown();
renderStudentEvidences();
initEvidenceForm();