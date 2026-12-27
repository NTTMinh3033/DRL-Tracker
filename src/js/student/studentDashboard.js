import { protectPage } from "../auth/authGuard.js";
import { ROLES } from "../auth/authConstants.js";

import { getAllActivities } from "./activities.js";
import {
    getRegistrationsByUser,
    getRegistrationCount
} from "./registration.js";

protectPage(ROLES.STUDENT);

const DEFAULT_USER_ID = "ST001";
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

function switchStudentView() {
    const dashboardView = document.getElementById("dashboardView");
    const activitiesView = document.getElementById("activitiesView");
    const evidenceView = document.getElementById("evidenceView");
    const trainingPointsView = document.getElementById("training-pointsView"); 

    const currentView = window.location.hash.replace("#", "") || "dashboard";


    // Hide all views
    dashboardView.hidden = true;
    activitiesView.hidden = true;
    evidenceView.hidden = true;
    trainingPointsView.hidden = true;

    switch (currentView) {
        case "activities":
            activitiesView.hidden = false;
            break;

        case "evidence":
            evidenceView.hidden = false;
            break;
        
        case "training-points":
            trainingPointsView.hidden = false;
            break;

        case "dashboard":
        default:
            dashboardView.hidden = false;
            break;
    }

    document.querySelectorAll(".sidebar-nav .nav-link[data-view]")
        .forEach(link => {
            link.classList.toggle(
                "active",
                link.dataset.view === currentView
            );
        });
}

window.addEventListener("hashchange", switchStudentView);

updateSummary();
switchStudentView();