import { mockAccounts } from "./mockAccounts.js";
import { getAccounts } from "../share/storage.js";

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

        const account = getAccounts().find(
            (item) => item.id === user.id
        );

        if (!account || account.status !== "ACTIVE") {
            return {
                success: false,
                message: "This account is not active.",
            };
        }

        sessionStorage.setItem(
            SESSION_KEY,
            JSON.stringify({ id: account.id })
        );

        return {
            success: true,
            user: this.getCurrentUser(),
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
            const sessionUser = JSON.parse(sessionData);

            if (!sessionUser.id) {
                this.logout();
                return null;
            }

            const account = getAccounts().find(
                (item) => item.id === sessionUser.id
            );

            if (!account || account.status !== "ACTIVE") {
                this.logout();
                return null;
            }

            return {
                id: account.id,
                username: account.username,
                name: account.name,
                role: account.role,
                facultyId: account.facultyId,
            };
        } catch {
            this.logout();
            return null;
        }
    },

    isAuthenticated() {
        return this.getCurrentUser() !== null;
    },
};