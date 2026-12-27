import {
    getRegulations,
    saveRegulations,
    getScores,
    getAssessmentProposals,
    addSystemLogEntry
} from "../share/storage.js";

// ==============================
// DOM ELEMENTS
// ==============================

const formSection = document.getElementById("regulationFormSection");
const regulationForm = document.getElementById("regulationForm");
const formTitle = document.getElementById("regulationFormTitle");

const createBtn = document.getElementById("createRegulationBtn");
const cancelBtn = document.getElementById("cancelRegulationBtn");

const totalRegulations = document.getElementById("totalRegulations");
const activeRegulations = document.getElementById("activeRegulations");
const draftRegulations = document.getElementById("draftRegulations");

const tableBody = document.getElementById("regulationsTableBody");
const emptyState = document.getElementById("regulationsEmptyState");

const scoringRulesList = document.getElementById("scoringRulesList");
const criteriaTotalScore = document.getElementById("criteriaTotalScore");

const releaseRegulationBtn = document.getElementById("releaseRegulationBtn");

const criteriaInputs = [
    document.getElementById("academicMaxScore"),
    document.getElementById("volunteerMaxScore"),
    document.getElementById("sportsMaxScore"),
    document.getElementById("culturalMaxScore")
];

// ==============================
// CONSTANTS
// ==============================

const CRITERIA = [
    { id: "ACADEMIC", name: "Academic" },
    { id: "VOLUNTEER", name: "Volunteer" },
    { id: "SPORTS", name: "Sports" },
    { id: "CULTURAL", name: "Cultural" }
];

const MAX_TOTAL_SCORE = 100;

// ==============================
// DATA
// ==============================

let regulations = getRegulations();
let sourceRegulationForNewVersion = null;
let editingRegulationId = null;

// ==============================
// REGULATION VERSION PROTECTION
// ==============================

function isRegulationUsed(regulation) {
    const scores = getScores();
    const proposals = getAssessmentProposals();

    const hasScores = scores.some(
        score => score.semester === regulation.semester
    );

    const hasProposals = proposals.some(
        proposal => proposal.semester === regulation.semester
    );

    return hasScores || hasProposals;
}

function updateExpiredRegulations() {
    const now = new Date();

    // Lấy ngày hiện tại theo local timezone, định dạng YYYY-MM-DD
    const today = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0")
    ].join("-");

    let hasChanges = false;

    regulations = regulations.map(regulation => {
        if (
            regulation.status === "Active" &&
            regulation.effectiveTo &&
            regulation.effectiveTo < today
        ) {
            hasChanges = true;

            return {
                ...regulation,
                status: "Expired",
                updatedAt: new Date().toISOString()
            };
        }

        return regulation;
    });

    if (hasChanges) {
        saveRegulations(regulations);

    }
}

// ==============================
// HELPERS
// ==============================

function createCell(value) {
    const td = document.createElement("td");
    td.textContent = value ?? "—";
    return td;
}

function formatDate(dateString) {
    if (!dateString) return "—";

    return new Date(dateString + "T00:00:00")
        .toLocaleDateString("vi-VN");
}

function formatSemester(semester) {
    if (!semester) return "—";

    return semester.split("-").pop();
}

function formatAcademicYear(year) {
    if (!year) return "—";

    return String(year).slice(0, 4);
}

function getStatusClass(status) {
    return `regulation-status-${String(status).toLowerCase()}`;
}

function updateSummary() {
    totalRegulations.textContent = regulations.length;

    activeRegulations.textContent = regulations.filter(
        item => item.status === "Active"
    ).length;

    draftRegulations.textContent = regulations.filter(
        item => item.status === "Draft"
    ).length;
}

// ==============================
// REGULATION DETAILS
// ==============================

const detailsDialog = document.createElement("dialog");
detailsDialog.className = "regulation-details-dialog";

detailsDialog.innerHTML = `
    <div class="regulation-details-header">
        <h2>Regulation Details</h2>
        <div>
            <button type="button" class="create-version-btn">
                Create New Version
            </button>
            <button type="button" class="details-close-btn" aria-label="Close">
                &times;
            </button>
        </div>
    </div>
    <div class="regulation-details-body"></div>
`;

document.body.appendChild(detailsDialog);

const detailsBody = detailsDialog.querySelector(
    ".regulation-details-body"
);

const createVersionBtn = detailsDialog.querySelector(
    ".create-version-btn"
);

detailsDialog.querySelector(".details-close-btn")
    .addEventListener("click", () => detailsDialog.close());

detailsDialog.addEventListener("click", event => {
    if (event.target === detailsDialog) {
        detailsDialog.close();
    }
});

function showRegulationDetails(regulation) {
    detailsBody.replaceChildren();

    function addText(label, value) {
        const paragraph = document.createElement("p");
        const strong = document.createElement("strong");

        strong.textContent = `${label}: `;
        paragraph.append(strong, document.createTextNode(value ?? "—"));

        detailsBody.appendChild(paragraph);
    }

    function addSection(title) {
        const heading = document.createElement("h3");
        heading.textContent = title;
        detailsBody.appendChild(heading);
    }

    addSection("General Information");

    addText("Name", regulation.name);
    addText("Version", regulation.version);
    addText("Academic Year", formatAcademicYear(regulation.academicYear));
    addText("Semester", formatSemester(regulation.semester));
    addText("Status", regulation.status);
    addText(
        "Effective Period",
        `${formatDate(regulation.effectiveFrom)} - ${formatDate(regulation.effectiveTo)}`
    );
    addText("Maximum Total Score", regulation.maxTotalScore);

    addSection("Scoring Criteria");

    const criteriaList = document.createElement("ul");

    (regulation.criteria || []).forEach(criterion => {
        const item = document.createElement("li");
        item.textContent =
            `${criterion.name}: ${criterion.maxScore} points`;
        criteriaList.appendChild(item);
    });

    detailsBody.appendChild(criteriaList);

    addSection("Scoring Rules");

    if (!regulation.scoringRules?.length) {
        addText("Rules", "No additional scoring rules.");
    } else {
        const rulesList = document.createElement("ul");

        regulation.scoringRules.forEach(rule => {
            const item = document.createElement("li");

            const criteriaName = CRITERIA.find(
                c => c.id === rule.criteriaId
            )?.name || rule.criteriaId;

            item.textContent =
                `${criteriaName}: +${rule.points} points per valid evidence`;

            rulesList.appendChild(item);
        });

        addText("Rules", "");
        detailsBody.appendChild(rulesList);
    }

    addSection("Version Information");

    addText("Source", regulation.source);
    addText(
        "Created At",
        regulation.createdAt
            ? new Date(regulation.createdAt).toLocaleString("vi-VN")
            : "—"
    );
    addText(
        "Last Updated",
        regulation.updatedAt
            ? new Date(regulation.updatedAt).toLocaleString("vi-VN")
            : "—"
    );

    createVersionBtn.onclick = () => {
        detailsDialog.close();
        openNewVersionForm(regulation);
    };

    detailsDialog.showModal();
}

// ==============================
// RENDER REGULATIONS
// ==============================

function renderRegulations() {
    updateExpiredRegulations();
    tableBody.replaceChildren();

    emptyState.hidden = regulations.length > 0;

    const sortedRegulations = [...regulations].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    sortedRegulations.forEach(regulation => {
        const row = document.createElement("tr");

        const statusCell = document.createElement("td");
        const statusBadge = document.createElement("span");

        statusBadge.className =
            `regulation-status ${getStatusClass(regulation.status)}`;

        statusBadge.textContent = regulation.status;
        statusCell.appendChild(statusBadge);

        if (isRegulationUsed(regulation)) {
            const usageBadge = document.createElement("span");

            usageBadge.className = "regulation-status regulation-status-in-use";
            usageBadge.textContent = "In Use";
            usageBadge.title = "This regulation has been used in assessment records.";

            statusCell.appendChild(usageBadge);
        }

        row.append(
            createCell(regulation.name),
            createCell(formatAcademicYear(regulation.academicYear)),
            createCell(formatSemester(regulation.semester)),
            createCell(regulation.version),
            createCell(
                `${formatDate(regulation.effectiveFrom)} - ${formatDate(regulation.effectiveTo)}`
            ),
            statusCell
        );

        const actionCell = document.createElement("td");

        const viewBtn = document.createElement("button");
        viewBtn.type = "button";
        viewBtn.className = "view-regulation-btn";
        viewBtn.textContent = "View";

        viewBtn.addEventListener("click", () => {
            showRegulationDetails(regulation);
        });

        actionCell.appendChild(viewBtn);

        const isUsed = isRegulationUsed(regulation);

        const canManage =
            ["Draft", "Active"].includes(regulation.status) && !isUsed;

        if (canManage) {
            const editBtn = document.createElement("button");

            editBtn.type = "button";
            editBtn.className = "edit-regulation-btn";
            editBtn.textContent = "Edit";

            editBtn.addEventListener("click", () => {
                openEditForm(regulation);
            });

            const deleteBtn = document.createElement("button");

            deleteBtn.type = "button";
            deleteBtn.className = "delete-regulation-btn";
            deleteBtn.textContent = "Delete";

            deleteBtn.addEventListener("click", () => {
                deleteRegulation(regulation);
            });

            actionCell.append(editBtn, deleteBtn);
        }

        row.appendChild(actionCell);

        tableBody.appendChild(row);
    });

    updateSummary();
}

// ==============================
// FORM VISIBILITY
// ==============================

function openCreateForm() {
    regulationForm.reset();
    renderScoringRules();
    sourceRegulationForNewVersion = null;
    editingRegulationId = null;

    formTitle.textContent = "Create New Regulation";

    // Default demo score allocation
    criteriaInputs[0].value = 30;
    criteriaInputs[1].value = 25;
    criteriaInputs[2].value = 25;
    criteriaInputs[3].value = 20;

    updateCriteriaTotal();

    formSection.hidden = false;

    formSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function openEditForm(regulation) {
    if (
        !["Draft", "Active"].includes(regulation.status) ||
        isRegulationUsed(regulation)
    ) {
        alert("This regulation can no longer be edited.");
        return;
    }

    editingRegulationId = regulation.id;
    sourceRegulationForNewVersion = null;

    regulationForm.reset();
    scoringRulesList.replaceChildren();

    formTitle.textContent = "Edit Regulation";

    document.getElementById("regulationName").value =
        regulation.name;

    document.getElementById("regulationVersion").value =
        regulation.version;

    document.getElementById("academicYear").value =
        regulation.academicYear;

    document.getElementById("regulationSemester").value =
        formatSemester(regulation.semester);

    document.getElementById("effectiveFrom").value =
        regulation.effectiveFrom;

    document.getElementById("effectiveTo").value =
        regulation.effectiveTo;

    // Restore criteria
    criteriaInputs.forEach((input, index) => {
        const criterion = regulation.criteria?.find(
            item => item.id === CRITERIA[index].id
        );

        input.value = criterion?.maxScore ?? 0;
    });

    // Restore scoring rules
    renderScoringRules(regulation.scoringRules || []);

    updateCriteriaTotal();

    formSection.hidden = false;

    formSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function deleteRegulation(regulation) {
    if (
        !["Draft", "Active"].includes(regulation.status) ||
        isRegulationUsed(regulation)
    ) {
        alert("This regulation can no longer be deleted.");
        return;
    }

    const confirmed = confirm(
        `Are you sure you want to delete "${regulation.name}" version ${regulation.version}?`
    );

    if (!confirmed) return;

    regulations = regulations.filter(
        item => item.id !== regulation.id
    );

    saveRegulations(regulations);

    addSystemLogEntry({
        action: "DELETE_REGULATION",
        entityType: "Regulation",
        entityId: regulation.id,
        reason: `Deleted ${regulation.name} version ${regulation.version}.`
    });

    renderRegulations();

    alert("Draft regulation deleted successfully.");
}

function openNewVersionForm(source) {
    sourceRegulationForNewVersion = source;
    editingRegulationId = null;

    regulationForm.reset();
    scoringRulesList.replaceChildren();

    formTitle.textContent = "Create New Regulation Version";

    // Copy general information
    document.getElementById("regulationName").value = source.name;

    const currentMajorVersion = Number.parseInt(
        String(source.version).split(".")[0],
        10
    ) || 1;

    document.getElementById("regulationVersion").value =
        `${currentMajorVersion + 1}.0`;

    document.getElementById("academicYear").value =
        source.academicYear;

    document.getElementById("regulationSemester").value =
        formatSemester(source.semester);

    // Copy criteria
    const sourceCriteria = source.criteria || [];

    criteriaInputs.forEach((input, index) => {
        const criterion = sourceCriteria.find(
            item => item.id === CRITERIA[index].id
        );

        input.value = criterion?.maxScore ?? 0;
    });

    // Copy scoring rules
    renderScoringRules(source.scoringRules || []);

    updateCriteriaTotal();

    // Do not reuse the previous effective period automatically
    document.getElementById("effectiveFrom").value = "";
    document.getElementById("effectiveTo").value = "";

    formSection.hidden = false;

    formSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function closeForm() {
    formSection.hidden = true;
    editingRegulationId = null;
    sourceRegulationForNewVersion = null;
    regulationForm.reset();
    scoringRulesList.replaceChildren();
    updateCriteriaTotal();

}

createBtn.addEventListener("click", openCreateForm);
cancelBtn.addEventListener("click", closeForm);

// ==============================
// CRITERIA TOTAL
// ==============================

function updateCriteriaTotal() {
    const total = criteriaInputs.reduce(
        (sum, input) => sum + (Number(input.value) || 0),
        0
    );

    criteriaTotalScore.textContent =
        `${total} / ${MAX_TOTAL_SCORE}`;

    criteriaTotalScore.style.color =
        total > MAX_TOTAL_SCORE ? "#dc2626" : "#2563eb";

    return total;
}

criteriaInputs.forEach(input => {
    input.addEventListener("input", updateCriteriaTotal);
});

// ==============================
// SCORING RULES
// ==============================

function renderScoringRules(existingRules = []) {
    scoringRulesList.replaceChildren();

    CRITERIA.forEach(criterion => {
        const row = document.createElement("div");
        row.className = "scoring-rule-row";
        row.dataset.criteria = criterion.id;

        const label = document.createElement("label");
        label.textContent = criterion.name;

        const pointsInput = document.createElement("input");
        pointsInput.type = "number";
        pointsInput.className = "rule-points";
        pointsInput.placeholder = "Points per valid evidence";
        pointsInput.min = "1";
        pointsInput.max = "100";
        pointsInput.step = "1";
        pointsInput.required = true;

        const existingRule = existingRules.find(
            rule => rule.criteriaId === criterion.id
        );

        pointsInput.value = existingRule?.points ?? "";

        row.append(label, pointsInput);
        scoringRulesList.appendChild(row);
    });
}

function collectScoringRules() {
    return Array.from(
        scoringRulesList.querySelectorAll(".scoring-rule-row")
    ).map(row => ({
        id: `RULE-${row.dataset.criteria}`,
        criteriaId: row.dataset.criteria,
        points: Number(row.querySelector(".rule-points").value)
    }));
}

// ==============================
// COLLECT FORM DATA
// ==============================

function collectCriteria() {
    return CRITERIA.map((criterion, index) => ({
        id: criterion.id,
        name: criterion.name,
        maxScore: Number(criteriaInputs[index].value)
    }));
}

// ==============================
// VALIDATION
// ==============================

function validateRegulation(data, excludeId = null) {
    if (data.effectiveFrom > data.effectiveTo) {
        alert("Effective To must be later than or equal to Effective From.");
        return false;
    }

    if (data.maxTotalScore > MAX_TOTAL_SCORE) {
        alert("The total maximum score cannot exceed 100.");
        return false;
    }

    if (data.criteria.some(item =>
        !Number.isInteger(item.maxScore) ||
        item.maxScore < 0 ||
        item.maxScore > MAX_TOTAL_SCORE
    )) {
        alert("Each criterion score must be an integer from 0 to 100.");
        return false;
    }

    const sameSemester = regulations.some(item =>
        item.id !== excludeId &&
        item.semester === data.semester
    );

    if (sameSemester) {
        alert("A regulation has already been assigned to this semester. Please select another semester.");
        return false;
    }

    const hasOverlap = regulations.some(item => {
        if (item.id === excludeId) return false;
        if (item.status !== "Active") return false;

        return (
            data.effectiveFrom <= item.effectiveTo &&
            data.effectiveTo >= item.effectiveFrom
        );
    });

    if (hasOverlap) {
        alert("The effective period overlaps with an existing active regulation.");
        return false;
    }

    if (
        data.scoringRules.length !== CRITERIA.length ||
        CRITERIA.some(criterion => {
            const rule = data.scoringRules.find(
                item => item.criteriaId === criterion.id
            );

            const criterionData = data.criteria.find(
                item => item.id === criterion.id
            );

            return (
                !rule ||
                !Number.isInteger(rule.points) ||
                rule.points <= 0 ||
                rule.points > criterionData.maxScore
            );
        })
    ) {
        alert(
            "Please enter valid points for all four criteria. Points must be positive integers and cannot exceed the criteria maximum score."
        );
        return false;
    }

    return true;
}

// ==============================
// SAVE REGULATION
// ==============================

function handleSaveRegulation(event) {
    event.preventDefault();

    const existingRegulation = editingRegulationId
        ? regulations.find(item => item.id === editingRegulationId)
        : null;

    // Check whether the regulation can still be edited
    if (
        editingRegulationId &&
        (
            !existingRegulation ||
            !["Draft", "Active"].includes(existingRegulation.status) ||
            isRegulationUsed(existingRegulation)
        )
    ) {
        alert("This regulation can no longer be edited.");
        closeForm();
        return;
    }

    // Collect form data
    const criteria = collectCriteria();

    const data = {
        id: existingRegulation?.id || `REG-${Date.now()}`,

        name: document.getElementById("regulationName").value.trim(),

        version: document.getElementById("regulationVersion").value.trim(),

        academicYear: document.getElementById("academicYear").value,

        semester: `${document.getElementById("academicYear").value}-${document.getElementById("regulationSemester").value}`,

        effectiveFrom: document.getElementById("effectiveFrom").value,

        effectiveTo: document.getElementById("effectiveTo").value,

        // Save always changes the regulation status to Draft
        status: "Draft",

        maxTotalScore: criteria.reduce(
            (sum, item) => sum + item.maxScore,
            0
        ),

        criteria,

        scoringRules: collectScoringRules(),

        source: existingRegulation
            ? existingRegulation.source
            : sourceRegulationForNewVersion
                ? `Created from ${sourceRegulationForNewVersion.id}`
                : "Admin Configuration",

        createdAt: existingRegulation?.createdAt || new Date().toISOString(),

        updatedAt: new Date().toISOString()
    };

    // Validate required fields
    if (!regulationForm.reportValidity()) return;

    // Validate regulation configuration and conflicts
    if (!validateRegulation(data, editingRegulationId)) return;

    const wasEditing = Boolean(editingRegulationId);
    const wasNewVersion = Boolean(sourceRegulationForNewVersion);

    // Update existing regulation or create a new one
    if (wasEditing) {
        regulations = regulations.map(item =>
            item.id === editingRegulationId ? data : item
        );
    } else {
        regulations.push(data);
    }

    saveRegulations(regulations);
    addSystemLogEntry({
        action: "RELEASE_REGULATION",
        entityType: "Regulation",
        entityId: data.id,
        reason: `Released ${data.name} version ${data.version} for ${data.semester}.`
    });

    // Reset form state
    editingRegulationId = null;
    sourceRegulationForNewVersion = null;

    renderRegulations();
    closeForm();

    // Display result
    if (wasEditing) {
        alert("Regulation saved as Draft successfully.");
    } else if (wasNewVersion) {
        alert("New regulation version saved as Draft.");
    } else {
        alert("Draft regulation created successfully.");
    }
}

function handleReleaseRegulation() {
    const existingRegulation = editingRegulationId
        ? regulations.find(item => item.id === editingRegulationId)
        : null;

    // Check whether the regulation can still be released
    if (
        editingRegulationId &&
        (
            !existingRegulation ||
            !["Draft", "Active"].includes(existingRegulation.status) ||
            isRegulationUsed(existingRegulation)
        )
    ) {
        alert("This regulation can no longer be released.");
        closeForm();
        return;
    }

    const criteria = collectCriteria();

    const data = {
        id: existingRegulation?.id || `REG-${Date.now()}`,

        name: document.getElementById("regulationName").value.trim(),

        version: document.getElementById("regulationVersion").value.trim(),

        academicYear: document.getElementById("academicYear").value,

        semester: `${document.getElementById("academicYear").value}-${document.getElementById("regulationSemester").value}`,

        effectiveFrom: document.getElementById("effectiveFrom").value,

        effectiveTo: document.getElementById("effectiveTo").value,

        status: "Active",

        maxTotalScore: criteria.reduce(
            (sum, item) => sum + item.maxScore,
            0
        ),

        criteria,

        scoringRules: collectScoringRules(),

        source: existingRegulation
            ? existingRegulation.source
            : sourceRegulationForNewVersion
                ? `Created from ${sourceRegulationForNewVersion.id}`
                : "Admin Configuration",

        createdAt: existingRegulation?.createdAt || new Date().toISOString(),

        updatedAt: new Date().toISOString()
    };

    if (!regulationForm.reportValidity()) return;

    if (!validateRegulation(data, editingRegulationId)) return;

    const wasEditing = Boolean(editingRegulationId);
    const wasNewVersion = Boolean(sourceRegulationForNewVersion);

    if (wasEditing) {
        regulations = regulations.map(item =>
            item.id === editingRegulationId ? data : item
        );
    } else {
        regulations.push(data);
    }

    saveRegulations(regulations);

    editingRegulationId = null;
    sourceRegulationForNewVersion = null;

    renderRegulations();
    closeForm();

    if (wasEditing) {
        alert("Regulation released successfully.");
    } else if (wasNewVersion) {
        alert("New regulation version released successfully.");
    } else {
        alert("New regulation released successfully.");
    }
}

regulationForm.addEventListener("submit", handleSaveRegulation);
releaseRegulationBtn.addEventListener("click", handleReleaseRegulation);

// ==============================
// INITIALIZATION
// ==============================

renderRegulations();
updateCriteriaTotal();
