const { test, expect } = require('./coverage-fixture');

async function login(page, username, password = '123456') {
  await page.goto('/src/pages/login.html');
  await page.locator('#username').fill(username);
  await page.locator('#password').fill(password);
  await page.locator('button[type="submit"]').click();
}

async function readStorage(page, key) {
  return page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '[]'), key);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/src/pages/login.html');
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
});

test('Auth: đăng nhập sai, chuyển hướng đúng 5 role và authGuard chặn truy cập trái phép', async ({ page }) => {
  // Chưa đăng nhập không vào được trang officer
  await page.goto('/src/pages/faculty_officer.html');
  await expect(page).not.toHaveURL(/faculty_officer\.html/);

  // Sai mật khẩu
  await login(page, 'faculty', 'wrong-password');
  await expect(page.locator('#errorMessage')).not.toHaveText('');

  // Đúng từng role
  const cases = [
    ['student', /student\.html/],
    ['organization', /organization\.html/],
    ['admin', /admin\.html/],
    ['faculty', /faculty_officer\.html/],
    ['university', /university_officer\.html/],
  ];

  for (const [user, expectedUrl] of cases) {
    await login(page, user);
    await expect(page).toHaveURL(expectedUrl);
    if (user === 'student') {
      await page.goto('/src/pages/university_officer.html');
      await expect(page).not.toHaveURL(/university_officer\.html/);
    }
  }
});

test('UC13 (Faculty): lọc đúng cấp Khoa, chặn Reject thiếu lý do, duyệt và từ chối hoạt động', async ({ page }) => {
  await login(page, 'faculty');
  await expect(page).toHaveURL(/faculty_officer\.html/);

  // Chỉ thấy hoạt động cấp Khoa, không thấy cấp Trường
  await expect(page.locator('#pendingActivityCount')).toHaveText('1');
  const row = page.locator('#facultyActivityBody tr[data-id="ACT-FAC-001"]');
  await expect(row).toBeVisible();
  await expect(page.locator('#facultyActivityBody tr[data-id="ACT-UNI-001"]')).toHaveCount(0);

  // Reject không nhập lý do phải bị chặn
  await row.locator('button[data-action="reject-activity"]').click();
  await expect(page.locator('#officerAlert')).toContainText('A rejection reason is required.');

  // Reject có lý do -> về Draft + ghi SystemLog & Notification
  await row.locator('input[data-reason]').fill('Thieu ke hoach chi tiet');
  await row.locator('button[data-action="reject-activity"]').click();
  await expect(page.locator('#pendingActivityCount')).toHaveText('0');

  let activities = await readStorage(page, 'activities');
  const rejected = activities.find((a) => a.id === 'ACT-FAC-001');
  expect(rejected.status).toBe('Draft');
  expect(rejected.reviewReason).toBe('Thieu ke hoach chi tiet');

  // Reset ACT-FAC-001 về Pending Approval để test nhánh Approve
  await page.evaluate(() => {
    const list = JSON.parse(localStorage.getItem('activities') || '[]');
    list.find((a) => a.id === 'ACT-FAC-001').status = 'Pending Approval';
    localStorage.setItem('activities', JSON.stringify(list));
  });
  await page.reload();
  const approveRow = page.locator('#facultyActivityBody tr[data-id="ACT-FAC-001"]');
  await approveRow.locator('button[data-action="approve-activity"]').click();
  await expect(page.locator('#pendingActivityCount')).toHaveText('0');

  activities = await readStorage(page, 'activities');
  expect(activities.find((a) => a.id === 'ACT-FAC-001').status).toBe('Approved');

  const logs = await readStorage(page, 'SystemLog');
  const notifs = await readStorage(page, 'Notification');
  expect(logs.some((l) => l.action === 'REJECT_ACTIVITY')).toBeTruthy();
  expect(logs.some((l) => l.action === 'APPROVE_ACTIVITY')).toBeTruthy();
  expect(notifs.some((n) => n.type === 'APPROVE_ACTIVITY')).toBeTruthy();
});

test('UC13 (University): lọc đúng cấp Trường, chặn Reject thiếu lý do, từ chối và duyệt hoạt động', async ({ page }) => {
  await login(page, 'university');
  await expect(page).toHaveURL(/university_officer\.html/);

  await expect(page.locator('#pendingActivityCount')).toHaveText('1');
  const row = page.locator('#universityActivityBody tr[data-id="ACT-UNI-001"]');
  await expect(row).toBeVisible();
  await expect(page.locator('#universityActivityBody tr[data-id="ACT-FAC-001"]')).toHaveCount(0);

  await row.locator('button[data-action="reject-activity"]').click();
  await expect(page.locator('#officerAlert')).toContainText('A rejection reason is required.');

  await row.locator('input[data-reason]').fill('Chua dat quy dinh cap Truong');
  await row.locator('button[data-action="reject-activity"]').click();
  await expect(page.locator('#pendingActivityCount')).toHaveText('0');

  let activities = await readStorage(page, 'activities');
  expect(activities.find((a) => a.id === 'ACT-UNI-001').status).toBe('Draft');

  // Test nhánh Approve
  await page.evaluate(() => {
    const list = JSON.parse(localStorage.getItem('activities') || '[]');
    list.find((a) => a.id === 'ACT-UNI-001').status = 'Pending Approval';
    localStorage.setItem('activities', JSON.stringify(list));
  });
  await page.reload();
  await page.locator('#universityActivityBody tr[data-id="ACT-UNI-001"] button[data-action="approve-activity"]').click();
  await expect(page.locator('#pendingActivityCount')).toHaveText('0');

  activities = await readStorage(page, 'activities');
  expect(activities.find((a) => a.id === 'ACT-UNI-001').status).toBe('Approved');
});

test('UC11 (Faculty): xem modal chi tiết, validate tiêu chí/lý do, duyệt VALID, yêu cầu bổ sung và từ chối INVALID', async ({ page }) => {
  await login(page, 'faculty');
  await expect(page.locator('#pendingExceptionalCount')).toHaveText('1');

  const row = page.locator('#exceptionalActivityBody tr[data-id="EXC001"]');

  // Mở và đóng modal chi tiết bằng nút & Escape
  await row.locator('button[data-action="view-exception-details"]').click();
  await expect(page.locator('#facultyDetailsModal')).toHaveClass(/visible/);
  await page.locator('#closeFacultyDetailsButton').click();
  await expect(page.locator('#facultyDetailsModal')).not.toHaveClass(/visible/);

  await row.locator('button[data-action="view-exception-details"]').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#facultyDetailsModal')).not.toHaveClass(/visible/);

  // Validate chưa chọn tiêu chí
  await row.locator('select[data-criteria]').selectOption('');
  await row.locator('button[data-action="verify-exception"]').click();
  await expect(page.locator('#officerAlert')).toContainText('Please select a criterion.');

  // Validate Request Evidence thiếu lý do
  await row.locator('button[data-action="request-evidence"]').click();
  await expect(page.locator('#officerAlert')).toContainText('Please specify the additional information required.');

  // Validate Reject thiếu lý do
  await row.locator('button[data-action="reject-exception"]').click();
  await expect(page.locator('#officerAlert')).toContainText('Please enter a rejection reason.');

  // Request Evidence hợp lệ
  await row.locator('input[data-reason]').fill('Bo sung ban scan ro net');
  await row.locator('button[data-action="request-evidence"]').click();
  await expect(page.locator('#pendingExceptionalCount')).toHaveText('0');
  let records = await readStorage(page, 'exceptionalActivities');
  expect(records.find((r) => r.id === 'EXC001').status).toBe('REQUIRES ADDITIONAL EVIDENCE');

  // Reset -> Reject INVALID
  await page.evaluate(() => {
    const list = JSON.parse(localStorage.getItem('exceptionalActivities') || '[]');
    list.find((r) => r.id === 'EXC001').status = 'PENDING';
    localStorage.setItem('exceptionalActivities', JSON.stringify(list));
  });
  await page.reload();
  const row2 = page.locator('#exceptionalActivityBody tr[data-id="EXC001"]');
  await row2.locator('input[data-reason]').fill('Minh chung khong hop le');
  await row2.locator('button[data-action="reject-exception"]').click();
  records = await readStorage(page, 'exceptionalActivities');
  expect(records.find((r) => r.id === 'EXC001').status).toBe('INVALID');

  // Reset -> Verify VALID
  await page.evaluate(() => {
    const list = JSON.parse(localStorage.getItem('exceptionalActivities') || '[]');
    list.find((r) => r.id === 'EXC001').status = 'PENDING';
    localStorage.setItem('exceptionalActivities', JSON.stringify(list));
  });
  await page.reload();
  const row3 = page.locator('#exceptionalActivityBody tr[data-id="EXC001"]');
  await row3.locator('select[data-criteria]').selectOption('ACADEMIC');
  await row3.locator('button[data-action="verify-exception"]').click();
  await expect(page.locator('#pendingExceptionalCount')).toHaveText('0');

  records = await readStorage(page, 'exceptionalActivities');
  const verified = records.find((r) => r.id === 'EXC001');
  expect(verified.status).toBe('VALID');
  expect(verified.criteriaId).toBe('ACADEMIC');

  const logs = await readStorage(page, 'SystemLog');
  expect(logs.some((l) => l.action === 'REVIEW_EXCEPTIONAL_ACTIVITY_VALID')).toBeTruthy();
  expect(logs.some((l) => l.action === 'REVIEW_EXCEPTIONAL_ACTIVITY_INVALID')).toBeTruthy();
  expect(logs.some((l) => l.action === 'REVIEW_EXCEPTIONAL_ACTIVITY_REQUIRES_ADDITIONAL_EVIDENCE')).toBeTruthy();
});

test('UC12 (Faculty): xem breakdown, validate sửa điểm (lý do/khoảng 0-100), gửi đề xuất lên Trường', async ({ page }) => {
  await login(page, 'faculty');
  await expect(page.locator('#facultySemesterSelect')).toHaveValue('2026-Fall');
  await expect(page.locator('#studentScoreCount')).toHaveText('2');

  const stRow = page.locator('#facultyScoreBody tr[data-student-id="ST001"]');

  // Modal breakdown
  await stRow.locator('button[data-action="view-score-breakdown"]').click();
  await expect(page.locator('#facultyDetailsModal')).toHaveClass(/visible/);
  await page.locator('#closeFacultyDetailsModal').click();
  await expect(page.locator('#facultyDetailsModal')).not.toHaveClass(/visible/);

  // Không đổi điểm -> bỏ qua không báo lỗi, không ghi log
  const beforeLogs = (await readStorage(page, 'SystemLog')).length;
  await stRow.locator('button[data-action="save-faculty-score"]').click();
  expect((await readStorage(page, 'SystemLog')).length).toBe(beforeLogs);

  // Sửa điểm thiếu lý do -> báo lỗi
  await stRow.locator('input[data-score]').fill('82');
  await stRow.locator('button[data-action="save-faculty-score"]').click();
  await expect(page.locator('#officerAlert')).toContainText('Please enter a reason for the score adjustment.');

  // Điểm ngoài khoảng 0-100 -> báo lỗi
  await stRow.locator('input[data-score]').fill('105');
  await stRow.locator('input[data-reason]').fill('Test out of range');
  await stRow.locator('button[data-action="save-faculty-score"]').click();
  await expect(page.locator('#officerAlert')).toContainText('Score must be a number between 0 and 100.');

  // Sửa điểm hợp lệ
  await stRow.locator('input[data-score]').fill('85');
  await stRow.locator('input[data-reason]').fill('Cong them diem nghien cuu khoa hoc');
  await stRow.locator('button[data-action="save-faculty-score"]').click();

  const scores = await readStorage(page, 'scores');
  const stScore = scores.find((s) => s.studentId === 'ST001' && s.semester === '2026-Fall');
  expect(stScore.facultyProposedScore).toBe(85);

  // Gửi đề xuất
  await page.locator('#proposeResultsButton').click();
  await expect(page.locator('#facultyProposalState')).toContainText('awaiting University review');
  await expect(page.locator('#proposeResultsButton')).toBeDisabled();
  await expect(page.locator('#facultyScoreBody tr[data-student-id="ST001"] input[data-score]')).toBeDisabled();

  const proposals = await readStorage(page, 'assessmentProposals');
  const p2026 = proposals.find((p) => p.semester === '2026-Fall');
  expect(p2026.status).toBe('FACULTY RECOMMENDED');
  expect(p2026.students.find((s) => s.studentId === 'ST001').proposedScore).toBe(85);
});

test('UC16 (University): xem hồ sơ minh chứng, sửa điểm trực tiếp, trả về Khoa và chốt điểm chính thức', async ({ page }) => {
  await login(page, 'university');
  await expect(page.locator('#universitySemesterSelect')).toHaveValue('2025-Fall');
  await expect(page.locator('#pendingProposalCount')).toHaveText('1');

  const stRow = page.locator('#universityProposalBody tr[data-student-id="ST001"]');

  // Mở và đóng modal Student Supporting Records
  await stRow.locator('button[data-action="view-records"]').click();
  await expect(page.locator('#studentRecordsModal')).toHaveClass(/visible/);
  await page.locator('#closeStudentRecordsButton').click();
  await expect(page.locator('#studentRecordsModal')).not.toHaveClass(/visible/);

  // Sửa điểm thiếu lý do -> báo lỗi
  await stRow.locator('input[data-score]').fill('88');
  await stRow.locator('button[data-action="save-university-score"]').click();
  await expect(page.locator('#officerAlert')).toContainText('Please enter a reason for the score adjustment.');

  // Sửa điểm hợp lệ
  await stRow.locator('input[data-reason]').fill('Dieu chinh sau doi chieu minh chung');
  await stRow.locator('button[data-action="save-university-score"]').click();

  // Trả về Khoa thiếu lý do -> báo lỗi
  await page.locator('#returnProposalButton').click();
  await expect(page.locator('#officerAlert')).toContainText('Please enter a reason for returning the proposal to the Faculty.');

  // Trả về Khoa hợp lệ -> RETURNED TO FACULTY và khóa nút sửa
  await page.locator('#returnProposalReason').fill('Can bo sung minh chung ST002');
  await page.locator('#returnProposalButton').click();
  await expect(page.locator('#proposalStatusNote')).toContainText('RETURNED TO FACULTY');
  await expect(page.locator('#approveOfficialScoresButton')).toBeDisabled();

  // Reset lại FACULTY RECOMMENDED để test luồng Approve Official Score
  await page.evaluate(() => {
    const list = JSON.parse(localStorage.getItem('assessmentProposals') || '[]');
    const prop = list.find((p) => p.id === 'PROP001');
    prop.status = 'FACULTY RECOMMENDED';
    prop.returnReason = '';
    localStorage.setItem('assessmentProposals', JSON.stringify(list));
  });
  await page.reload();

  await page.locator('#approveOfficialScoresButton').click();
  await expect(page.locator('#proposalStatusNote')).toContainText('UNIVERSITY APPROVED');
  await expect(page.locator('#approveOfficialScoresButton')).toBeDisabled();
  await expect(page.locator('#returnProposalButton')).toBeDisabled();
  await expect(page.locator('#universityProposalBody tr[data-student-id="ST001"] input[data-score]')).toBeDisabled();
  await expect(page.locator('#pendingProposalCount')).toHaveText('0');

  const proposals = await readStorage(page, 'assessmentProposals');
  expect(proposals.find((p) => p.id === 'PROP001').status).toBe('UNIVERSITY APPROVED');

  const scores = await readStorage(page, 'scores');
  expect(scores.find((s) => s.studentId === 'ST001' && s.semester === '2025-Fall').officialScore).toBe(88);

  const logs = await readStorage(page, 'SystemLog');
  expect(logs.some((l) => l.action === 'RETURN_ASSESSMENT_PROPOSAL_TO_FACULTY')).toBeTruthy();
  expect(logs.some((l) => l.action === 'APPROVE_OFFICIAL_SCORES')).toBeTruthy();

  const notifs = await readStorage(page, 'Notification');
  expect(notifs.some((n) => n.type === 'OFFICIAL_SCORE_APPROVED' && n.recipientId === 'ST001')).toBeTruthy();
});

test('End-to-End: luồng liên vai trò Faculty (UC11 -> UC12) -> University (UC16) -> Faculty thấy bị khóa', async ({ page }) => {
  await login(page, 'faculty');

  // Faculty duyệt hoạt động ngoại lệ EXC001
  const excRow = page.locator('#exceptionalActivityBody tr[data-id="EXC001"]');
  await excRow.locator('select[data-criteria]').selectOption('ACADEMIC');
  await excRow.locator('button[data-action="verify-exception"]').click();

  // Faculty chỉnh điểm & gửi đề xuất 2026-Fall
  const stRow = page.locator('#facultyScoreBody tr[data-student-id="ST001"]');
  await stRow.locator('input[data-score]').fill('90');
  await stRow.locator('input[data-reason]').fill('Chot de xuat ky 2026-Fall');
  await stRow.locator('button[data-action="save-faculty-score"]').click();
  await page.locator('#proposeResultsButton').click();

  // Logout & University đăng nhập
  await page.locator('#logoutLink').click();
  await expect(page).toHaveURL(/login\.html/);
  await login(page, 'university');

  await page.locator('#universitySemesterSelect').selectOption('2026-Fall');
  await expect(page.locator('#proposalStatusNote')).toContainText('FACULTY RECOMMENDED');
  await page.locator('#approveOfficialScoresButton').click();
  await expect(page.locator('#proposalStatusNote')).toContainText('UNIVERSITY APPROVED');

  // Faculty quay lại kiểm tra bị khóa học kỳ 2026-Fall
  await page.locator('#logoutLink').click();
  await login(page, 'faculty');
  await page.locator('#facultySemesterSelect').selectOption('2026-Fall');
  await expect(page.locator('#facultyProposalState')).toContainText('Official scores have been approved. This semester is locked.');
  await expect(page.locator('#proposeResultsButton')).toBeDisabled();
  await expect(page.locator('#facultyScoreBody tr[data-student-id="ST001"] input[data-score]')).toBeDisabled();

  const scores = await readStorage(page, 'scores');
  expect(scores.find((s) => s.studentId === 'ST001' && s.semester === '2026-Fall').officialScore).toBe(90);
});
