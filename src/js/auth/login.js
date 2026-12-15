import { authService } from "./authService.js";

const loginForm = document.getElementById("loginForm");
const errorMessage = document.getElementById("errorMessage");

const roleRoutes = {
    STUDENT: "../pages/student.html",
    ORGANIZATION: "../pages/organization.html",
    FACULTY_OFFICER: "../pages/faculty_officer.html",
    UNIVERSITY_OFFICER: "../pages/university_officer.html",
    ADMIN: "../pages/admin.html",
};

loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    const result = authService.login(username, password);

    if (!result.success) {
        errorMessage.textContent = result.message;
        return;
    }

    const route = roleRoutes[result.user.role];

    if (route) {
        window.location.href = route;
    }
});