const REGISTRATION_KEY = "drl_registrations";
//import { getAllActivities, getActivityById } from "./activity.js";
import { getAllActivities, getActivityById } from "./activities.js";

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

    if (activity.status !== "OPEN" && activity.status !== "Approved") {
        return { success: false, message: "Activity is not open for registration." };
    }

    if (new Date() > new Date(activity.registrationDeadline)) {
        return { success: false, message: "Registration deadline has passed." };
    }

    if (getRegistrationCount(activityId) >= activity.capacity) {
        return { success: false, message: "Activity is full." };
    }

    if (isRegistered(userId, activityId)) {
        return { success: false, message: "You have already registered." };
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
        registeredAt: new Date().toISOString(),
    };

    const registrations = getAllRegistrations();
    registrations.push(registration);

    localStorage.setItem(
        REGISTRATION_KEY,
        JSON.stringify(registrations)
    );

    return { success: true, message: "Registration successful.", data: registration };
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

    // Check cancellation deadline (at least 1 day before activity)
    const activityTime = new Date(activity.startTime);
    const currentTime = new Date();
    const timeDifference = activityTime - currentTime;
    const oneDay = 24 * 60 * 60 * 1000;
    if (timeDifference < oneDay) {
        return {
            success: false,
            message: "Cancellation is not allowed less than 1 day before the activity."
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

export function getRegisteredActivities(userId) {
    const registrations = getRegistrationsByUser(userId);
    const activities = getAllActivities();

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