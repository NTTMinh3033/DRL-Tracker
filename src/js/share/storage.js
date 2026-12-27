export const STORAGE_KEYS = {
    activities: "activities",
    exceptionalActivities: "exceptionalActivities",
    scores: "scores",
    assessmentProposals: "assessmentProposals",
    systemLog: "SystemLog",
    notifications: "Notification",
    lockedSemesters: "lockedSemesters",
    regulations: "regulations",
    appeals: "appeals",
    accounts: "accounts",
    accountRequests: "accountRequests"
};

import { mockAccounts } from "../auth/mockAccounts.js";

const SEED_DATA = {
    activities: [
        {
            id: "ACT-FAC-001",
            name: "Seminar nghiên cứu khoa học sinh viên",
            description: "Chia sẻ các đề tài và kết quả nghiên cứu trong Khoa.",
            organization: "Khoa Công nghệ thông tin",
            approvalLevel: "FACULTY",
            facultyId: "FAC-CS",
            facultyName: "Khoa Công nghệ thông tin",
            criteriaId: "ACADEMIC",
            startTime: "2026-12-27T08:00:00",
            endTime: "2026-12-27T11:00:00",
            capacity: 100,
            registeredCount: 0,
            registrationDeadline: "2026-12-26T23:59:00",
            location: "Hội trường Khoa",
            status: "Pending Approval"
        },
        {
            id: "ACT-FAC-002",
            name: "Workshop Định hướng nghề nghiệp IT",
            description: "Workshop chia sẻ kinh nghiệm nghề nghiệp, kỹ năng phỏng vấn và định hướng cho sinh viên ngành Công nghệ thông tin.",
            organization: "CLB IT",
            approvalLevel: "FACULTY",
            facultyId: "FAC-CS",
            facultyName: "Khoa Công nghệ thông tin",
            criteriaId: "ACADEMIC",
            startTime: "2026-12-30T09:30:00",
            endTime: "2026-12-30T12:00:00",
            capacity: 50,
            registeredCount: 47,
            registrationDeadline: "2026-12-28T23:59:00",
            location: "HCMUS - Campus 1",
            status: "Approved"
        },
        {
            id: "ACT-FAC-003",
            name: "Seminar Trí tuệ nhân tạo",
            description: "Seminar giới thiệu các ứng dụng AI trong học tập, nghiên cứu và phát triển phần mềm.",
            organization: "CLB IT",
            approvalLevel: "FACULTY",
            facultyId: "FAC-CS",
            facultyName: "Khoa Công nghệ thông tin",
            criteriaId: "ACADEMIC",
            startTime: "2027-01-05T08:00:00",
            endTime: "2027-01-05T10:00:00",
            capacity: 80,
            registeredCount: 72,
            registrationDeadline: "2027-01-03T23:59:00",
            location: "HCMUS - Campus 1",
            status: "Approved"
        },
        {
            id: "ACT-UNI-001",
            name: "Ngày hội văn hóa sinh viên",
            description: "Hoạt động giao lưu văn hóa dành cho sinh viên toàn Trường.",
            organization: "Đoàn Hội Sinh viên Trường",
            approvalLevel: "UNIVERSITY",
            criteriaId: "CULTURAL",
            startTime: "2027-01-10T08:00:00",
            endTime: "2027-01-10T16:00:00",
            capacity: 300,
            registeredCount: 0,
            registrationDeadline: "2027-01-08T23:59:00",
            location: "Sân trường",
            status: "Pending Approval"
        },
        {
            id: "ACT-UNI-002",
            name: "Ngày hội hiến máu tình nguyện",
            description: "Tham gia hoạt động hiến máu tình nguyện nhằm hỗ trợ cộng đồng và lan tỏa tinh thần nhân ái.",
            organization: "Đoàn Hội Sinh viên",
            approvalLevel: "UNIVERSITY",
            criteriaId: "VOLUNTEER",
            startTime: "2027-01-15T07:30:00",
            endTime: "2027-01-15T11:30:00",
            capacity: 100,
            registeredCount: 65,
            registrationDeadline: "2027-01-13T23:59:00",
            location: "HCMUS - Campus 1",
            status: "Approved"
        },
        {
            id: "ACT-UNI-003",
            name: "Hội thao sinh viên 2026",
            description: "Hoạt động thể thao giao lưu giữa các khoa, khuyến khích rèn luyện sức khỏe và tinh thần đồng đội.",
            organization: "Đoàn Hội Sinh viên",
            approvalLevel: "UNIVERSITY",
            criteriaId: "SPORTS",
            startTime: "2027-01-20T09:30:00",
            endTime: "2027-01-20T12:00:00",
            capacity: 30,
            registeredCount: 30,
            registrationDeadline: "2027-01-18T23:59:00",
            location: "Sân thể thao HCMUS",
            status: "Approved"
        },
        {
            id: "ACT-UNI-004",
            name: "Chương trình tình nguyện mùa đông",
            description: "Chương trình tình nguyện hỗ trợ cộng đồng, tổ chức các hoạt động thiện nguyện và giao lưu.",
            organization: "Đoàn Hội Sinh viên",
            approvalLevel: "UNIVERSITY",
            criteriaId: "VOLUNTEER",
            startTime: "2027-01-25T13:30:00",
            endTime: "2027-01-25T17:00:00",
            capacity: 60,
            registeredCount: 20,
            registrationDeadline: "2027-01-23T23:59:00",
            location: "Khu vực TP. Hồ Chí Minh",
            status: "Approved"
        },
        {
            id: "ACT-UNI-005",
            name: "Ngày hội thể thao sức trẻ",
            description: "Hoạt động chạy bộ và các trò chơi vận động tập thể đầu học kỳ.",
            organization: "CLB Thể thao",
            approvalLevel: "UNIVERSITY",
            criteriaId: "SPORTS",
            startTime: "2027-01-30T07:00:00",
            endTime: "2027-01-30T10:30:00",
            capacity: 70,
            registeredCount: 70,
            registrationDeadline: "2027-01-28T23:59:00",
            location: "Sân thể thao HCMUS",
            status: "Approved"
        }
    ],
    exceptionalActivities: [
        {
            id: "EXC001",
            studentId: "ST001",
            studentName: "Nguyen Van A",
            facultyId: "FAC-CS",
            facultyName: "Khoa Công nghệ thông tin",
            name: "Cuộc thi Olympic Tin học sinh viên",
            description: "Đạt giải tại cuộc thi Olympic Tin học cấp quốc gia.",
            evidenceLink: "https://",
            semester: "2026-Fall",
            suggestedCriteriaId: "ACADEMIC",
            criteriaId: null,

            status: "PENDING"
        }
    ],
    scores: [
        {
            studentId: "ST001",
            studentName: "Nguyen Van A",
            facultyId: "FAC-CS",
            facultyName: "Khoa Công nghệ thông tin",
            semester: "2026-Fall",
            predictedScore: 0,
            officialScore: null,
            criteriaBreakdown: {
                ACADEMIC: 0,
                VOLUNTEER: 0,
                SPORTS: 0,
                CULTURAL: 0
            }
        },
        {
            studentId: "ST002",
            studentName: "Tran Thi B",
            facultyId: "FAC-CS",
            facultyName: "Khoa Công nghệ thông tin",
            semester: "2026-Fall",
            predictedScore: 0,
            officialScore: null,
            criteriaBreakdown: {
                ACADEMIC: 0,
                VOLUNTEER: 0,
                SPORTS: 0,
                CULTURAL: 0
            }
        },
        {
            studentId: "ST001",
            studentName: "Nguyen Van A",
            facultyId: "FAC-CS",
            facultyName: "Khoa Công nghệ thông tin",
            semester: "2025-Fall",
            predictedScore: 0,
            officialScore: null,
            criteriaBreakdown: {
                ACADEMIC: 0,
                VOLUNTEER: 0,
                SPORTS: 0,
                CULTURAL: 0
            }
        },
        {
            studentId: "ST002",
            studentName: "Tran Thi B",
            facultyId: "FAC-CS",
            facultyName: "Khoa Công nghệ thông tin",
            semester: "2025-Fall",
            predictedScore: 0,
            officialScore: null,
            criteriaBreakdown: {
                ACADEMIC: 0,
                VOLUNTEER: 0,
                SPORTS: 0,
                CULTURAL: 0
            }
        }
    ],
    assessmentProposals: [
        {
            id: "PROP001",
            facultyId: "FAC-CS",
            facultyName: "Khoa Công nghệ thông tin",
            facultyOfficerId: "FO001",
            semester: "2025-Fall",
            status: "FACULTY RECOMMENDED",
            submittedAt: "2026-12-10T09:00:00.000Z",
            students: [
                {
                    studentId: "ST001",
                    studentName: "Nguyen Van A",
                    predictedScore: 0,
                    proposedScore: 0
                },
                {
                    studentId: "ST002",
                    studentName: "Tran Thi B",
                    predictedScore: 0,
                    proposedScore: 0
                }
            ]
        }
    ],
    regulations: [
        {
            id: "REG-2026-FALL",
            name: "Training Point Regulation 2026",
            version: "1.0",
            source: "QD-1028-2739-QC-DRL-2020_2023",
            academicYear: "2026",
            semester: "2026-Fall",
            effectiveFrom: "2026-08-01",
            effectiveTo: "2027-01-31",
            status: "Active",
            maxTotalScore: 100,

            criteria: [
                {
                    id: "ACADEMIC",
                    name: "Academic",
                    maxScore: 30
                },
                {
                    id: "VOLUNTEER",
                    name: "Volunteer",
                    maxScore: 25
                },
                {
                    id: "SPORTS",
                    name: "Sports",
                    maxScore: 25
                },
                {
                    id: "CULTURAL",
                    name: "Cultural",
                    maxScore: 20
                }
            ],

            scoringRules: [
                {
                    id: "RULE-ACADEMIC",
                    criteriaId: "ACADEMIC",
                    points: 5
                },
                {
                    id: "RULE-VOLUNTEER",
                    criteriaId: "VOLUNTEER",
                    points: 5
                },
                {
                    id: "RULE-SPORTS",
                    criteriaId: "SPORTS",
                    points: 3
                },
                {
                    id: "RULE-CULTURAL",
                    criteriaId: "CULTURAL",
                    points: 2
                }
            ],
            createdAt: "2026-12-26T00:00:00.000Z",
            updatedAt: "2026-12-26T00:00:00.000Z"
        },
                {
            id: "REG-2025-FALL",
            name: "Training Point Regulation 2025",
            version: "1.0",
            source: "QD-1028-2739-QC-DRL-2020_2023",
            academicYear: "2025",
            semester: "2025-Fall",
            effectiveFrom: "2025-08-01",
            effectiveTo: "2026-01-31",
            status: "Active",
            maxTotalScore: 100,

            criteria: [
                {
                    id: "ACADEMIC",
                    name: "Academic",
                    maxScore: 30
                },
                {
                    id: "VOLUNTEER",
                    name: "Volunteer",
                    maxScore: 25
                },
                {
                    id: "SPORTS",
                    name: "Sports",
                    maxScore: 25
                },
                {
                    id: "CULTURAL",
                    name: "Cultural",
                    maxScore: 20
                }
            ],

            scoringRules: [
                {
                    id: "RULE-ACADEMIC",
                    criteriaId: "ACADEMIC",
                    points: 5
                },
                {
                    id: "RULE-VOLUNTEER",
                    criteriaId: "VOLUNTEER",
                    points: 5
                },
                {
                    id: "RULE-SPORTS",
                    criteriaId: "SPORTS",
                    points: 3
                },
                {
                    id: "RULE-CULTURAL",
                    criteriaId: "CULTURAL",
                    points: 2
                }
            ],
            createdAt: "2025-12-26T00:00:00.000Z",
            updatedAt: "2025-12-26T00:00:00.000Z"
        }
    ],
    accounts: mockAccounts.map(({ password, ...account }) => ({
        ...account,
        status: "ACTIVE"
    })),
    accountRequests: [
        {
            id: "REQ-ORG-001",
            requesterId: "ORG002",
            username: "organization2",
            name: "Student Club",
            requestedRole: "ORGANIZATION",
            organizationName: "Student Club",
            status: "PENDING",
            submittedAt: "2026-12-26T09:00:00.000Z"
        },
        {
            id: "REQ-ORG-002",
            requesterId: "ORG003",
            username: "organization3",
            name: "Student Club",
            requestedRole: "ORGANIZATION",
            organizationName: "Student Club",
            status: "PENDING",
            submittedAt: "2026-12-26T09:00:00.000Z"
        },
        {
            id: "REQ-FO-001",
            requesterId: "FO002",
            username: "faculty2",
            name: "Faculty Officer 2",
            requestedRole: "FACULTY_OFFICER",
            facultyId: "FAC-CS",
            status: "PENDING",
            submittedAt: "2026-12-26T10:00:00.000Z"
        },
        {
            id: "REQ-UO-001",
            requesterId: "UO002",
            username: "university2",
            name: "University Officer 2",
            requestedRole: "UNIVERSITY_OFFICER",
            status: "PENDING",
            submittedAt: "2026-12-26T11:00:00.000Z"
        }
    ]
};

function clone(value) {
    return JSON.parse(JSON.stringify(value));
}

function readCollection(name) {
    const key = STORAGE_KEYS[name];
    const raw = localStorage.getItem(key);
    if (raw === null) {
        const seed = clone(SEED_DATA[name] || []);
        localStorage.setItem(key, JSON.stringify(seed));
        return seed;
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
        throw new Error(`Invalid ${key} data in localStorage.`);
    }
    return parsed;
}

function saveCollection(name, list) {
    if (!Array.isArray(list)) {
        throw new TypeError(`${STORAGE_KEYS[name]} data must be an array.`);
    }
    localStorage.setItem(STORAGE_KEYS[name], JSON.stringify(list));
}

function getActor(actor) {
    if (actor) return actor;
    const raw = sessionStorage.getItem("drl_tracker_session");
    if (!raw) return { id: "UNKNOWN", name: "Unknown user" };
    return JSON.parse(raw);
}

//uc10
export function addSystemLogEntry(action) {
    if (!action || typeof action !== "object") {
        throw new TypeError("Audit log entry not valid.");
    }

    if (!action.action || !action.entityType) {
        throw new Error("Audit log needs action and entityType.");
    }

    const actor = getActor();
    const logs = readCollection("systemLog");

    const logEntry = {
        id: `LOG-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
        actorId: action.actorId || actor.id,
        actorName: action.actorName || actor.name,
        action: action.action,
        entityType: action.entityType,
        entityId: action.entityId || null,
        reason: action.reason || "",
        ...action
    };

    logs.unshift(logEntry);
    saveCollection("systemLog", logs);

    return logEntry;
}

//uc10
export function recordAction(action, notification) {
    addSystemLogEntry(action);

    if (!notification) return;

    const notifications = readCollection("notifications");
    const notificationList = Array.isArray(notification)
        ? notification
        : [notification];

    for (const item of notificationList) {
        notifications.unshift({
            id: `NOT-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            createdAt: new Date().toISOString(),
            read: false,
            ...item
        });
    }

    saveCollection("notifications", notifications);
}


function assertReason(reason, message = "Enter the reason") {
    const normalized = String(reason ?? "").trim();
    if (!normalized) throw new Error(message);
    return normalized;
}

function normalizeScore(value) {
    const score = Number(value);
    if (!Number.isFinite(score) || score < 0 || score > 100) {
        throw new Error("Score must be a number between 0 and 100.");
    }
    return score;
}

function assertProposalEditable(proposal) {
    if (!proposal) {
        throw new Error("Proposal not found.");
    }

    if (proposal.status !== "FACULTY RECOMMENDED") {
        throw new Error("Proposal is no longer pending review.");
    }
}

function findProposal(proposals, proposalId) {
    const proposal = proposals.find((item) => item.id === proposalId);
    if (!proposal) throw new Error("Score proposal not found.");
    return proposal;
}

export function initializeSeedData() {
    for (const name of [
        "activities",
        "exceptionalActivities",
        "scores",
        "assessmentProposals",
        "systemLog",
        "notifications",
        "regulations",
        "appeals",
        "accounts",
        "accountRequests"
    ]) {
        readCollection(name);
    }

    getLockedSemesters();
}

export function getActivities() {
    return readCollection("activities");
}

export function saveActivities(activities) {
    saveCollection("activities", activities);
}

export function getExceptionalActivities() {
    return readCollection("exceptionalActivities");
}

export function submitExceptionalActivity(record) {
    const suggestedCriteriaId =
        record.suggestedCriteriaId || record.assignedCriteria;

    if (
        !record.studentId ||
        !record.name ||
        !record.activityDate ||
        !record.organization ||
        !suggestedCriteriaId ||
        !record.evidenceLink
    ) {
        throw new Error("Missing required exceptional activity information.");
    }

    const validCriteria = [
        "ACADEMIC",
        "VOLUNTEER",
        "SPORTS",
        "CULTURAL"
    ];

    if (!validCriteria.includes(suggestedCriteriaId)) {
        throw new Error("Invalid exceptional activity criterion.");
    }

    const records = getExceptionalActivities();

    const newRecord = {
        id: `EXC-${Date.now()}`,

        ...record,

        suggestedCriteriaId,
        criteriaId: null,

        submittedAt: new Date().toISOString(),
        status: "PENDING",

        reviewNote: "",
        reviewedAt: null,
        reviewedBy: null
    };

    records.unshift(newRecord);

    saveCollection("exceptionalActivities", records);

    recordAction({
        actorId: record.studentId,
        actorName: record.studentName,
        action: "SUBMIT_EXCEPTIONAL_ACTIVITY",
        entityType: "ExceptionalActivity",
        entityId: newRecord.id
    });

    return newRecord;
}

export function resubmitExceptionalActivity(
    exceptionalId,
    studentId,
    evidenceLink,
    description = ""
) {
    const records = getExceptionalActivities();

    const record = records.find(
        (item) =>
            item.id === exceptionalId &&
            item.studentId === studentId
    );

    if (!record) {
        throw new Error("Exceptional activity record not found.");
    }

    if (record.status !== "REQUIRES ADDITIONAL EVIDENCE") {
        throw new Error("This record does not require additional evidence.");
    }

    const normalizedLink = String(evidenceLink || "").trim();

    if (!normalizedLink) {
        throw new Error("Please provide the revised evidence link.");
    }

    // Preserve previous review feedback.
    record.reviewHistory = record.reviewHistory || [];

    if (record.reviewNote) {
        record.reviewHistory.push({
            note: record.reviewNote,
            reviewedAt: record.reviewedAt || null,
            reviewedBy: record.reviewedBy || null
        });
    }

    record.evidenceLink = normalizedLink;

    if (description.trim()) {
        record.description = record.description
            ? `${record.description}\nAdditional: ${description.trim()}`
            : description.trim();
    }

    record.status = "PENDING";
    record.statusUpdatedAt = new Date().toISOString();
    record.reviewNote = "";
    record.reviewedAt = null;
    record.reviewedBy = null;
    record.submittedAt = new Date().toISOString();

    saveCollection("exceptionalActivities", records);

    recordAction({
        actorId: studentId,
        action: "RESUBMIT_EXCEPTIONAL_ACTIVITY",
        entityType: "ExceptionalActivity",
        entityId: exceptionalId
    });

    return record;
}

export function getScores() {
    return readCollection("scores");
}

export function saveScores(scores) {
    saveCollection("scores", scores);
}

// UC14 
export function getRegulations() {
    return readCollection("regulations");
}
// UC14 
export function saveRegulations(regulations) {
    saveCollection("regulations", regulations);
}
// UC14 
export function getAssessmentProposals() {
    return readCollection("assessmentProposals");
}

//uc10
export function getSystemLog() {
    return readCollection("systemLog")
        .sort((a, b) =>
            new Date(b.timestamp) - new Date(a.timestamp)
        );
}


export function getNotifications() {
    return readCollection("notifications");
}

// UC04 - Appeal Management
export function getAppeals() {
    return readCollection("appeals");
}

export function saveAppeals(appeals) {
    saveCollection("appeals", appeals);
}


// UC04 - Submit Appeal
export function submitAppeal({
    studentId,
    studentName,
    targetType,
    targetId,
    justification,
    additionalProofUrl = ""
}) {
    const normalizedReason = assertReason(
        justification,
        "Please enter a reason for the appeal."
    );

    if (!studentId || !targetId) {
        throw new Error("Missing student or evidence information for the appeal.");
    }

    if (!["REGULAR_EVIDENCE", "EXCEPTIONAL_ACTIVITY"].includes(targetType)) {
        throw new Error("Invalid appeal evidence type.");
    }

    let target;
    let recipientType;
    let recipientId;
    let recipientName;
    let statusUpdatedAt;

    // Find the original target even when the submitted record is a copy.
    if (targetType === "REGULAR_EVIDENCE") {
        const evidence = JSON.parse(
            localStorage.getItem("drl_evidences") || "[]"
        );

        target = evidence.find((item) =>
            item.id === targetId &&
            item.studentId === studentId
        );

        if (!target) {
            throw new Error("Student evidence record not found.");
        }

        if (!["REJECTED", "INVALID"].includes(target.status)) {
            throw new Error("Only rejected evidence can be appealed.");
        }

        const activity = getActivities().find(
            (item) => item.id === target.activityId
        );

        statusUpdatedAt =
            target.statusUpdatedAt ||
            target.reviewedAt ||
            target.updatedAt;

        recipientType = "ORGANIZATION";
        recipientId = activity?.organizationId || activity?.organization;
        recipientName = activity?.organization || "Organization";

    } else {
        target = getExceptionalActivities().find((item) =>
            item.id === targetId &&
            item.studentId === studentId
        );

        if (!target) {
            throw new Error("Exceptional activity not found.");
        }

        if (target.status !== "INVALID") {
            throw new Error("Only rejected exceptional activities can be appealed.");
        }

        statusUpdatedAt =
            target.statusUpdatedAt ||
            target.reviewedAt ||
            target.updatedAt;

        recipientType = "FACULTY_OFFICER";
        recipientId = target.facultyOfficerId || target.facultyId;
        recipientName = target.facultyName || "Faculty Assessment Officer";
    }

    if (!statusUpdatedAt) {
        throw new Error(
            "Unable to determine when the status was updated. Please contact the administrator."
        );
    }

    // Validate the 7-day appeal deadline.
    const updatedTime = new Date(statusUpdatedAt).getTime();
    const now = Date.now();
    const appealDeadline = 7 * 24 * 60 * 60 * 1000;

    if (
        !Number.isFinite(updatedTime) ||
        updatedTime > now ||
        now - updatedTime > appealDeadline
    ) {
        throw new Error("The 7-day deadline to submit an appeal has passed.");
    }

    if (!recipientId) {
        throw new Error("Unable to determine the recipient for this appeal.");
    }

    const appeals = getAppeals();

    // All copies of the same original target share one originalTargetId.
    const originalTargetId =
        target.originalTargetId ||
        target.originalEvidenceId ||
        target.id;

    // Count all appeals belonging to the same student and original target.
    const previousAppeals = appeals.filter((item) =>
        item.studentId === studentId &&
        item.targetType === targetType &&
        (item.originalTargetId || item.targetId) === originalTargetId
    );

    if (previousAppeals.length >= 5) {
        throw new Error("You have reached the limit of 5 appeals for this evidence.");
    }

    const appealTime = new Date().toISOString();

    const appeal = {
        id: `APL-${Date.now()}`,
        studentId,
        studentName: studentName || target.studentName || "Student",

        targetType,
        targetId,
        originalTargetId,
        targetName:
            target.activityName ||
            target.name ||
            "Training point evidence",

        activityId: target.activityId || null,
        activityName: target.activityName || target.name || "",
        criteriaId: target.criteriaId || null,
        semester: target.semester || "",

        activitySnapshot: targetType === "EXCEPTIONAL_ACTIVITY"
            ? {
                name: target.name,
                activityDate: target.activityDate,
                organization: target.organization,
                description: target.description,
                evidenceLink: target.evidenceLink,
                criteriaId: target.criteriaId,
                suggestedCriteriaId: target.suggestedCriteriaId,
                semester: target.semester,
                facultyId: target.facultyId,
                facultyName: target.facultyName
            }
            : null,

        originalStatus: target.status,
        statusUpdatedAt,

        justification: normalizedReason,
        additionalProofUrl: String(additionalProofUrl || "").trim(),

        recipientType,
        recipientId,
        recipientName,

        status: "PENDING",
        submittedAt: appealTime,
        appealNumber: previousAppeals.length + 1
    };

    if (targetType === "REGULAR_EVIDENCE") {
        const evidenceList = JSON.parse(
            localStorage.getItem("drl_evidences") || "[]"
        );

        const originalEvidence = evidenceList.find(
            (item) =>
                item.id === targetId &&
                item.studentId === studentId
        );

        if (!originalEvidence) {
            throw new Error("Original evidence not found.");
        }

        const reviewRecordId = `${originalEvidence.id}-APL-${Date.now()}`;

        // Preserve the previous record.
        originalEvidence.originalTargetId = originalTargetId;
        originalEvidence.status = "INVALID";
        originalEvidence.appealSubmittedAt = appealTime;
        originalEvidence.appealId = appeal.id;

        // Create a new copy for Organization review.
        const appealEvidence = {
            ...originalEvidence,
            id: reviewRecordId,
            originalTargetId,
            originalEvidenceId: originalTargetId,
            status: "PENDING",
            appealId: appeal.id,
            submittedAt: appealTime,
            statusUpdatedAt: appealTime,
            reviewedAt: null,
            verifiedAt: null,
            verifiedBy: null,
            reviewNote: ""
        };

        appeal.originalRecordId = originalTargetId;
        appeal.reviewRecordId = reviewRecordId;

        evidenceList.unshift(appealEvidence);

        localStorage.setItem(
            "drl_evidences",
            JSON.stringify(evidenceList)
        );
    }

    if (targetType === "EXCEPTIONAL_ACTIVITY") {
        const records = getExceptionalActivities();

        const originalRecord = records.find(
            (item) =>
                item.id === targetId &&
                item.studentId === studentId
        );

        if (!originalRecord) {
            throw new Error("Original exceptional activity not found.");
        }

        const reviewRecordId = `${originalRecord.id}-APL-${Date.now()}`;

        // Preserve the original exceptional activity.
        originalRecord.originalTargetId =
            originalRecord.originalTargetId || originalRecord.id;
        originalRecord.status = "INVALID";
        originalRecord.appealSubmittedAt = appealTime;
        originalRecord.appealId = appeal.id;

        // Create a copy for Faculty Officer review.
        const appealRecord = {
            ...originalRecord,
            id: reviewRecordId,
            originalTargetId,
            status: "PENDING",
            originalExceptionalId: originalRecord.id,
            appealId: appeal.id,
            submittedAt: appealTime,
            statusUpdatedAt: appealTime,
            reviewedAt: null,
            reviewedBy: null,
            reviewNote: ""
        };

        appeal.originalRecordId = originalRecord.id;
        appeal.reviewRecordId = reviewRecordId;

        records.unshift(appealRecord);
        saveCollection("exceptionalActivities", records);
    }

    appeals.unshift(appeal);
    saveAppeals(appeals);

    recordAction({
        actorId: studentId,
        actorName: appeal.studentName,
        action: "APPEAL_SUBMITTED",
        entityType: "Appeal",
        entityId: appeal.id,
        reason: normalizedReason,
        targetType,
        targetId
    }, {
        recipientId,
        type: "NEW_APPEAL",
        message: `Student ${appeal.studentName} submitted an appeal for "${appeal.targetName}".`,
        entityId: appeal.id
    });

    return appeal;
}

export function getLockedSemesters() {
    const raw = localStorage.getItem(STORAGE_KEYS.lockedSemesters);
    if (raw === null) {
        localStorage.setItem(STORAGE_KEYS.lockedSemesters, JSON.stringify([]));
        return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.some((semester) => typeof semester !== "string")) {
        throw new Error(`Invalid ${STORAGE_KEYS.lockedSemesters} data in localStorage.`);
    }
    return parsed;
}

export function reviewActivity(activityId, decision, reason, actor) {
    const activities = getActivities();

    const activity = activities.find(
        (item) => item.id === activityId
    );

    if (!activity || activity.status !== "Pending Approval") {
        throw new Error("Activity is no longer pending approval.");
    }

    if (!["approve", "reject"].includes(decision)) {
        throw new Error("Invalid activity review decision.");
    }

    const reviewer = getActor(actor);

    const rejectionReason =
        decision === "reject" ? assertReason(reason) : "";

    activity.status = decision === "approve" ? "Approved" : "Draft";
    activity.reviewReason = rejectionReason;
    activity.reviewedAt = new Date().toISOString();
    activity.reviewedBy = reviewer.id;

    saveActivities(activities);

    const action = decision === "approve"
        ? "APPROVE_ACTIVITY"
        : "REJECT_ACTIVITY";

    recordAction({
        actorId: reviewer.id,
        actorName: reviewer.name,
        action,
        entityType: "Activity",
        entityId: activity.id,
        reason: rejectionReason
    }, 
    {
        recipientId: activity.organizationId || activity.organization,
        type: action,
        message: decision === "approve"
            ? `Activity "${activity.name}" has been approved.`
            : `Activity "${activity.name}" was returned to draft: ${rejectionReason}`,
        entityId: activity.id
    });
}

export function reviewExceptionalActivity(exceptionalId, decision, details = {}, actor) {
    const records = getExceptionalActivities();
    const record = records.find((item) => item.id === exceptionalId);

    if (!record || record.status !== "PENDING") {
        throw new Error("Exceptional activity is no longer pending review.");
    }

    if (!["VALID", "REQUIRES ADDITIONAL EVIDENCE", "INVALID"].includes(decision)) {
        throw new Error("Invalid verification decision.");
    }

    const reviewer = getActor(actor);
    let reason = "";

    if (decision === "VALID") {
        const criteriaId = String(
            details.criteriaId || details.assignedCriteria || ""
        ).trim();

        const validCriteria = [
            "ACADEMIC",
            "VOLUNTEER",
            "SPORTS",
            "CULTURAL"
        ];

        if (!validCriteria.includes(criteriaId)) {
            throw new Error("Please select a valid criterion.");
        }

        record.criteriaId = criteriaId;
        record.assignedCriteria = criteriaId;

        // Points are calculated dynamically by UC03.
        delete record.awardedPoints;

        record.reviewNote = "";
    } else {
        reason = assertReason(
            details.reason,
            decision === "INVALID"
                ? "Please enter a rejection reason."
                : "Please specify the additional information required."
        );

        record.reviewNote = reason;
    }

    const statusUpdatedAt = new Date().toISOString();

    record.status = decision;
    record.reviewedAt = statusUpdatedAt;
    record.reviewedBy = reviewer.id;
    record.statusUpdatedAt = statusUpdatedAt;

    saveCollection("exceptionalActivities", records);

    // Resolve the appeal associated with this copied record.
    if (record.appealId) {
        const appeals = getAppeals();
        const appeal = appeals.find(
            (item) => item.id === record.appealId &&
                item.status === "PENDING"
        );

        if (appeal) {
            appeal.status = "RESOLVED";
            appeal.decision = decision;
            appeal.reviewedAt = statusUpdatedAt;
            appeal.reviewedBy = reviewer.id;
            appeal.reviewNote = reason;

            saveAppeals(appeals);
        }
    }

    recordAction({
        actorId: reviewer.id,
        actorName: reviewer.name,
        action: `REVIEW_EXCEPTIONAL_ACTIVITY_${decision.replaceAll(" ", "_")}`,
        entityType: "ExceptionalActivity",
        entityId: record.id,
        reason: decision === "VALID"
            ? `Valid activity - Criterion: ${record.criteriaId}`
            : reason
    }, {
        recipientId: record.studentId,
        type: "EXCEPTIONAL_ACTIVITY_REVIEW",
        message: record.appealId
            ? `Your appeal for "${record.name}" has been reviewed. Result: ${decision}. ${reason}`
            : decision === "VALID"
                ? `Exceptional activity "${record.name}" has been verified. Criterion: ${record.criteriaId}.`
                : `Exceptional activity "${record.name}": ${decision}. ${reason}`,
        entityId: record.appealId || record.id
    });
}

export function updateFacultyProposedScore(
    studentId,
    value,
    reason,
    actor,
    semester,
    facultyId,
    calculatedResult
) {
    const adjustmentReason = assertReason(
        reason,
        "Please enter a reason for the score adjustment."
    );

    if (
        !calculatedResult ||
        !Number.isFinite(Number(calculatedResult.predictedScore))
    ) {
        throw new Error("No updated predicted score result from UC03.");
    }

    const scores = getScores();
    const score = scores.find((item) =>
        item.studentId === studentId &&
        item.semester === semester &&
        item.facultyId === facultyId
    );

    if (!score) {
        throw new Error("Student score record not found.");
    }

    if (getAssessmentProposals().some((proposal) =>
        proposal.semester === semester &&
        proposal.facultyId === facultyId &&
        proposal.status === "UNIVERSITY APPROVED"
    )) {
        throw new Error("This semester's proposal has already been finalized by the University.");
    }

    const reviewer = getActor(actor);

    const currentPredictedScore = normalizeScore(
        calculatedResult.predictedScore
    );

    const previousScore = Number(
        score.facultyProposedScore ?? currentPredictedScore
    );

    score.predictedScore = currentPredictedScore;
    score.criteriaBreakdown = calculatedResult.criteriaBreakdown || {};

    const proposedScore = normalizeScore(value);
    score.facultyProposedScore = proposedScore;

    score.adjustmentHistory = score.adjustmentHistory || [];
    score.adjustmentHistory.push({
        actorId: reviewer.id,
        action: "FACULTY_SCORE_ADJUSTMENT",
        previousScore,
        newScore: proposedScore,
        reason: adjustmentReason,
        timestamp: new Date().toISOString()
    });

    saveScores(scores);

    recordAction({
        actorId: reviewer.id,
        actorName: reviewer.name,
        action: "ADJUST_FACULTY_PROPOSED_SCORE",
        entityType: "Score",
        entityId: studentId,
        reason: adjustmentReason,
        previousScore,
        newScore: proposedScore
    }, {
        recipientId: studentId,
        type: "SCORE_ADJUSTMENT",
        message: `Proposed score for semester ${semester} has been adjusted.`,
        entityId: studentId
    });
}

export function submitFacultyProposal(
    semester,
    facultyId,
    facultyName,
    actor,
    calculatedResults
) {

    const allScores = getScores();

    const scores = allScores.filter((item) =>
        item.semester === semester &&
        item.facultyId === facultyId
    );

    if (scores.length === 0) {
        throw new Error("No student score records available to propose.");
    }

    if (!Array.isArray(calculatedResults)) {
        throw new Error("Missing updated score calculation data from UC03.");
    }

    const resultMap = new Map(
        calculatedResults.map((result) => [
            result.studentId,
            result
        ])
    );

    // Update the latest predictedScore and criteriaBreakdown
    for (const score of scores) {
        const result = resultMap.get(score.studentId);

        if (
            !result ||
            !Number.isFinite(Number(result.predictedScore))
        ) {
            throw new Error(
                `No updated score calculation result for student ${score.studentId}.`
            );
        }

        score.predictedScore = normalizeScore(result.predictedScore);
        score.criteriaBreakdown = result.criteriaBreakdown || {};
    }

    const proposals = getAssessmentProposals();

    const existing = proposals.find((item) =>
        item.semester === semester &&
        item.facultyId === facultyId &&
        item.status !== "UNIVERSITY APPROVED"
    );

    if (existing?.status === "FACULTY RECOMMENDED") {
        throw new Error("This semester's proposal is already pending University review.");
    }

    const reviewer = getActor(actor);

    const students = scores.map((score) => ({
        studentId: score.studentId,
        studentName: score.studentName,
        predictedScore: score.predictedScore,
        proposedScore: normalizeScore(
            score.facultyProposedScore ?? score.predictedScore
        ),
        criteriaBreakdown: score.criteriaBreakdown,
        adjustmentReason: (score.adjustmentHistory || [])
            .filter((entry) =>
                entry.action === "FACULTY_SCORE_ADJUSTMENT"
            )
            .at(-1)?.reason || ""
    }));

    const proposal = existing || {
        id: `PROP-${Date.now()}`,
        facultyId,
        facultyName,
        facultyOfficerId: reviewer.id,
        semester
    };

    proposal.facultyName = facultyName || proposal.facultyName;
    proposal.facultyOfficerId = reviewer.id;
    proposal.semester = semester;
    proposal.status = "FACULTY RECOMMENDED";
    proposal.students = students;
    proposal.submittedAt = new Date().toISOString();
    proposal.returnReason = "";

    saveScores(allScores);

    if (!existing) {
        proposals.unshift(proposal);
    }

    saveCollection("assessmentProposals", proposals);

    recordAction({
        actorId: reviewer.id,
        actorName: reviewer.name,
        action: "SUBMIT_FACULTY_ASSESSMENT_PROPOSAL",
        entityType: "AssessmentProposal",
        entityId: proposal.id,
        reason: `Proposed results for semester ${semester}.`
    }, {
        recipientId: "UNIVERSITY_OFFICER",
        type: "FACULTY_ASSESSMENT_PROPOSAL",
        message: `${facultyName || facultyId} submitted a score proposal for semester ${semester}.`,
        entityId: proposal.id
    });

    return proposal;
}

export function updateUniversityProposalScore(proposalId, studentId, value, reason, actor) {
    const adjustmentReason = assertReason(reason, "Please enter a reason for the score adjustment.");
    const proposals = getAssessmentProposals();
    const proposal = findProposal(proposals, proposalId);

    assertProposalEditable(proposal);

    const student = (proposal.students || []).find((item) => item.studentId === studentId);
    if (!student) throw new Error("Student not found in the proposal.");
    const reviewer = getActor(actor);
    const newScore = normalizeScore(value);
    const previousScore = Number(student.proposedScore ?? student.predictedScore ?? 0);
    student.proposedScore = newScore;
    student.universityAdjustmentReason = adjustmentReason;
    student.adjustmentHistory = student.adjustmentHistory || [];
    student.adjustmentHistory.push({
        actorId: reviewer.id,
        previousScore,
        newScore,
        reason: adjustmentReason,
        timestamp: new Date().toISOString()
    });
    saveCollection("assessmentProposals", proposals);
    recordAction({
        actorId: reviewer.id,
        actorName: reviewer.name,
        action: "ADJUST_UNIVERSITY_PROPOSED_SCORE",
        entityType: "AssessmentProposal",
        entityId: proposal.id,
        reason: adjustmentReason,
        studentId,
        previousScore,
        newScore
    }, {
        recipientId: proposal.facultyOfficerId || proposal.facultyId,
        type: "UNIVERSITY_SCORE_ADJUSTMENT",
        message: `Proposed score for student ${studentId} was adjusted by the University.`,
        entityId: proposal.id
    });
}

export function returnAssessmentProposal(proposalId, reason, actor) {
    const returnReason = assertReason(reason, "Please enter a reason for returning the proposal to the Faculty.");
    const proposals = getAssessmentProposals();
    const proposal = findProposal(proposals, proposalId);
    assertProposalEditable(proposal);

    const reviewer = getActor(actor);
    proposal.status = "RETURNED TO FACULTY";
    proposal.returnReason = returnReason;
    proposal.returnedAt = new Date().toISOString();
    proposal.returnedBy = reviewer.id;
    saveCollection("assessmentProposals", proposals);
    recordAction({
        actorId: reviewer.id,
        actorName: reviewer.name,
        action: "RETURN_ASSESSMENT_PROPOSAL_TO_FACULTY",
        entityType: "AssessmentProposal",
        entityId: proposal.id,
        reason: returnReason
    }, {
        recipientId: proposal.facultyOfficerId || proposal.facultyId,
        type: "ASSESSMENT_PROPOSAL_RETURNED",
        message: `Proposal for semester ${proposal.semester} was returned to the Faculty: ${returnReason}`,
        entityId: proposal.id
    });
}

export function approveOfficialScores(proposalId, actor) {
    const proposals = getAssessmentProposals();
    const proposal = findProposal(proposals, proposalId);

    assertProposalEditable(proposal);

    if (!proposal.students?.length) {
        throw new Error("Proposal has no student scores.");
    }

    const scores = getScores();
    const reviewer = getActor(actor);
    const approvedAt = new Date().toISOString();

    for (const proposedStudent of proposal.students) {
        const score = scores.find((item) =>
            item.studentId === proposedStudent.studentId &&
            item.semester === proposal.semester &&
            item.facultyId === proposal.facultyId
        );

        if (!score) {
            throw new Error(
                `Score record for ${proposedStudent.studentId} not found in semester ${proposal.semester}.`
            );
        }

        score.officialScore = normalizeScore(
            proposedStudent.proposedScore ?? proposedStudent.predictedScore
        );

        score.officialScoreUpdatedAt = approvedAt;
    }

    proposal.status = "UNIVERSITY APPROVED";
    proposal.approvedAt = approvedAt;
    proposal.approvedBy = reviewer.id;

    saveScores(scores);
    saveCollection("assessmentProposals", proposals);

    const notifications = [
        {
            recipientId: proposal.facultyOfficerId || proposal.facultyId,
            type: "OFFICIAL_SCORES_APPROVED",
            message: `Official scores for semester ${proposal.semester} have been approved by the University.`,
            entityId: proposal.id
        },

        ...proposal.students.map((proposedStudent) => ({
            recipientId: proposedStudent.studentId,
            type: "OFFICIAL_SCORE_APPROVED",
            message: `Your official training score for semester ${proposal.semester} has been approved.`,
            entityId: proposal.id
        }))
    ];

    recordAction({
        actorId: reviewer.id,
        actorName: reviewer.name,
        action: "APPROVE_OFFICIAL_SCORES",
        entityType: "AssessmentProposal",
        entityId: proposal.id,
        reason: `Finalized official scores for semester ${proposal.semester}.`
    }, notifications);
}

// UC04 - Resolve Regular Evidence Appeal
export function resolveEvidenceAppeal(evidence, decision, reviewerId) {
    if (!evidence?.appealId) return;

    const appeals = getAppeals();
    const appeal = appeals.find(
        (item) =>
            item.id === evidence.appealId &&
            item.status === "PENDING"
    );

    if (!appeal) return;

    const reviewedAt = new Date().toISOString();

    if (decision === "REQUIRES ADDITIONAL EVIDENCE") {
        appeal.status = "REQUIRES ADDITIONAL EVIDENCE";
    } else {
        appeal.status = "RESOLVED";
    }

    appeal.decision = decision;
    appeal.reviewedAt = reviewedAt;
    appeal.reviewedBy = reviewerId;

    saveAppeals(appeals);
}

export function getAccounts() {
    return readCollection("accounts");
}

export function saveAccounts(accounts) {
    saveCollection("accounts", accounts);
}

export function getAccountRequests() {
    return readCollection("accountRequests");
}

export function saveAccountRequests(requests) {
    saveCollection("accountRequests", requests);
}