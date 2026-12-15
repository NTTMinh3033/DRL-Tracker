import {mockAccounts} from "./mockAccounts.js";

const SESSION_KEY = "drl_tracker_session";

export const authService = {
    login(username, password) {
        const user = mockAccounts.find(
            (account) =>
            account.username === username &&
            account.password === password
        );

        if (!user) {
            return {
                success: false,
                message: "Invalid username or password.",
            };
        }

        const sessionUser = {
            id: user.id,
            username: user.username,
            name: user.name,
            role: user.role,
            facultyId: user.facultyId,
        };

        sessionStorage.setItem(
            SESSION_KEY,
            JSON.stringify(sessionUser)
        );

        return {
            success: true,
            user: sessionUser,
        };
    },

    logout() {
        sessionStorage.removeItem(SESSION_KEY);
    },

    getCurrentUser() {
        const sessionData = sessionStorage.getItem(SESSION_KEY);

        if (!sessionData) {
            return null;
        }

        try {
            return JSON.parse(sessionData);
        } catch {
            sessionStorage.removeItem(SESSION_KEY);
            return null;
        }
    },

    isAuthenticated() {
        return this.getCurrentUser() !== null;
    },
};