import {
    getRegistrationCount,
    isRegistered,
    registerActivity,
    cancelRegistration,
    canCancelRegistration,
    getRegisteredActivities
} from "./registration.js";

import { getActivities, 
        initializeSeedData
        
} from "../share/storage.js";


// =========================

const statusFilter = document.getElementById("activityStatusFilter");
const myActivitiesList = document.getElementById("myActivitiesList");
const myActivityFilters = document.querySelectorAll("[data-my-filter]");
let currentMyActivityFilter = "UPCOMING";

initializeSeedData();

export function getAllActivities() {
    return getActivities();
}

export function getActivityById(id) {
    return getAllActivities().find(
        (activity) => activity.id === id
    ) || null;
}

function getActivityStatus(activity, now = new Date()) {
    if (activity.status !== "Approved") {
        return "Pending Approval";
    }

    const start = new Date(activity.startTime);
    const end = new Date(activity.endTime);

    if (now < start) return "UPCOMING";
    if (now <= end) return "OPEN";

    return "CLOSED";
}


function searchActivities(keyword) {
    const normalizedKeyword = keyword.trim().toLowerCase();

    const publishedActivities = getAllActivities().filter(
        (activity) => activity.status === "Approved"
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
// Activity tabs
const activityTabs = document.querySelectorAll(".activity-tab");
const discoverTab = document.getElementById("discoverTab");
const myActivitiesTab = document.getElementById("myActivitiesTab");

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
    const currentUserId = getCurrentUserId();

    activityList.innerHTML = activityData
        .map((activity) => {
            const currentStatus = getActivityStatus(activity, now);

            const currentCount = getRegistrationCount(activity.id);
            const alreadyRegistered = isRegistered(
                currentUserId,
                activity.id
            );

            const isFull = currentCount >= activity.capacity;

            const deadline = new Date(activity.registrationDeadline);
            const isExpired = now >= deadline;

            const availableSlots = Math.max(
                0,
                activity.capacity - currentCount
            );

            const canCancel = alreadyRegistered &&
                canCancelRegistration(currentUserId, activity.id, now);

            const canRegister =
                currentStatus === "UPCOMING" &&
                !isExpired &&
                !isFull &&
                !alreadyRegistered;

            let buttonLabel = "Register";
            let buttonDisabled = false;

            if (alreadyRegistered) {
                if (currentStatus === "CLOSED") {
                    buttonLabel = "Completed";
                    buttonDisabled = true;
                } else if (currentStatus === "OPEN") {
                    buttonLabel = "Activity in Progress";
                    buttonDisabled = true;
                } else if (!canCancel) {
                    buttonLabel = "Cancellation Unavailable";
                    buttonDisabled = true;
                } else {
                    buttonLabel = "Cancel Registration";
                }
            } else if (currentStatus === "CLOSED") {
                buttonLabel = "Closed";
                buttonDisabled = true;
            } else if (currentStatus === "OPEN") {
                buttonLabel = "Ongoing";
                buttonDisabled = true;
            } else if (isExpired) {
                buttonLabel = "Expired";
                buttonDisabled = true;
            } else if (isFull) {
                buttonLabel = "Full";
                buttonDisabled = true;
            } else if (!canRegister) {
                buttonLabel = "Not Available";
                buttonDisabled = true;
            }

            return `
                <div class="activity-card" data-id="${activity.id}">
                    <h3>${activity.name}</h3>
                    <p>${activity.description}</p>

                    <div class="activity-info">
                        <p>Organization: ${activity.organization}</p>
                        <p>Location: ${activity.location}</p>
                        <p>Criteria: ${activity.criteriaId || "N/A"}</p>
                    </div>

                    <p>Start: ${new Date(activity.startTime).toLocaleString("vi-VN")}</p>
                    <p>End: ${new Date(activity.endTime).toLocaleString("vi-VN")}</p>
                    <p>Registration deadline: ${deadline.toLocaleString("vi-VN")}</p>

                    <p>Activity status: ${currentStatus}</p>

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
                            ${buttonDisabled ? "disabled" : ""}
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
    const selectedStatus = statusFilter?.value ?? "";

    let results = searchActivities(keyword);

    if (selectedOrganization) {
        results = results.filter(
            (activity) => activity.organization === selectedOrganization
        );
    }

    if (selectedCriteria) {
        results = results.filter(
            (activity) => activity.criteriaId === selectedCriteria
        );
    }

    if (selectedStatus) {
        results = results.filter(
            (activity) => getActivityStatus(activity) === selectedStatus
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
        renderMyActivities();
    }
}

function switchActivityTab(tabName) {
    activityTabs.forEach(tab => {
        const isActive = tab.dataset.tab === tabName;
        tab.classList.toggle("active", isActive);
    });

    if (tabName === "discover") {
        discoverTab.hidden = false;
        discoverTab.classList.add("active");

        myActivitiesTab.hidden = true;
        myActivitiesTab.classList.remove("active");
        applyFilters();

    } else if (tabName === "my-activities") {
        discoverTab.hidden = true;
        discoverTab.classList.remove("active");

        myActivitiesTab.hidden = false;
        myActivitiesTab.classList.add("active");

        renderMyActivities();
    }
}

function formatActivityDate(dateString) {
    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
        return "Date unavailable";
    }

    return date.toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function renderMyActivities() {
    if (!myActivitiesList) return;

    const currentUserId = getCurrentUserId();
    const now = new Date();
    const registrations = getRegisteredActivities(currentUserId);
    const filteredActivities = registrations
        .map(registration => registration.activity)
        .filter(activity => {
            if (!activity) return false;

            const status = getActivityStatus(activity, now);

            // Map internal status to My Activities filter values
            const filterStatus = {
                UPCOMING: "UPCOMING",
                OPEN: "ONGOING",
                CLOSED: "COMPLETED"
            }[status];

            return filterStatus === currentMyActivityFilter;
        });

    if (filteredActivities.length === 0) {
        const emptyMessages = {
            UPCOMING: "You have no upcoming activities.",
            ONGOING: "You have no ongoing activities.",
            COMPLETED: "You have no completed activities."
        };

        myActivitiesList.innerHTML = `
            <div class="empty-state">
                <h3>No activities found</h3>
                <p>${emptyMessages[currentMyActivityFilter]}</p>
            </div>
        `;

        return;
    }

    myActivitiesList.innerHTML = filteredActivities.map(activity => {
        const status = getActivityStatus(activity, now);

        const canCancel =
            status === "UPCOMING" &&
            canCancelRegistration(currentUserId, activity.id, now);

        let actionLabel = "Cancellation Unavailable";
        let actionDisabled = true;

        if (status === "UPCOMING" && canCancel) {
            actionLabel = "Cancel Registration";
            actionDisabled = false;
        } else if (status === "OPEN") {
            actionLabel = "Activity in Progress";
        } else if (status === "CLOSED") {
            actionLabel = "Completed";
        }

        return `
            <article class="my-activity-card">
                <div class="my-activity-info">
                    <h3>${activity.name}</h3>

                    <p>
                        Organization: ${activity.organization}
                    </p>

                    <p>
                        Location: ${activity.location}
                    </p>

                    <p>
                        Start: ${formatActivityDate(activity.startTime)}
                    </p>

                    <p>
                        End: ${formatActivityDate(activity.endTime)}
                    </p>

                    <span class="activity-status ${status.toLowerCase()}">
                        ${status}
                    </span>
                </div>

                <div class="my-activity-actions">
                    <button
                        type="button"
                        class="btn-cancel-registration"
                        data-action="cancel"
                        data-activity-id="${activity.id}"
                        ${actionDisabled ? "disabled" : ""}
                    >
                        ${actionLabel}
                    </button>
                </div>
            </article>
        `;
    }).join("");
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


if (activityList) {
    loadOrganizations();
    applyFilters();
}

searchInput?.addEventListener("input", applyFilters);
organizationFilter?.addEventListener("change", applyFilters);
criteriaFilter?.addEventListener("change", applyFilters);
statusFilter?.addEventListener("change", applyFilters);

myActivitiesList?.addEventListener("click", event => {
    const button = event.target.closest(
        '[data-action="cancel"]'
    );

    if (!button || button.disabled) return;

    const activityId = button.dataset.activityId;

    handleRegister(activityId);
});

// My Activities filters
myActivityFilters.forEach(filter => {
    filter.addEventListener("click", () => {
        currentMyActivityFilter = filter.dataset.myFilter;

        myActivityFilters.forEach(button => {
            button.classList.toggle("active", button === filter);
        });

        renderMyActivities();
    });
});

// Activity tab navigation
activityTabs.forEach(tab => {
    tab.addEventListener("click", () => {
        switchActivityTab(tab.dataset.tab);
    });
});

// Refresh activity status every minute
setInterval(() => {
    applyFilters();

    if (!myActivitiesTab.hidden) {
        renderMyActivities();
    }
}, 60 * 1000);