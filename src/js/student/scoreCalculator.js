import {
    getRegulations,
    getExceptionalActivities,
    getActivities
} from "../share/storage.js";

const EVIDENCE_STORAGE_KEY = "drl_evidences";

const VALID_CRITERIA = [
    "ACADEMIC",
    "VOLUNTEER",
    "SPORTS",
    "CULTURAL"
];

// Read regular evidence from localStorage
function getRegularEvidences() {
    try {
        const data = JSON.parse(
            localStorage.getItem(EVIDENCE_STORAGE_KEY) || "[]"
        );

        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.error("Cannot read regular evidences:", error);
        return [];
    }
}

// Find the active regulation for a semester
function getRegulationForSemester(semester) {
    const regulations = getRegulations();

    return regulations.find(item =>
        item.semester === semester &&
        ["active", "expired"].includes(
            String(item.status).toLowerCase()
        )
    ) || regulations.find(item =>
        !item.semester &&
        String(item.status).toLowerCase() === "active"
    ) || null;
}

// Get criterion ID from regular evidence
function getEvidenceCriteriaId(evidence, activities) {
    if (evidence.criteriaId) {
        return evidence.criteriaId;
    }

    const activity = activities.find(
        (item) => item.id === evidence.activityId
    );

    return activity?.criteriaId || null;
}

// Calculate predicted score for one student in one semester
export function calculatePredictedScore(studentId, semester) {
    if (!studentId || !semester) {
        throw new Error("Thiếu thông tin sinh viên hoặc học kỳ.");
    }

    const regulation = getRegulationForSemester(semester);

    if (!regulation) {
        throw new Error(
            `Không tìm thấy quy định tính điểm đang áp dụng cho học kỳ ${semester}.`
        );
    }

    const scoringRules = regulation.scoringRules || [];
    const criteria = regulation.criteria || [];

    const regularEvidences = getRegularEvidences();
    const exceptionalActivities = getExceptionalActivities();
    const activities = getActivities();

    // Initialize all criteria scores to 0
    const criteriaBreakdown = {};

    criteria.forEach((item) => {
        criteriaBreakdown[item.id] = 0;
    });
    const criteriaDetails = {};

    criteria.forEach((item) => {
        criteriaDetails[item.id] = [];
    });

    // Collect only valid evidence belonging to this student and semester
    const validRegularEvidences = regularEvidences
        .filter((item) =>
            item.studentId === studentId &&
            item.semester === semester &&
            item.status === "APPROVED"
        )
        .map((item) => ({
            id: item.id,
            source: "REGULAR",
            name: item.activityName || "Untitled activity",
            organization: item.organization || "",
            status: item.status,
            criteriaId: getEvidenceCriteriaId(item, activities),
            timestamp: item.verifiedAt || item.submittedAt || ""
        }));

    const validExceptionalActivities = exceptionalActivities
        .filter((item) =>
            item.studentId === studentId &&
            item.semester === semester &&
            item.status === "VALID"
        )
        .map((item) => ({
            id: item.id,
            source: "EXCEPTIONAL",
            name: item.name || "Untitled exceptional activity",
            organization: item.organization || "",
            description: item.description || "",
            status: item.status,
            criteriaId: item.criteriaId || item.assignedCriteria,
            timestamp: item.reviewedAt || item.submittedAt || ""
        }));

    // Combine both evidence sources
    const validEvidences = [
        ...validRegularEvidences,
        ...validExceptionalActivities
    ];

    // Process evidence in chronological order
    validEvidences.sort((a, b) => {
        return String(a.timestamp).localeCompare(String(b.timestamp)) ||
            String(a.id).localeCompare(String(b.id));
    });

    const maxTotalScore = Number(regulation.maxTotalScore ?? 100);

    if (!Number.isFinite(maxTotalScore) || maxTotalScore < 0) {
        throw new Error("Giới hạn tổng điểm trong quy định không hợp lệ.");
    }

    let predictedScore = 0;

    // Calculate points for each valid evidence
    for (const evidence of validEvidences) {
        const criteriaId = evidence.criteriaId;

        if (!VALID_CRITERIA.includes(criteriaId)) {
            console.warn(
                `Evidence ${evidence.id} has an invalid criterion.`
            );
            continue;
        }

        const scoringRule = scoringRules.find(
            (rule) => rule.criteriaId === criteriaId
        );

        const criterion = criteria.find(
            (item) => item.id === criteriaId
        );

        if (!scoringRule || !criterion) {
            console.warn(
                `Missing scoring rule or criterion: ${criteriaId}`
            );
            continue;
        }

        const pointsPerEvidence = Number(scoringRule.points);
        const criterionMaxScore = Number(criterion.maxScore);

        if (
            !Number.isFinite(pointsPerEvidence) ||
            pointsPerEvidence < 0 ||
            !Number.isFinite(criterionMaxScore) ||
            criterionMaxScore < 0
        ) {
            throw new Error(
                `Quy định tính điểm không hợp lệ cho tiêu chí ${criteriaId}.`
            );
        }

        const currentCriterionScore = criteriaBreakdown[criteriaId] || 0;

        const criterionRemaining = Math.max(
            0,
            criterionMaxScore - currentCriterionScore
        );

        const totalRemaining = Math.max(
            0,
            maxTotalScore - predictedScore
        );

        const awardedPoints = Math.min(
            pointsPerEvidence,
            criterionRemaining,
            totalRemaining
        );

        criteriaBreakdown[criteriaId] += awardedPoints;
        predictedScore += awardedPoints;

        criteriaDetails[criteriaId].push({
            evidenceId: evidence.id,
            name: evidence.name,
            organization: evidence.organization,
            description: evidence.description || "",
            source: evidence.source,
            status: evidence.status,
            timestamp: evidence.timestamp,
            awardedPoints,
            pointsPerEvidence
        });
    }

    return {
        studentId,
        semester,
        predictedScore,
        maxTotalScore,
        criteriaBreakdown,
        criteriaDetails,
        validEvidenceCount: validEvidences.length
    };
}
