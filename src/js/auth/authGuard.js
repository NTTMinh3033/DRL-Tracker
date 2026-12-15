import { authService } from "./authService.js";
import { ROLES } from "./authConstants.js";

const roleRoutes = {
    STUDENT: "./student.html",
    ORGANIZATION: "./organization.html",
    FACULTY_OFFICER: "./faculty_officer.html",
    UNIVERSITY_OFFICER: "./university_officer.html",
    ADMIN: "./admin.html",
};

export function requireAuth() {
    return authService.isAuthenticated();
}

export function hasRole(role) {
    const user = authService.getCurrentUser();
    return user?.role === role;
}

export function hasAnyRole(roles) {
    const user = authService.getCurrentUser();
    return user && roles.includes(user.role);
}

export function canAccess(role) {
    return requireAuth() && hasRole(role);
}

export function protectPage(requiredRole) {
    if (!requireAuth()) {
        window.location.href = "./login.html";
        return false;
    }

    if (!hasRole(requiredRole)) {
        const user = authService.getCurrentUser();
        window.location.href = roleRoutes[user.role] || "./login.html";
        return false;
    }

    return true;
}