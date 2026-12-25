import {
  User,
  UserRole,
  Student,
  Teacher,
  TeacherAssignment,
  Contract,
  Session,
  AttendanceRecord,
  Payment,
  TeacherPayment,
  NotificationItem,
  AuditLogItem,
  Subject,
  Room,
  CenterSettings
} from '../types';

export const PRIMARY_ADMIN_EMAIL = 'walaa.alhamdan@gmail.com';

export const initialSettings: CenterSettings = {
  centerName: 'The Way Training Center',
  logoUrl: '',
  phone: '',
  whatsapp: '',
  email: '',
  address: '',
  currency: 'AED',
  workingHours: '09:00 ص - 10:00 م',
  defaultSessionDuration: 90,
  attendanceGracePeriod: 15,
  cancellationPolicy: 'free_if_24h',
  contractExpiryAlertDays: 7,
  lowSessionsAlertThreshold: 2,
  allowOverlappingSessions: false,
  enforceRoomCapacity: true
};

export const initialUsers: User[] = [
  {
    id: PRIMARY_ADMIN_EMAIL,
    name: 'ولاء حمدان',
    username: 'walaa.alhamdan',
    email: PRIMARY_ADMIN_EMAIL,
    role: UserRole.ADMIN,
    department: 'إدارة',
    departmentDescription: 'كامل صلاحيات الإدارة، التحكم في حسابات الموظفين المصرح لهم، وتحديد الصلاحيات الافتراضية واليدوية',
    phone: '',
    isActive: true
  }
];

export const initialSubjects: Subject[] = [];

export const initialRooms: Room[] = [];

export const initialTeachers: Teacher[] = [];

export const initialStudents: Student[] = [];

export const initialTeacherAssignments: TeacherAssignment[] = [];

export const initialContracts: Contract[] = [];

export const initialSessions: Session[] = [];

export const initialAttendance: AttendanceRecord[] = [];

export const initialPayments: Payment[] = [];

export const initialTeacherPayments: TeacherPayment[] = [];

export const initialNotifications: NotificationItem[] = [];

export const initialAuditLogs: AuditLogItem[] = [];
