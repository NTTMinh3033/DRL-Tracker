export const STORAGE_KEYS = {
    activities: "activities",
    exceptionalActivities: "exceptionalActivities",
    scores: "scores",
    assessmentProposals: "assessmentProposals",
    systemLog: "SystemLog",
    notifications: "Notification",
    lockedSemesters: "lockedSemesters"
};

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
            criteria: ["ACADEMIC"],
            startTime: "2026-12-20T08:00:00",
            endTime: "2026-12-20T11:00:00",
            capacity: 100,
            registeredCount: 0,
            registrationDeadline: "2026-12-19T23:59:00",
            location: "Hội trường Khoa",
            status: "Pending Approval"
        },
        {
            id: "ACT-UNI-001",
            name: "Ngày hội văn hóa sinh viên",
            description: "Hoạt động giao lưu văn hóa dành cho sinh viên toàn Trường.",
            organization: "Đoàn Hội Sinh viên Trường",
            approvalLevel: "UNIVERSITY",
            criteria: ["CULTURAL", "VOLUNTEER"],
            startTime: "2026-12-22T08:00:00",
            endTime: "2026-12-22T16:00:00",
            capacity: 300,
            registeredCount: 0,
            registrationDeadline: "2026-12-21T23:59:00",
            location: "Sân trường",
            status: "Pending Approval"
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
            evidenceLink: "https://example.com/evidence/olympic-certificate.jpg",
            semester: "2026-Fall",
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
            predictedScore: 78,
            officialScore: null,
            criteriaBreakdown: {
                ACADEMIC: 25,
                VOLUNTEER: 20,
                SPORTS: 15,
                CULTURAL: 18
            }
        },
        {
            studentId: "ST002",
            studentName: "Tran Thi B",
            facultyId: "FAC-CS",
            facultyName: "Khoa Công nghệ thông tin",
            semester: "2026-Fall",
            predictedScore: 84,
            officialScore: null,
            criteriaBreakdown: {
                ACADEMIC: 30,
                VOLUNTEER: 24,
                SPORTS: 12,
                CULTURAL: 18
            }
        },
        {
            studentId: "ST001",
            studentName: "Nguyen Van A",
            facultyId: "FAC-CS",
            facultyName: "Khoa Công nghệ thông tin",
            semester: "2025-Fall",
            predictedScore: 72,
            facultyProposedScore: 72,
            officialScore: null,
            criteriaBreakdown: {
                ACADEMIC: 24,
                VOLUNTEER: 18,
                SPORTS: 12,
                CULTURAL: 18
            }
        },
        {
            studentId: "ST002",
            studentName: "Tran Thi B",
            facultyId: "FAC-CS",
            facultyName: "Khoa Công nghệ thông tin",
            semester: "2025-Fall",
            predictedScore: 86,
            facultyProposedScore: 86,
            officialScore: null,
            criteriaBreakdown: {
                ACADEMIC: 30,
                VOLUNTEER: 24,
                SPORTS: 14,
                CULTURAL: 18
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
                    predictedScore: 72,
                    proposedScore: 72
                },
                {
                    studentId: "ST002",
                    studentName: "Tran Thi B",
                    predictedScore: 86,
                    proposedScore: 86
                }
            ]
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
        throw new Error(`Dữ liệu ${key} trong localStorage không hợp lệ.`);
    }
    return parsed;
}

function saveCollection(name, list) {
    if (!Array.isArray(list)) {
        throw new TypeError(`Dữ liệu ${STORAGE_KEYS[name]} phải là một danh sách.`);
    }
    localStorage.setItem(STORAGE_KEYS[name], JSON.stringify(list));
}

function getActor(actor) {
    if (actor) return actor;
    const raw = sessionStorage.getItem("drl_tracker_session");
    if (!raw) return { id: "UNKNOWN", name: "Unknown user" };
    return JSON.parse(raw);
}

function recordAction(action, notification) {
    const logs = readCollection("systemLog");
    logs.unshift({
        id: `LOG-${Date.now()}`,
        timestamp: new Date().toISOString(),
        ...action
    });
    saveCollection("systemLog", logs);

    const notifications = readCollection("notifications");
    notifications.unshift({
        id: `NOT-${Date.now()}`,
        createdAt: new Date().toISOString(),
        read: false,
        ...notification
    });
    saveCollection("notifications", notifications);
}

function assertReason(reason, message = "Vui lòng nhập lý do.") {
    const normalized = String(reason ?? "").trim();
    if (!normalized) throw new Error(message);
    return normalized;
}

function normalizeScore(value) {
    const score = Number(value);
    if (!Number.isFinite(score) || score < 0 || score > 100) {
        throw new Error("Điểm phải là số từ 0 đến 100.");
    }
    return score;
}

function assertSemesterUnlocked(semester) {
    if (getLockedSemesters().includes(semester)) {
        throw new Error(`Học kỳ ${semester} đã được chốt và khóa chỉnh sửa.`);
    }
}

function findProposal(proposals, proposalId) {
    const proposal = proposals.find((item) => item.id === proposalId);
    if (!proposal) throw new Error("Không tìm thấy đề xuất điểm.");
    return proposal;
}

export function initializeSeedData() {
    for (const name of ["activities", "exceptionalActivities", "scores", "assessmentProposals", "systemLog", "notifications"]) {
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

export function getScores() {
    return readCollection("scores");
}

export function saveScores(scores) {
    saveCollection("scores", scores);
}

export function getAssessmentProposals() {
    return readCollection("assessmentProposals");
}

export function getSystemLog() {
    return readCollection("systemLog");
}

export function getNotifications() {
    return readCollection("notifications");
}

export function getLockedSemesters() {
    const raw = localStorage.getItem(STORAGE_KEYS.lockedSemesters);
    if (raw === null) {
        localStorage.setItem(STORAGE_KEYS.lockedSemesters, JSON.stringify([]));
        return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.some((semester) => typeof semester !== "string")) {
        throw new Error(`Dữ liệu ${STORAGE_KEYS.lockedSemesters} trong localStorage không hợp lệ.`);
    }
    return parsed;
}

export function reviewActivity(activityId, decision, reason, actor) {
    const activities = getActivities();
    const activity = activities.find((item) => item.id === activityId);
    if (!activity || activity.status !== "Pending Approval") {
        throw new Error("Hoạt động không còn chờ duyệt.");
    }
    if (!["approve", "reject"].includes(decision)) {
        throw new Error("Quyết định duyệt hoạt động không hợp lệ.");
    }

    const reviewer = getActor(actor);
    const rejectionReason = decision === "reject" ? assertReason(reason) : "";
    activity.status = decision === "approve" ? "Approved" : "Draft";
    activity.reviewReason = rejectionReason;
    activity.reviewedAt = new Date().toISOString();
    activity.reviewedBy = reviewer.id;
    saveActivities(activities);
    const managedActivitiesRaw = localStorage.getItem("drl_org_activities");
    const managedActivities = managedActivitiesRaw === null ? [] : JSON.parse(managedActivitiesRaw);
    if (!Array.isArray(managedActivities)) {
        throw new Error("Dữ liệu hoạt động của Organization không hợp lệ.");
    }
    const managedIndex = managedActivities.findIndex((item) => item.id === activity.id);
    if (managedIndex !== -1) {
        managedActivities[managedIndex] = { ...managedActivities[managedIndex], ...activity };
    } else if (decision === "approve") {
        managedActivities.push({ ...activity });
    }
    if (managedIndex !== -1 || decision === "approve") {
        localStorage.setItem("drl_org_activities", JSON.stringify(managedActivities));
    }

    const action = decision === "approve" ? "APPROVE_ACTIVITY" : "REJECT_ACTIVITY";
    recordAction({
        actorId: reviewer.id,
        actorName: reviewer.name,
        action,
        entityType: "Activity",
        entityId: activity.id,
        reason: rejectionReason
    }, {
        recipientId: activity.organizationId || activity.organization,
        type: action,
        message: decision === "approve"
            ? `Hoạt động "${activity.name}" đã được duyệt.`
            : `Hoạt động "${activity.name}" được trả về bản nháp: ${rejectionReason}`,
        entityId: activity.id
    });
}

export function reviewExceptionalActivity(exceptionalId, decision, details = {}, actor) {
    const records = getExceptionalActivities();
    const record = records.find((item) => item.id === exceptionalId);
    if (!record || record.status !== "PENDING") {
        throw new Error("Hoạt động ngoại lệ không còn ở trạng thái chờ duyệt.");
    }
    if (!["VALID", "REQUIRES ADDITIONAL EVIDENCE", "INVALID"].includes(decision)) {
        throw new Error("Quyết định xác minh không hợp lệ.");
    }

    const reviewer = getActor(actor);
    let reason = "";
    if (decision === "VALID") {
        const assignedCriteria = String(details.assignedCriteria || "").trim();
        if (!assignedCriteria) throw new Error("Vui lòng chọn tiêu chí.");
        const awardedPoints = Number(details.awardedPoints);
        if (!Number.isFinite(awardedPoints) || awardedPoints < 0) {
            throw new Error("Điểm cộng phải là số không âm.");
        }

        const scores = getScores();
        const score = scores.find((item) =>
            item.studentId === record.studentId &&
            (!record.semester || item.semester === record.semester)
        );
        if (!score) throw new Error("Không tìm thấy bảng điểm của sinh viên trong học kỳ này.");

        score.predictedScore = Number(score.predictedScore || 0) + awardedPoints;
        score.criteriaBreakdown = score.criteriaBreakdown || {};
        score.criteriaBreakdown[assignedCriteria] =
            Number(score.criteriaBreakdown[assignedCriteria] || 0) + awardedPoints;
        score.exceptionalActivityPoints = score.exceptionalActivityPoints || [];
        score.exceptionalActivityPoints.push({
            exceptionalActivityId: record.id,
            assignedCriteria,
            awardedPoints
        });
        if (score.facultyProposedScore === undefined || score.facultyProposedScore === null) {
            score.facultyProposedScore = score.predictedScore;
        }
        saveScores(scores);
        record.assignedCriteria = assignedCriteria;
        record.awardedPoints = awardedPoints;
    } else {
        reason = assertReason(details.reason,
            decision === "INVALID" ? "Vui lòng nhập lý do từ chối." : "Vui lòng nêu thông tin cần bổ sung.");
        record.reviewNote = reason;
    }

    record.status = decision;
    record.reviewedAt = new Date().toISOString();
    record.reviewedBy = reviewer.id;
    saveCollection("exceptionalActivities", records);
    recordAction({
        actorId: reviewer.id,
        actorName: reviewer.name,
        action: `REVIEW_EXCEPTIONAL_ACTIVITY_${decision.replaceAll(" ", "_")}`,
        entityType: "ExceptionalActivity",
        entityId: record.id,
        reason: reason || `${record.assignedCriteria}: ${record.awardedPoints} điểm`
    }, {
        recipientId: record.studentId,
        type: "EXCEPTIONAL_ACTIVITY_REVIEW",
        message: decision === "VALID"
            ? `Hoạt động ngoại lệ "${record.name}" đã được xác nhận và cộng ${record.awardedPoints} điểm.`
            : `Hoạt động ngoại lệ "${record.name}": ${decision}. ${reason}`,
        entityId: record.id
    });
}

export function updateFacultyProposedScore(studentId, value, reason, actor, semester, facultyId) {
    const adjustmentReason = assertReason(reason, "Vui lòng nhập lý do điều chỉnh điểm.");
    const scores = getScores();
    const score = scores.find((item) =>
        item.studentId === studentId &&
        item.semester === semester &&
        item.facultyId === facultyId
    );
    if (!score) throw new Error("Không tìm thấy bảng điểm của sinh viên.");
    assertSemesterUnlocked(semester);
    if (getAssessmentProposals().some((proposal) =>
        proposal.semester === semester &&
        proposal.facultyId === facultyId &&
        proposal.status === "UNIVERSITY APPROVED"
    )) {
        throw new Error("Đề xuất của học kỳ này đã được Trường chốt.");
    }

    const reviewer = getActor(actor);
    const proposedScore = normalizeScore(value);
    const previousScore = Number(score.facultyProposedScore ?? score.predictedScore ?? 0);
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
        message: `Điểm đề xuất học kỳ ${semester} đã được điều chỉnh.`,
        entityId: studentId
    });
}

export function submitFacultyProposal(semester, facultyId, facultyName, actor) {
    assertSemesterUnlocked(semester);
    const scores = getScores().filter((item) =>
        item.semester === semester && item.facultyId === facultyId
    );
    if (scores.length === 0) throw new Error("Không có bảng điểm sinh viên để đề xuất.");

    const proposals = getAssessmentProposals();
    const existing = proposals.find((item) =>
        item.semester === semester &&
        item.facultyId === facultyId &&
        item.status !== "UNIVERSITY APPROVED"
    );
    if (existing?.status === "FACULTY RECOMMENDED") {
        throw new Error("Đề xuất học kỳ này đang chờ Trường xem xét.");
    }

    const reviewer = getActor(actor);
    const students = scores.map((score) => ({
        studentId: score.studentId,
        studentName: score.studentName,
        predictedScore: Number(score.predictedScore || 0),
        proposedScore: Number(score.facultyProposedScore ?? score.predictedScore ?? 0),
        adjustmentReason: (score.adjustmentHistory || [])
            .filter((entry) => entry.action === "FACULTY_SCORE_ADJUSTMENT")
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

    if (!existing) proposals.unshift(proposal);
    saveCollection("assessmentProposals", proposals);
    recordAction({
        actorId: reviewer.id,
        actorName: reviewer.name,
        action: "SUBMIT_FACULTY_ASSESSMENT_PROPOSAL",
        entityType: "AssessmentProposal",
        entityId: proposal.id,
        reason: `Đề xuất kết quả học kỳ ${semester}.`
    }, {
        recipientId: "UNIVERSITY_OFFICER",
        type: "FACULTY_ASSESSMENT_PROPOSAL",
        message: `${facultyName || facultyId} đã gửi đề xuất điểm học kỳ ${semester}.`,
        entityId: proposal.id
    });
    return proposal;
}

export function updateUniversityProposalScore(proposalId, studentId, value, reason, actor) {
    const adjustmentReason = assertReason(reason, "Vui lòng nhập lý do điều chỉnh điểm.");
    const proposals = getAssessmentProposals();
    const proposal = findProposal(proposals, proposalId);
    if (proposal.status !== "FACULTY RECOMMENDED") {
        throw new Error("Chỉ có thể chỉnh sửa đề xuất đang được Khoa đề nghị.");
    }
    assertSemesterUnlocked(proposal.semester);

    const student = (proposal.students || []).find((item) => item.studentId === studentId);
    if (!student) throw new Error("Không tìm thấy sinh viên trong đề xuất.");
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
        message: `Điểm đề xuất của sinh viên ${studentId} đã được điều chỉnh bởi Trường.`,
        entityId: proposal.id
    });
}

export function returnAssessmentProposal(proposalId, reason, actor) {
    const returnReason = assertReason(reason, "Vui lòng nhập lý do trả đề xuất về Khoa.");
    const proposals = getAssessmentProposals();
    const proposal = findProposal(proposals, proposalId);
    if (proposal.status !== "FACULTY RECOMMENDED") {
        throw new Error("Đề xuất không còn ở trạng thái chờ xem xét.");
    }
    assertSemesterUnlocked(proposal.semester);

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
        message: `Đề xuất học kỳ ${proposal.semester} được trả về Khoa: ${returnReason}`,
        entityId: proposal.id
    });
}

export function approveOfficialScores(proposalId, actor) {
    const proposals = getAssessmentProposals();
    const proposal = findProposal(proposals, proposalId);
    if (proposal.status !== "FACULTY RECOMMENDED") {
        throw new Error("Chỉ có thể chốt đề xuất đang ở trạng thái FACULTY RECOMMENDED.");
    }
    assertSemesterUnlocked(proposal.semester);
    if (!proposal.students?.length) throw new Error("Đề xuất không có điểm sinh viên.");

    const scores = getScores();
    for (const proposedStudent of proposal.students) {
        const score = scores.find((item) =>
            item.studentId === proposedStudent.studentId &&
            item.semester === proposal.semester
        );
        if (!score) {
            throw new Error(`Không tìm thấy bảng điểm ${proposedStudent.studentId} trong học kỳ ${proposal.semester}.`);
        }
        score.officialScore = normalizeScore(
            proposedStudent.proposedScore ?? proposedStudent.predictedScore
        );
        score.officialScoreUpdatedAt = new Date().toISOString();
    }

    const reviewer = getActor(actor);
    proposal.status = "UNIVERSITY APPROVED";
    proposal.approvedAt = new Date().toISOString();
    proposal.approvedBy = reviewer.id;
    const lockedSemesters = getLockedSemesters();
    if (!lockedSemesters.includes(proposal.semester)) {
        lockedSemesters.push(proposal.semester);
    }

    saveScores(scores);
    saveCollection("assessmentProposals", proposals);
    localStorage.setItem(STORAGE_KEYS.lockedSemesters, JSON.stringify(lockedSemesters));
    recordAction({
        actorId: reviewer.id,
        actorName: reviewer.name,
        action: "APPROVE_OFFICIAL_SCORES",
        entityType: "AssessmentProposal",
        entityId: proposal.id,
        reason: `Chốt điểm chính thức học kỳ ${proposal.semester}.`
    }, {
        recipientId: proposal.facultyOfficerId || proposal.facultyId,
        type: "OFFICIAL_SCORES_APPROVED",
        message: `Điểm chính thức học kỳ ${proposal.semester} đã được Trường phê duyệt và khóa.`,
        entityId: proposal.id
    });
}