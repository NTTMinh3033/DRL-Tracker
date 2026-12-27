import { authService } from "./authService.js";
import { ROLES } from "./authConstants.js";

const roleRoutes = {
    [ROLES.STUDENT]: "./student.html",
    [ROLES.ORGANIZATION]: "./organization.html",
    [ROLES.FACULTY_OFFICER]: "./faculty_officer.html",
    [ROLES.UNIVERSITY_OFFICER]: "./university_officer.html",
    [ROLES.ADMIN]: "./admin.html",
};

export function requireAuth() {
    return authService.getCurrentUser() !== null;
}

export function hasRole(role) {
    const user = authService.getCurrentUser();
    return user?.role === role;
}

export function hasAnyRole(roles) {
    const user = authService.getCurrentUser();
    return Boolean(user && roles.includes(user.role));
}

export function canAccess(role) {
    const user = authService.getCurrentUser();
    return Boolean(user && user.role === role);
}

export function protectPage(requiredRole) {
    const user = authService.getCurrentUser();

    if (!user) {
        window.location.href = "./login.html";
        return false;
    }

    if (user.role !== requiredRole) {
        window.location.href =
            roleRoutes[user.role] || "./login.html";
        return false;
    }

    return true;
}
