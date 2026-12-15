import { getAllActivities as getDefaultActivities } from "../student/activities.js";
import { getRegistrationsByActivity } from "../student/registration.js";
import { getActivities, saveActivities } from "../share/storage.js";

export const ORG_ACTIVITIES_KEY = "drl_org_activities";

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

export function getManagedActivities() {
    const raw = localStorage.getItem(ORG_ACTIVITIES_KEY);
    if (raw !== null) {
        try {
            return JSON.parse(raw);
        } catch {
            // fallback bên dưới
        }
    }
    const seeded = getDefaultActivities().map((act) => ({ ...act }));
    localStorage.setItem(ORG_ACTIVITIES_KEY, JSON.stringify(seeded));
    return seeded;
}

function saveManagedActivities(list, removedIds = []) {
    localStorage.setItem(ORG_ACTIVITIES_KEY, JSON.stringify(list));
    const approvalQueue = getActivities();
    list.forEach((activity) => {
        const index = approvalQueue.findIndex((item) => item.id === activity.id);
        if (index !== -1) {
            approvalQueue[index] = { ...approvalQueue[index], ...activity };
        } else if (activity.status === "Pending Approval") {
            approvalQueue.push({ ...activity });
        }
    });
    const removed = new Set(removedIds);
    const remainingActivities = approvalQueue.filter((activity) => !removed.has(activity.id));
    saveActivities(remainingActivities);
}

function updateActivityCounters(list) {
    const totalEl = document.getElementById("totalActivitiesCount");
    const openEl = document.getElementById("openActivitiesCount");
    if (totalEl) totalEl.textContent = list.length;
    if (openEl) openEl.textContent = list.filter((a) => a.status === "OPEN" || a.status === "Approved").length;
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
            const isOpen = act.status === "OPEN" || act.status === "Approved";
            const statusClass = isOpen ? "badge-open" : "badge-closed";
            const toggleLabel = isOpen ? "Close" : "Reopen";
            const canToggle = isOpen || act.status === "CLOSED";
            const totalRegistered =
                (act.registeredCount ?? 0) + getRegistrationsByActivity(act.id).length;

            return `
                <tr>
                    <td><strong>${escapeHtml(act.id)}</strong></td>
                    <td>
                        <strong>${escapeHtml(act.name)}</strong>
                        <div style="font-size:12px; color:#6b7280; margin-top:4px;">
                            Criteria: ${escapeHtml((act.criteria || []).join(", "))}
                        </div>
                    </td>
                    <td>${escapeHtml(act.organization)}</td>
                    <td>
                        <div>Start: ${new Date(act.startTime).toLocaleString("vi-VN")}</div>
                        <div>End: ${new Date(act.endTime).toLocaleString("vi-VN")}</div>
                        <div style="font-size:12px; color:#6b7280;">📍 ${escapeHtml(act.location)}</div>
                    </td>
                    <td>${totalRegistered} / ${act.capacity}</td>
                    <td><span class="badge ${statusClass}">${escapeHtml(act.status)}</span></td>
                    <td>
                        <div class="action-group">
                            <button type="button" class="btn btn-info" data-action="edit" data-id="${escapeHtml(act.id)}">Edit</button>
                            <button type="button" class="btn btn-warning" data-action="toggle" data-id="${escapeHtml(act.id)}" ${canToggle ? "" : "disabled"}>${canToggle ? toggleLabel : "Awaiting approval"}</button>
                            <button type="button" class="btn btn-danger" data-action="delete" data-id="${escapeHtml(act.id)}">Delete</button>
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
    document.getElementById("actCriteria").value = (act.criteria && act.criteria[0]) || "VOLUNTEER";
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

export function initOrganizationActivities() {
    const form = document.getElementById("orgActivityForm");
    const cancelBtn = document.getElementById("cancelEditBtn");
    const tbody = document.getElementById("orgActivityTableBody");

    form?.addEventListener("submit", (e) => {
        e.preventDefault();

        const editingId = document.getElementById("editingActivityId").value.trim();
        const name = document.getElementById("actName").value.trim();
        const organization = document.getElementById("actOrganization").value.trim();
        const criteria = [document.getElementById("actCriteria").value];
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
                    criteria,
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
                criteria,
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
        } else if (action === "toggle") {
            const target = list.find((item) => item.id === id);
            if (target) {
                target.status = target.status === "OPEN" || target.status === "Approved"
                    ? "CLOSED"
                    : "OPEN";
                saveManagedActivities(list);
                renderActivityTable();
            }
        } else if (action === "delete") {
            if (!confirm(`Bạn có chắc muốn xóa hoạt động ${id}?`)) return;
            const filtered = list.filter((item) => item.id !== id);
            saveManagedActivities(filtered, [id]);
            renderActivityTable();
        }
    });

    renderActivityTable();
}