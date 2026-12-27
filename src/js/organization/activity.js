import { 
    getRegistrationsByActivity 
} from "../student/registration.js";
import {
    getActivities,
    saveActivities
} from "../share/storage.js";

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

export function getManagedActivities() {
    return getActivities();
}

function saveManagedActivities(list) {
    saveActivities(list);
}

function updateActivityCounters(list) {
    const totalEl = document.getElementById("totalActivitiesCount");
    const openEl = document.getElementById("openActivitiesCount");

    if (totalEl) {
        totalEl.textContent = list.length;
    }

    if (openEl) {
        openEl.textContent = list.filter(
            (activity) => getActivityStatus(activity) === "OPEN"
        ).length;
    }
}

function renderActivityTable() {
    const tbody = document.getElementById("orgActivityTableBody");
    const list = getManagedActivities();
    updateActivityCounters(list);

    if (!tbody) return;

    if (list.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center; color:#6b7280;">Chưa có hoạt động nào.</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = list
        .map((act) => {
            const now = new Date();

            const currentStatus = getActivityStatus(act, now);
            const registrationStatus = getRegistrationStatus(act, now);

            const statusClass = {
                "UPCOMING": "badge-upcoming",
                "OPEN": "badge-open",
                "CLOSED": "badge-closed",
                "Pending Approval": "badge-pending"
            }[currentStatus] || "badge-closed";

            const registrationClass = {
                "Open for Registration": "registration-open",
                "Deadline Passed": "registration-closed",
                "Registration Closed": "registration-closed",
                "Pending Approval": "registration-pending",
                "Invalid Schedule": "registration-closed"
            }[registrationStatus] || "registration-closed";
            const totalRegistered =
                (act.registeredCount ?? 0) + getRegistrationsByActivity(act.id).length;

            return `
                <tr>
                    <td><strong>${escapeHtml(act.id)}</strong></td>
                    <td>
                        <strong>${escapeHtml(act.name)}</strong>
                        <div style="font-size:12px; color:#6b7280; margin-top:4px;">
                            Criteria: ${escapeHtml(act.criteriaId || "N/A")}
                        </div>
                    </td>
                    <td>${escapeHtml(act.organization)}</td>
                    <td>
                        <div>Start: ${new Date(act.startTime).toLocaleString("vi-VN")}</div>
                        <div>End: ${new Date(act.endTime).toLocaleString("vi-VN")}</div>
                        <div style="font-size:12px; color:#6b7280;">📍 ${escapeHtml(act.location)}</div>
                    </td>
                    <td>${totalRegistered} / ${act.capacity}</td>
                    <td>
                        <span class="badge ${statusClass}">
                            ${escapeHtml(currentStatus)}
                        </span>

                        ${
                            act.status === "Draft" && act.reviewReason
                                ? `
                                    <div class="rejection-reason">
                                        <strong>Lý do từ chối:</strong>
                                        ${escapeHtml(act.reviewReason)}
                                    </div>
                                `
                                : ""
                        }

                        <div class="registration-status ${registrationClass}">
                            ${escapeHtml(registrationStatus)}
                        </div>
                    </td>
                    <td>
                        <div class="action-group">
                            <button type="button" class="btn btn-info" data-action="edit" data-id="${escapeHtml(act.id)}"> Edit </button>
                            <button type="button" class="btn btn-danger" data-action="delete" data-id="${escapeHtml(act.id)}"> Delete </button>
                        </div>
                    </td>
                </tr>
            `;
        })
        .join("");
}

function resetForm() {
    const form = document.getElementById("orgActivityForm");
    if (form) form.reset();
    document.getElementById("editingActivityId").value = "";
    document.getElementById("activityFormTitle").textContent = "Create New Activity";
    document.getElementById("saveActivityBtn").textContent = "Create Activity";
    document.getElementById("cancelEditBtn").style.display = "none";
}

function startEditActivity(id) {
    const act = getManagedActivities().find((item) => item.id === id);
    if (!act) return;

    document.getElementById("editingActivityId").value = act.id;
    document.getElementById("actName").value = act.name;
    document.getElementById("actOrganization").value = act.organization;
    document.getElementById("actLevel").value = act.approvalLevel || "FACULTY";
    document.getElementById("actCriteria").value = act.criteriaId || "VOLUNTEER";
    document.getElementById("actLocation").value = act.location;
    document.getElementById("actStartTime").value = (act.startTime || "").slice(0, 16);
    document.getElementById("actEndTime").value = (act.endTime || "").slice(0, 16);
    document.getElementById("actDeadline").value = (act.registrationDeadline || "").slice(0, 16);
    document.getElementById("actCapacity").value = act.capacity;
    document.getElementById("actDescription").value = act.description || "";

    document.getElementById("activityFormTitle").textContent = `Edit Activity (${act.id})`;
    document.getElementById("saveActivityBtn").textContent = "Save Changes";
    document.getElementById("cancelEditBtn").style.display = "inline-block";
    document.getElementById("activitySection").scrollIntoView({ behavior: "smooth" });
}

function getActivityStatus(activity, now = new Date()) {
    if (activity.status === "Pending Approval") {
        return "Pending Approval";
    }

    if (activity.status !== "Approved") {
        return activity.status || "Pending Approval";
    }

    const start = new Date(activity.startTime);
    const end = new Date(activity.endTime);

    if (Number.isNaN(start.getTime()) ||
        Number.isNaN(end.getTime())) {
        return "Pending Approval";
    }

    if (now < start) return "UPCOMING";
    if (now <= end) return "OPEN";

    return "CLOSED";
}

function isRegistrationOpen(activity, now = new Date()) {
    if (activity.status !== "Approved") {
        return false;
    }

    const deadline = new Date(activity.registrationDeadline);
    const start = new Date(activity.startTime);

    if (Number.isNaN(deadline.getTime()) ||
        Number.isNaN(start.getTime())) {
        return false;
    }

    return now < deadline && now < start;
}

function getRegistrationStatus(activity, now = new Date()) {
    if (activity.status !== "Approved") {
        return "";
    }

    if (isRegistrationOpen(activity, now)) {
        return "Open for Registration";
    }

    const start = new Date(activity.startTime);
    const deadline = new Date(activity.registrationDeadline);

    if (
        Number.isNaN(start.getTime()) ||
        Number.isNaN(deadline.getTime())
    ) {
        return "Invalid Schedule";
    }

    if (now >= start) {
        return "Registration Closed";
    }

    return "Deadline Passed";
}

export function initOrganizationActivities() {
    const form = document.getElementById("orgActivityForm");
    const cancelBtn = document.getElementById("cancelEditBtn");
    const tbody = document.getElementById("orgActivityTableBody");

    form?.addEventListener("submit", (e) => {
        e.preventDefault();

        const editingId = document.getElementById("editingActivityId").value.trim();
        const name = document.getElementById("actName").value.trim();
        const organization = document.getElementById("actOrganization").value.trim();
        const criteriaId = document.getElementById("actCriteria").value;
        const location = document.getElementById("actLocation").value.trim();
        const startTime = document.getElementById("actStartTime").value;
        const endTime = document.getElementById("actEndTime").value;
        const registrationDeadline = document.getElementById("actDeadline").value;
        const capacity = parseInt(document.getElementById("actCapacity").value, 10);
        const description = document.getElementById("actDescription").value.trim();
        const approvalLevel = document.getElementById("actLevel").value;

        if (!name || !organization || !location || !startTime || !endTime || !registrationDeadline) {
            alert("Vui lòng điền đầy đủ các trường bắt buộc.");
            return;
        }

        if (new Date(endTime) <= new Date(startTime)) {
            alert("Thời gian kết thúc phải sau thời gian bắt đầu.");
            return;
        }

        if (isNaN(capacity) || capacity <= 0) {
            alert("Số lượng tối đa (Capacity) phải lớn hơn 0.");
            return;
        }

        const list = getManagedActivities();

        if (editingId) {
            const index = list.findIndex((item) => item.id === editingId);
            if (index !== -1) {
                list[index] = {
                    ...list[index],
                    name,
                    organization,
                    criteriaId,
                    location,
                    startTime: startTime.length === 16 ? `${startTime}:00` : startTime,
                    endTime: endTime.length === 16 ? `${endTime}:00` : endTime,
                    registrationDeadline: registrationDeadline.length === 16 ? `${registrationDeadline}:00` : registrationDeadline,
                    capacity,
                    description
                };
                list[index].facultyId = approvalLevel === "FACULTY" ? "FAC-CS" : undefined;
                list[index].facultyName = approvalLevel === "FACULTY" ? "Khoa Công nghệ thông tin" : undefined;
                list[index].status = "Pending Approval";
                list[index].approvalLevel = approvalLevel;
                saveManagedActivities(list);
                alert(list[index].status === "Pending Approval"
                    ? "Cập nhật hoạt động thành công. Hoạt động đã được gửi để duyệt."
                    : "Cập nhật hoạt động thành công!");
            }
        } else {
            const newActivity = {
                id: `ACT${String(Date.now()).slice(-4)}`,
                name,
                description: description || "Hoạt động rèn luyện sinh viên.",
                organization,
                criteriaId,
                startTime: `${startTime}:00`,
                endTime: `${endTime}:00`,
                location,
                capacity,
                registeredCount: 0,
                registrationDeadline: `${registrationDeadline}:00`,
                status: "Pending Approval",
                approvalLevel,
                facultyId: approvalLevel === "FACULTY" ? "FAC-CS" : undefined,
                facultyName: approvalLevel === "FACULTY" ? "Khoa Công nghệ thông tin" : undefined
            };
            list.unshift(newActivity);
            saveManagedActivities(list);
            alert("Tạo hoạt động mới thành công. Hoạt động đang chờ Assessment Officer duyệt.");
        }

        resetForm();
        renderActivityTable();
    });

    cancelBtn?.addEventListener("click", resetForm);

    tbody?.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-action]");
        if (!btn) return;

        const { action, id } = btn.dataset;
        const list = getManagedActivities();

        if (action === "edit") {
            startEditActivity(id);
        } else if (action === "delete") {
            if (!confirm(`Bạn có chắc muốn xóa hoạt động ${id}?`)) return;
            const filtered = list.filter((item) => item.id !== id);
            saveManagedActivities(filtered);
            renderActivityTable();
        }
    });

    renderActivityTable();
}

renderActivityTable();

// Refresh activity statuses every minute
setInterval(renderActivityTable, 60 * 1000);

// Automatically refresh activity list when activities change in another tab
window.addEventListener("storage", (event) => {
    if (event.key === "activities") {
        renderActivityTable();
    }
});