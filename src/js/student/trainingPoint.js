import {
    getScores,
    getRegulations,
    getAssessmentProposals
} from "../share/storage.js";
import { calculatePredictedScore } from "./scoreCalculator.js";


const trainingPointsView = document.getElementById("training-pointsView");

const semesterSelect = document.getElementById("semesterSelect");
const trainingPointsContent = document.getElementById("trainingPointsContent");

const CRITERIA = [
    { id: "ACADEMIC", name: "Academic" },
    { id: "VOLUNTEER", name: "Volunteer" },
    { id: "SPORTS", name: "Sports" },
    { id: "CULTURAL", name: "Cultural" }
];

function getCurrentStudent() {
    try {
        const raw =
            localStorage.getItem("currentUser") ||
            sessionStorage.getItem("currentUser");

        if (!raw) return { id: "ST001" };

        const user = JSON.parse(raw);

        return {
            id: user.id || user.userId || "ST001"
        };
    } catch {
        return { id: "ST001" };
    }
}

const currentStudent = getCurrentStudent();

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function formatScore(value) {
    const score = Number(value);

    return Number.isFinite(score)
        ? Number(score.toFixed(2)).toString()
        : "0";
}

function getStudentScores() {
    return getScores()
        .filter(score => score.studentId === currentStudent.id)
        .sort((a, b) => {
            return String(b.semester).localeCompare(String(a.semester));
        });
}

function getRegulationBySemester(semester) {
    const regulations = getRegulations();

    return regulations.find(regulation =>
        regulation.semester === semester &&
        ["active", "expired"].includes(
            String(regulation.status).toLowerCase()
        )
    ) || regulations.find(regulation =>
        !regulation.semester &&
        String(regulation.status).toLowerCase() === "active"
    ) || null;
}

function hasOfficialResult(semester, score) {
    const proposals = getAssessmentProposals();

    const approvedProposal = proposals.some(proposal =>
        proposal.semester === semester &&
        proposal.status === "UNIVERSITY APPROVED" &&
        (proposal.students || []).some(student =>
            student.studentId === currentStudent.id
        )
    );

    return approvedProposal && score.officialScore !== null &&
        score.officialScore !== undefined;
}

function populateSemesterOptions(scores) {
    if (!semesterSelect) return;

    const previousValue = semesterSelect.value;

    const semesters = [...new Set(
        scores.map(score => score.semester).filter(Boolean)
    )];

    const regulations = getRegulations();

    const activeRegulation = regulations.find(regulation =>
        String(regulation.status).toLowerCase() === "active"
    );

    semesterSelect.innerHTML = semesters.map(semester => `
        <option value="${escapeHTML(semester)}">
            ${escapeHTML(semester)}
        </option>
    `).join("");

    if (semesters.includes(previousValue)) {
        semesterSelect.value = previousValue;
    } else if (
        activeRegulation &&
        semesters.includes(activeRegulation.semester)
    ) {
        semesterSelect.value = activeRegulation.semester;
    } else if (semesters.length > 0) {
        semesterSelect.value = semesters[0];
    }
}

function renderScoreSummary(score, regulation, calculatedScore) {
    const maximumScore = regulation
        ? Number(regulation.maxTotalScore)
        : null;

    const officialAvailable = hasOfficialResult(score.semester, score);

    return `
        <div class="training-score-grid">
            <article class="training-score-card">
                <p class="score-label">Maximum Score</p>
                <h3>${maximumScore !== null && Number.isFinite(maximumScore)
                    ? formatScore(maximumScore)
                    : "—"}</h3>
                <p>Maximum points allowed</p>
            </article>

            <article class="training-score-card predicted">
                <p class="score-label">Predicted Score</p>
                <h3>${formatScore(calculatedScore.predictedScore)}</h3>
                <p>Based on approved evidence</p>
            </article>

            <article class="training-score-card official">
                <p class="score-label">Official Score</p>
                ${
                    officialAvailable
                        ? `
                            <h3>${formatScore(score.officialScore)}</h3>
                            <p>Finalized by University</p>
                        `
                        : `
                            <h3>—</h3>
                            <p>Not finalized yet</p>
                        `
                }
            </article>
        </div>
    `;
}

function renderCriteriaBreakdown(calculatedScore, regulation) {
    const breakdown = calculatedScore.criteriaBreakdown || {};
    const details = calculatedScore.criteriaDetails || {};
    const criteria = regulation?.criteria || [];

    return `
        <section class="criteria-breakdown">
            <div class="breakdown-heading">
                <h3>Score Breakdown</h3>
                <p>Points accumulated by training criteria</p>
            </div>

            <div class="criteria-list">
                ${CRITERIA.map(item => {
                    const criterion = criteria.find(
                        current => current.id === item.id
                    );

                    const points = Number(breakdown[item.id] || 0);
                    const maximum = criterion
                        ? Number(criterion.maxScore)
                        : null;

                    const percentage = maximum > 0
                        ? Math.min(100, points / maximum * 100)
                        : 0;

                    const records = details[item.id] || [];

                    return `
                        <article class="criterion-item">
                            <div class="criterion-info">
                                <strong>${item.name}</strong>
                                <span>
                                    ${formatScore(points)}
                                    /
                                    ${maximum !== null && Number.isFinite(maximum)
                                        ? formatScore(maximum)
                                        : "—"}
                                </span>
                            </div>

                            <div class="criterion-progress">
                                <div
                                    class="criterion-progress-fill"
                                    style="width: ${percentage}%"
                                ></div>
                            </div>

                            <details class="criterion-details">
                                <summary>
                                    View evidence (${records.length})
                                </summary>

                                <div class="evidence-breakdown-list">
                                    ${records.length > 0
                                        ? records.map(record => `
                                            <div class="evidence-breakdown-item">
                                                <div class="evidence-breakdown-info">
                                                    <strong>${record.name}</strong>

                                                    <span>
                                                        ${record.source === "REGULAR"
                                                            ? "Regular Evidence"
                                                            : "Exceptional Activity"}
                                                    </span>

                                                    ${record.organization
                                                        ? `<span>${record.organization}</span>`
                                                        : ""}
                                                </div>

                                                <div class="evidence-breakdown-score">
                                                    <strong>
                                                        +${formatScore(record.awardedPoints)}
                                                        pts
                                                    </strong>
                                                    ${record.awardedPoints < record.pointsPerEvidence
                                                        ? `<span>Limit reached</span>`
                                                        : ""}
                                                </div>
                                            </div>
                                        `).join("")
                                        : `<p>No valid evidence records.</p>`
                                    }
                                </div>
                            </details>
                        </article>
                    `;
                }).join("")}
            </div>
        </section>
    `;
}

function renderTrainingPoints() {
    if (!trainingPointsView || !trainingPointsContent) return;

    const studentScores = getStudentScores();

    if (studentScores.length === 0) {
        if (semesterSelect) {
            semesterSelect.innerHTML = "";
            semesterSelect.disabled = true;
        }

        trainingPointsContent.innerHTML = `
            <div class="empty-state">
                <h3>No training point records</h3>
                <p>Your training point results will appear here.</p>
            </div>
        `;
        return;
    }

    if (semesterSelect) {
        semesterSelect.disabled = false;
    }

    populateSemesterOptions(studentScores);

    const selectedSemester = semesterSelect?.value ||
        studentScores[0].semester;

    const score = studentScores.find(
        item => item.semester === selectedSemester
    );

    if (!score) {
        trainingPointsContent.innerHTML = `
            <div class="empty-state">
                <p>No score record found for this semester.</p>
            </div>
        `;
        return;
    }

    const regulation = getRegulationBySemester(selectedSemester);

    if (!regulation) {
        trainingPointsContent.innerHTML = `
            <div class="empty-state">
                <h3>Regulation not available</h3>
                <p>
                    No active scoring regulation was found
                    for ${escapeHTML(selectedSemester)}.
                </p>
            </div>
        `;
        return;
    }

    let calculatedScore;

    try {
        calculatedScore = calculatePredictedScore(
            currentStudent.id,
            selectedSemester
        );
    } catch (error) {
        console.error("Failed to calculate predicted score:", error);

        trainingPointsContent.innerHTML = `
            <div class="empty-state">
                <h3>Unable to calculate training points</h3>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;
        return;
    }

    trainingPointsContent.innerHTML = `
        <div class="training-semester-heading">
            <h3>${escapeHTML(selectedSemester)}</h3>
            <p>
                Regulation:
                ${escapeHTML(regulation.name || "Not available")}
            </p>
        </div>

        ${renderScoreSummary(score, regulation, calculatedScore)}

        ${renderCriteriaBreakdown(calculatedScore, regulation)}
    `;
}

// Automatically reload when score-related data changes
function watchScoreChanges() {
    const watchedKeys = [
        "scores",
        "regulations",
        "assessmentProposals",
        "exceptionalActivities",
        "drl_evidences"
    ];

    function getDataSnapshot() {
        return watchedKeys
            .map(key => localStorage.getItem(key) || "")
            .join("|");
    }

    let previousSnapshot = getDataSnapshot();
    let isReloading = false;

    function checkForChanges() {
        if (isReloading) return;

        const currentSnapshot = getDataSnapshot();

        if (currentSnapshot !== previousSnapshot) {
            isReloading = true;
            window.location.reload();
        }
    }

    // Detect changes made in another tab
    window.addEventListener("storage", (event) => {
        if (watchedKeys.includes(event.key)) {
            checkForChanges();
        }
    });

    // Detect changes made in the current tab
    setInterval(checkForChanges, 1000);
}

if (semesterSelect) {
    semesterSelect.addEventListener("change", renderTrainingPoints);
}

watchScoreChanges();
renderTrainingPoints();
