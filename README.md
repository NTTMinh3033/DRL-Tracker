# DRL-Tracker

A web-based platform that helps HCMUS students discover activities, manage participation evidence, and track their training points.

## Requirements

- A modern web browser (Google Chrome recommended).
- Visual Studio Code (recommended).
- Live Server extension for Visual Studio Code.

## Installation and Running

- Run `Source code/pages/login.html` using Live Server.
- Reload if changes are not made.

## Features

### 1. Student

- Browse and search extracurricular activities.
- Register for and cancel activity participation.
- Submit participation evidence and additional evidence.
- Track evidence verification status and submit appeals.
- Submit exceptional activity records.
- View Maximum Score, Predicted Score, and Official Score.
- View training points by semester and evaluation criteria.

### 2. Organization

- Create, edit, and manage activities.
- Submit activities for approval.
- Manage registered participants and attendance lists.
- Verify student participation evidence.
- Handle student appeals and provide verification decisions.

### 3. Faculty Assessment Officer

- Review and approve activities.
- Review exceptional activity records and award points.
- Review student evidence and predicted scores.
- Handle assessment-related appeals.
- Prepare and submit faculty-level score proposals.
- Forward assessment results to the university level.

### 4. University Assessment Officer

- Review university-level activities.
- Review faculty-level assessment proposals.
- Request re-reviews and adjust proposed scores with reasons.
- Approve and finalize Official Scores.

### 5. Administrator

- Manage account requests and user permissions.
- Create and manage training point regulation versions.
- Configure evaluation criteria and scoring rules.
- View, filter, and export system audit logs.

## Demo Accounts

All accounts use the password `123456`.

| Role | Username | Password |
|---|---|---|
| Student | `student` | `123456` |
| Organization | `organization` | `123456` |
| Faculty Officer | `faculty` | `123456` |
| University Officer | `university` | `123456` |
| Admin | `admin` | `123456` |

## Technologies

- **HTML5** – Application structure.
- **CSS3** – User interface and styling.
- **Vanilla JavaScript (ES Modules)** – Application logic and interactions.
- **Browser Storage** – `localStorage` and `sessionStorage` for demonstration data and session management.
- **Live Server** – Local development and execution environment.

## Project Structure

```text
src/
├── css/          # Stylesheets
├── js/
│   ├── admin/    # Administration modules
│   ├── auth/     # Authentication and authorization
│   ├── officer/  # Assessment officer modules
│   ├── organization/ # Organization modules
│   ├── share/    # Shared storage and operations
│   └── student/  # Student modules
└── pages/        # HTML pages for each user role
```

## Notes and Limitations

- This project is a frontend prototype using mock accounts and demonstration data.
- Data is stored in the browser and is not synchronized with a centralized database.
- Authentication and authorization are implemented on the client side for demonstration purposes.
- AI-powered activity recommendations and a production backend are not included in the current implementation.
- Clearing browser storage may remove locally stored application data.

