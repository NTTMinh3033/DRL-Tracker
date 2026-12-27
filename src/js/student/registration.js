const REGISTRATION_KEY = "drl_registrations";
import { getActivities } from "../share/storage.js";

function getActivityById(activityId) {
    return getActivities().find(
        (activity) => activity.id === activityId
    ) || null;
}

export function getAllRegistrations() {
    const data = localStorage.getItem(REGISTRATION_KEY);
    return data ? JSON.parse(data) : [];
}

export function getRegistrationsByUser(userId) {
    return getAllRegistrations().filter(
        (registration) => registration.userId === userId
    );
}

export function isRegistered(userId, activityId) {
    return getRegistrationsByUser(userId).some(
        (registration) => registration.activityId === activityId
    );
}

export function registerActivity(userId, activityId) {
    const activity = getActivityById(activityId);

    if (!activity) {
        return { success: false, message: "Activity not found." };
    }

    // Activity must be approved first
    if (activity.status !== "Approved") {
        return {
            success: false,
            message: "Activity is not approved yet."
        };
    }

    const now = new Date();
    const deadline = new Date(activity.registrationDeadline);
    const start = new Date(activity.startTime);
    const end = new Date(activity.endTime);

    // Validate activity dates
    if (
        Number.isNaN(deadline.getTime()) ||
        Number.isNaN(start.getTime()) ||
        Number.isNaN(end.getTime())
    ) {
        return {
            success: false,
            message: "Invalid activity schedule."
        };
    }

    // Registration period has ended
    if (now >= deadline || now >= start) {
        return {
            success: false,
            message: "Registration deadline has passed."
        };
    }

    if (getRegistrationCount(activityId) >= activity.capacity) {
        return {
            success: false,
            message: "Activity is full."
        };
    }

    if (isRegistered(userId, activityId)) {
        return {
            success: false,
            message: "You have already registered."
        };
    }

    if (hasTimeConflict(userId, activityId)) {
        return {
            success: false,
            message: "Schedule conflict with another registered activity."
        };
    }

    const registration = {
        id: `REG${Date.now()}`,
        userId,
        activityId,
        registeredAt: now.toISOString(),
    };

    const registrations = getAllRegistrations();
    registrations.push(registration);

    localStorage.setItem(
        REGISTRATION_KEY,
        JSON.stringify(registrations)
    );

    return {
        success: true,
        message: "Registration successful.",
        data: registration
    };
}

export function getRegistrationCount(activityId) {
    const activity = getActivityById(activityId);

    if (!activity) {
        return 0;
    }

    const registrations = getAllRegistrations();

    const newRegistrations = registrations.filter(
        (registration) => registration.activityId === activityId
    ).length;

    return activity.registeredCount + newRegistrations;
}

export function cancelRegistration(userId, activityId) {
    const activity = getActivityById(activityId);

    if (!activity) {
        return { success: false, message: "Activity not found." };
    }

    if (!isRegistered(userId, activityId)) {
        return { success: false, message: "Registration not found." };
    }

    if (!canCancelRegistration(userId, activityId)) {
        return {
            success: false,
            message: "Cancellation is no longer allowed. Activities cannot be cancelled within 24 hours before their start time."
        };
    }

    const registrations = getAllRegistrations();

    const updatedRegistrations = registrations.filter(
        (registration) =>
        !(registration.userId === userId &&
            registration.activityId === activityId)
    );

    localStorage.setItem(
        REGISTRATION_KEY,
        JSON.stringify(updatedRegistrations)
    );

    return { success: true, message: "Cancellation successful." };
}

export function canCancelRegistration(userId, activityId, now = new Date()) {
    const activity = getActivityById(activityId);

    if (!activity || !isRegistered(userId, activityId)) {
        return false;
    }

    const start = new Date(activity.startTime);
    const end = new Date(activity.endTime);

    if (
        Number.isNaN(start.getTime()) ||
        Number.isNaN(end.getTime())
    ) {
        return false;
    }

    const oneDay = 24 * 60 * 60 * 1000;
    const cancellationDeadline = start.getTime() - oneDay;

    return (
        now.getTime() <= cancellationDeadline &&
        now < end
    );
}

export function getRegisteredActivities(userId) {
    const registrations = getRegistrationsByUser(userId);
    const activities = getActivities();

    return registrations.map((registration) => {
        const activity = activities.find(
            (activity) => activity.id === registration.activityId
        );

        return {
            ...registration,
            activity
        };
    }).filter((registration) => registration.activity !== undefined);
}

export function getUpcomingRegisteredActivities(userId) {
    const registrations = getRegisteredActivities(userId);
    const currentTime = new Date();

    return registrations.filter(
        (registration) =>
        new Date(registration.activity.startTime) > currentTime
    );
}

export function getCompletedRegisteredActivities(userId) {
    const registrations = getRegisteredActivities(userId);
    const currentTime = new Date();

    return registrations.filter(
        (registration) =>
        new Date(registration.activity.endTime) <= currentTime
    );
}

export function getRegistrationsByActivity(activityId) {
    return getAllRegistrations().filter(
        (registration) => registration.activityId === activityId
    );
}

export function hasTimeConflict(userId, activityId) {
    const targetActivity = getActivityById(activityId);

    if (!targetActivity) {
        return false;
    }

    const registeredActivities = getRegisteredActivities(userId);
    const targetStart = new Date(targetActivity.startTime);
    const targetEnd = new Date(targetActivity.endTime);

    return registeredActivities.some((registration) => {
        const existingActivity = registration.activity;

        if (existingActivity.id === activityId) {
            return false;
        }

        const existingStart = new Date(existingActivity.startTime);
        const existingEnd = new Date(existingActivity.endTime);
        return targetStart < existingEnd && existingStart < targetEnd;
    });
}