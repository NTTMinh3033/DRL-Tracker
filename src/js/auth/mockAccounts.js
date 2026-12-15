import { ROLES } from "./authConstants.js";

export const mockAccounts = [
  {
    id: "ST001",
    username: "student",
    password: "123456",
    name: "Nguyen Van A",
    role: ROLES.STUDENT,
  },
  {
    id: "ORG001",
    username: "organization",
    password: "123456",
    name: "Student Organization",
    role: ROLES.ORGANIZATION,
  },
  {
    id: "FO001",
    username: "faculty",
    password: "123456",
    name: "Faculty Officer",
    role: ROLES.FACULTY_OFFICER,
    facultyId: "FAC-CS",
  },
  {
    id: "UO001",
    username: "university",
    password: "123456",
    name: "University Officer",
    role: ROLES.UNIVERSITY_OFFICER,
  },
  {
    id: "AD001",
    username: "admin",
    password: "123456",
    name: "System Admin",
    role: ROLES.ADMIN,
  },
];