const navLinks = document.querySelectorAll(".sidebar-nav .nav-link");

const views = {
    audit: document.getElementById("auditView"),
    regulations: document.getElementById("regulationsView"),
    accounts: document.getElementById("accountsView")
};

const pageTitles = {
    audit: {
        breadcrumb: "Admin Portal / System Audit Trail",
        title: "System Audit Trail"
    },
    regulations: {
        breadcrumb: "Admin Portal / Regulations",
        title: "Training Point Regulations"
    },
    accounts: {
        breadcrumb: "Admin Portal / Accounts",
        title: "Account Management"
    }
};

function switchView(viewName) {
    if (!views[viewName]) {
        viewName = "audit";
    }

    // Show selected view and hide others
    Object.entries(views).forEach(([name, element]) => {
        element.hidden = name !== viewName;
    });

    // Update active sidebar link
    navLinks.forEach(link => {
        link.classList.toggle(
            "active",
            link.dataset.view === viewName
        );
    });

    // Update browser URL hash
    history.replaceState(null, "", `#${viewName}`);
}

// Handle sidebar navigation
navLinks.forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();
        switchView(link.dataset.view);
    });
});

// Handle initial view based on URL hash
const initialView = window.location.hash.replace("#", "");
switchView(initialView || "audit");
