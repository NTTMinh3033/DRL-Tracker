import {
    getRegistrationCount,
    isRegistered,
    registerActivity,
    cancelRegistration
} from "./registration.js";

// =========================
// MOCK DATA

export const activities = [
    {
        id: "ACT001",
        name: "Ngày hội hiến máu tình nguyện",
        description:
            "Tham gia hoạt động hiến máu tình nguyện nhằm hỗ trợ cộng đồng và lan tỏa tinh thần nhân ái.",
        organization: "Đoàn Hội Sinh viên",
        criteria: ["VOLUNTEER"],
        startTime: "2026-12-29T07:30:00",
        endTime: "2026-12-29T11:30:00",
        location: "HCMUS - Campus 1",
        capacity: 100,
        registeredCount: 65,
        registrationDeadline: "2026-12-12T23:59:00",
        status: "OPEN",
    },
    {
        id: "ACT002",
        name: "Workshop Định hướng nghề nghiệp IT",
        description:
            "Workshop chia sẻ kinh nghiệm nghề nghiệp, kỹ năng phỏng vấn và định hướng cho sinh viên ngành Công nghệ thông tin.",
        organization: "CLB IT",
        criteria: ["ACADEMIC"],
        startTime: "2026-12-15T09:30:00",
        endTime: "2026-12-15T12:00:00",
        location: "HCMUS - Campus 1",
        capacity: 50,
        registeredCount: 47,
        registrationDeadline: "2026-12-13T23:59:00",
        status: "OPEN",
    },
    {
        id: "ACT003",
        name: "Hội thao sinh viên 2026",
        description:
            "Hoạt động thể thao giao lưu giữa các khoa, khuyến khích rèn luyện sức khỏe và tinh thần đồng đội.",
        organization: "Đoàn Hội Sinh viên",
        criteria: ["SPORTS"],
        startTime: "2026-12-15T09:30:00",
        endTime: "2026-12-15T12:00:00",
        location: "Sân thể thao HCMUS",
        capacity: 30,
        registeredCount: 30,
        registrationDeadline: "2026-12-13T23:59:00",
        status: "OPEN",
    },
    {
        id: "ACT004",
        name: "Seminar Trí tuệ nhân tạo",
        description:
            "Seminar giới thiệu các ứng dụng AI trong học tập, nghiên cứu và phát triển phần mềm.",
        organization: "CLB IT",
        criteria: ["ACADEMIC"],
        startTime: "2026-12-15T08:00:00",
        endTime: "2026-12-15T10:00:00",
        location: "HCMUS - Campus 1",
        capacity: 80,
        registeredCount: 72,
        registrationDeadline: "2026-12-13T23:59:00",
        status: "OPEN",
    },
    {
        id: "ACT005",
        name: "Chương trình tình nguyện mùa đông",
        description:
            "Chương trình tình nguyện hỗ trợ cộng đồng, tổ chức các hoạt động thiện nguyện và giao lưu.",
        organization: "Đoàn Hội Sinh viên",
        criteria: ["VOLUNTEER", "CULTURAL"],
        startTime: "2026-12-15T13:30:00",
        endTime: "2026-12-15T17:00:00",
        location: "Khu vực TP. Hồ Chí Minh",
        capacity: 60,
        registeredCount: 20,
        registrationDeadline: "2026-12-13T23:59:00",
        status: "OPEN",
    },
    {
        id: "ACT006",
        name: "Ngày hội thể thao sức trẻ",
        description:
            "Hoạt động chạy bộ và các trò chơi vận động tập thể đầu học kỳ.",
        organization: "CLB Thể thao",
        criteria: ["SPORTS", "VOLUNTEER"],
        startTime: "2026-11-10T07:00:00",
        endTime: "2026-11-10T10:30:00",
        location: "Sân thể thao HCMUS",
        capacity: 70,
        registeredCount: 70,
        registrationDeadline: "2026-11-08T23:59:00",
        status: "CLOSED",
    },
];

// =========================

export function getAllActivities() {
    try {
        const raw = localStorage.getItem("drl_org_activities");
        if (raw !== null) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                return parsed;
            }
        }
    } catch {
        // fallback về mock mặc định
    }
    return activities;
}

export function getActivityById(id) {
    return getAllActivities().find((activity) => activity.id === id) || null;
}

function searchActivities(keyword) {
    const normalizedKeyword = keyword.trim().toLowerCase();
    const publishedActivities = getAllActivities().filter((activity) =>
        ["OPEN", "CLOSED", "Approved"].includes(activity.status)
    );

    if (!normalizedKeyword) {
        return publishedActivities;
    }

    return publishedActivities.filter((activity) =>
        activity.name.toLowerCase().includes(normalizedKeyword)
    );
}

const DEFAULT_USER_ID = "ST001";

function getCurrentUserId() {
    try {
        const raw =
            localStorage.getItem("currentUser") ||
            sessionStorage.getItem("currentUser");
        if (!raw) {
            return DEFAULT_USER_ID;
        }
        const parsed = JSON.parse(raw);
        return parsed.id || parsed.userId || DEFAULT_USER_ID;
    } catch {
        return DEFAULT_USER_ID;
    }
}

const activityList = document.getElementById("activityList");
const searchInput = document.getElementById("searchInput");
const organizationFilter = document.getElementById("organizationFilter");
const criteriaFilter = document.getElementById("criteriaFilter");

function renderActivities(activityData) {
    if (!activityList) return;

    if (!activityData.length) {
        activityList.innerHTML = `
            <p class="empty-state">
                Không tìm thấy hoạt động phù hợp.
            </p>
        `;
        return;
    }

    const now = new Date();

    activityList.innerHTML = activityData
        .map((activity) => {
            const currentCount = getRegistrationCount(activity.id);
            const currentUserId = getCurrentUserId();
            const alreadyRegistered = isRegistered(currentUserId, activity.id);
            const isFull = currentCount >= activity.capacity;
            const isExpired = now > new Date(activity.registrationDeadline);
            const availableSlots = Math.max(
                0,
                activity.capacity - currentCount
            );

            const canRegister =
                (activity.status === "OPEN" || activity.status === "Approved") &&
                !isFull &&
                !isExpired &&
                !alreadyRegistered;

            let buttonLabel = "Register";

            if (alreadyRegistered) buttonLabel = "Cancel Registration";
            else if (activity.status !== "OPEN" && activity.status !== "Approved") buttonLabel = "Closed";
            else if (isExpired) buttonLabel = "Expired";
            else if (isFull) buttonLabel = "Full";

            return `
                <div class="activity-card" data-id="${activity.id}">
                    <h3>${activity.name}</h3>
                    <p>${activity.description}</p>

                    <div class="activity-info">
                        <p>Organization: ${activity.organization}</p>
                        <p>Location: ${activity.location}</p>
                        <p>Criteria: ${activity.criteria.join(", ")}</p>
                    </div>

                    <p>Start: ${new Date(activity.startTime).toLocaleString("vi-VN")}</p>
                    <p>End: ${new Date(activity.endTime).toLocaleString("vi-VN")}</p>
                    <p>Registration deadline: ${new Date(activity.registrationDeadline).toLocaleString("vi-VN")}</p>

                    <p class="registration-count">
                        Registered: ${currentCount} / ${activity.capacity}
                    </p>

                    <p class="available-slots">
                        Available slots: ${availableSlots}
                    </p>

                    <div class="activity-actions">
                        <button
                            type="button"
                            class="btn-register"
                            data-action="register"
                            data-id="${activity.id}"
                            ${alreadyRegistered || canRegister ? "" : "disabled"}
                        >
                            ${buttonLabel}
                        </button>
                    </div>
                </div>
            `;
        })
        .join("");
}

function loadOrganizations() {
    if (!organizationFilter) return;

    const organizations = [
        ...new Set(
            getAllActivities().map((activity) => activity.organization)
        ),
    ];

    organizationFilter.innerHTML = `
        <option value="">All Organizations</option>
    `;

    organizations.forEach((organization) => {
        const option = document.createElement("option");
        option.value = organization;
        option.textContent = organization;
        organizationFilter.appendChild(option);
    });
}

function applyFilters() {
    if (!activityList) return;

    const keyword = searchInput?.value ?? "";
    const selectedOrganization = organizationFilter?.value ?? "";
    const selectedCriteria = criteriaFilter?.value ?? "";

    let results = searchActivities(keyword);

    if (selectedOrganization) {
        results = results.filter(
            (activity) => activity.organization === selectedOrganization
        );
    }

    if (selectedCriteria) {
        results = results.filter(
            (activity) => activity.criteria.includes(selectedCriteria)
        );
    }

    renderActivities(results);
}

function handleRegister(activityId) {

    const currentUserId = getCurrentUserId();
    let result;

    if (isRegistered(currentUserId, activityId)) {
        result = cancelRegistration(currentUserId, activityId);
    } else {
        result = registerActivity(currentUserId, activityId);
    }

    alert(result.message);

    if (result.success) {
        applyFilters();
    }
}

if (activityList) {
    activityList.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;

        const { action, id } = button.dataset;

        if (action === "register") {
            handleRegister(id);
        }
    });
}

searchInput?.addEventListener("input", applyFilters);
organizationFilter?.addEventListener("change", applyFilters);
criteriaFilter?.addEventListener("change", applyFilters);

if (activityList) {
    loadOrganizations();
    applyFilters();
}