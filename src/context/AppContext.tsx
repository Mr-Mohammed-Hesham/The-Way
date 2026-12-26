import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useRef,
  ReactNode
} from 'react';

import {
  Student,
  Teacher,
  Subject,
  Room,
  TeacherAssignment,
  Contract,
  Session,
  AttendanceRecord,
  Payment,
  TeacherPayment,
  NotificationItem,
  Announcement,
  AuditLogItem,
  User,
  CenterSettings,
  UserRole,
  AttendanceStatus,
  ConflictCheckResult,
  AppSection,
  Expense,
  StaffAttendanceRecord,
  StaffPayrollRecord,
  SessionEvaluation
} from '../types';

import { StorageService, isHiddenEmail } from '../services/storageService';
import { initialUsers, PRIMARY_ADMIN_EMAIL } from '../data/initialData';
import { checkSessionConflicts } from '../utils/formatters';

import {
  firebaseSync,
  CloudSyncStatus
} from '../services/firebaseSync';

import {
  testConnection,
  db
} from '../services/firebase';

import {
  firebaseSignInWithGoogle,
  firebaseLogout,
  subscribeToFirebaseAuth,
  normalizeEmail,
  extractUsernameFromEmail,
  auth as firebaseAuthInstance
} from '../services/firebaseAuth';

import {
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  deleteField
} from 'firebase/firestore';

import { User as FirebaseUser } from 'firebase/auth';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  title?: string;
}

interface AppContextType {
  // Current user & role & Auth
  currentUser: User;
  setCurrentUser: (user: User) => void;
  users: User[];
  isAuthenticated: boolean;
  isAuthReady: boolean;
  lastAuthError: string | null;
  clearAuthError: () => void;
  loginWithGoogle: () => Promise<boolean>;
  logout: () => Promise<void>;
  isHiddenSuperAdmin: boolean;

  // Settings & Time
  settings: CenterSettings;
  currentTime: Date;

  // Data Entities
  students: Student[];
  teachers: Teacher[];
  subjects: Subject[];
  rooms: Room[];
  assignments: TeacherAssignment[];
  contracts: Contract[];
  sessions: Session[];
  attendance: AttendanceRecord[];
  payments: Payment[];
  teacherPayments: TeacherPayment[];
  notifications: NotificationItem[];
  announcements: Announcement[];
  visibleAnnouncements: Announcement[];
  auditLogs: AuditLogItem[];
  expenses: Expense[];
  staffAttendance: StaffAttendanceRecord[];
  staffPayroll: StaffPayrollRecord[];
  sessionEvaluations: SessionEvaluation[];

  // Entity Mappings
  studentsMap: Record<string, string>;
  teachersMap: Record<string, string>;
  subjectsMap: Record<string, string>;
  roomsMap: Record<string, string>;

  // Operations
  addStudent: (
    data: Omit<Student, 'id' | 'code' | 'qrCode' | 'registrationDate'>
  ) => Student;

  updateStudent: (
    id: string,
    updates: Partial<Student>
  ) => void;

  archiveStudent: (
    id: string
  ) => void;

  deleteStudent: (
    id: string
  ) => void;

  addTeacher: (
    data: Omit<Teacher, 'id' | 'code' | 'joinedDate'>
  ) => Teacher;

  updateTeacher: (
    id: string,
    updates: Partial<Teacher>
  ) => void;

  addSubject: (
    data: Omit<Subject, 'id'>
  ) => Subject;

  updateSubject: (
    id: string,
    updates: Partial<Subject>
  ) => void;

  addRoom: (
    data: Omit<Room, 'id'>
  ) => Room;

  updateRoom: (
    id: string,
    updates: Partial<Room>
  ) => void;

  deleteRoom: (
    id: string
  ) => void;

  assignTeacher: (
    studentId: string,
    subjectId: string,
    teacherId: string,
    ratePerSession?: number
  ) => void;

  addContract: (
    data: Omit<
      Contract,
      'id' | 'contractNumber' | 'usedSessions' | 'paidAmount' | 'createdAt'
    >,
    initialPayment: number
  ) => Contract;

  updateContract: (
    id: string,
    updates: Partial<Contract>
  ) => void;

  deleteContract: (
    id: string
  ) => void;

  addSession: (
    data: Omit<Session, 'id' | 'sessionCode'>,
    recurringWeeks?: number
  ) => Session[];

  updateSession: (
    id: string,
    updates: Partial<Session>
  ) => void;

  startSession: (
    sessionId: string
  ) => void;

  completeSession: (
    sessionId: string
  ) => void;

  cancelSession: (
    sessionId: string,
    chargeStudents: boolean,
    reason: string
  ) => void;

  deleteSession: (
    sessionId: string
  ) => void;

  markAttendance: (
    sessionId: string,
    studentId: string,
    status: AttendanceStatus,
    notes?: string
  ) => AttendanceRecord;

  recordAttendance: (
    sessionId: string,
    studentId: string,
    status: AttendanceStatus,
    notes?: string
  ) => AttendanceRecord;

  markAllSessionAttendance: (
    sessionId: string,
    status: AttendanceStatus
  ) => void;

  processStudentCodeAttendance: (
    studentCodeOrId: string
  ) => {
    success: boolean;
    message: string;
    student?: Student;
    session?: Session;
  };

  processQRScan: (
    qrText: string
  ) => {
    success: boolean;
    message: string;
    student?: Student;
    session?: Session;
  };

  addPayment: (
    data: Omit<
      Payment,
      'id' | 'receiptNumber' | 'collectedByUserId' | 'createdAt'
    >
  ) => Payment;

  addTeacherPayment: (
    data: Omit<
      TeacherPayment,
      'id' | 'payoutNumber' | 'createdAt'
    >
  ) => TeacherPayment;

  // User Management
  addUser: (
    data: Omit<User, 'id'>
  ) => Promise<User>;

  updateUser: (
    id: string,
    updates: Partial<User>
  ) => Promise<void>;

  deleteUser: (
    id: string
  ) => Promise<boolean>;

  updateSettings: (
    newSettings: Partial<CenterSettings>
  ) => void;

  resetToDemoData: () => void;

  exportData: () => string;

  importData: (jsonContent: string) => boolean;

  wipeCloudData: () => Promise<{ deletedCount: number }>;

  markNotificationAsRead: (
    id: string
  ) => void;

  markAllNotificationsAsRead: () => void;

  // Validation
  checkConflicts: (
    target: {
      id?: string;
      date: string;
      startTime: string;
      endTime: string;
      teacherId: string;
      roomId: string;
      studentIds: string[];
    }
  ) => ConflictCheckResult;

  // Department Permission Checks
  canViewFinancials: boolean;
  canManageContracts: boolean;
  canManageUsers: boolean;
  canManageSettings: boolean;
  canRecordAttendance: boolean;

  canEditSection: (
    section: AppSection,
    entityOwnerId?: string
  ) => boolean;

  canViewSection: (
    section: AppSection
  ) => boolean;

  getSectionMeta: (
    section: AppSection
  ) => {
    title: string;
    allowedDepts: string[];
    isReadOnly: boolean;
    description: string;
  };

  // Global UI
  toasts: ToastMessage[];

  addToast: (
    typeOrOptions:
      | 'success'
      | 'error'
      | 'warning'
      | 'info'
      | {
          type?: 'success' | 'error' | 'warning' | 'info';
          message?: string;
          title?: string;
          text?: string;
        },
    message?: string,
    title?: string
  ) => void;

  removeToast: (
    id: string
  ) => void;

  // Printable receipt
  activeReceiptPayment: Payment | null;

  setActiveReceiptPayment: (
    payment: Payment | null
  ) => void;

  // Student ID card
  activeIdCardStudent: Student | null;

  setActiveIdCardStudent: (
    student: Student | null
  ) => void;

  activeQRStudent: Student | null;

  setActiveQRStudent: (
    student: Student | null
  ) => void;

  // Selected Student / Teacher
  selectedStudentId: string | null;

  setSelectedStudentId: (
    id: string | null
  ) => void;

  selectedTeacherId: string | null;

  setSelectedTeacherId: (
    id: string | null
  ) => void;

  // Theme
  theme: 'light' | 'dark';

  setTheme: (
    theme: 'light' | 'dark'
  ) => void;

  toggleTheme: () => void;

  // Notifications
  addNotification: (
    item: Omit<NotificationItem, 'id'>
  ) => void;

  deleteNotification: (
    id: string
  ) => void;

  clearAllNotifications: () => void;

  // Admin Broadcast Announcements & Browser Alerts
  addAnnouncement: (
    data: Omit<Announcement, 'id' | 'createdAt' | 'updatedAt' | 'createdByName'>
  ) => Promise<Announcement>;
  updateAnnouncement: (
    id: string,
    updates: Partial<Omit<Announcement, 'id' | 'createdAt'>>
  ) => Promise<void>;
  deleteAnnouncement: (id: string) => Promise<void>;
  toggleAnnouncementActive: (id: string, isActive: boolean) => Promise<void>;
  notificationsEnabled: boolean;
  browserNotifPermission: NotificationPermission | 'unsupported';
  toggleBrowserNotifications: () => Promise<void>;

  // Expenses & Net Profit
  saveExpense: (item: Expense) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;

  // Staff Attendance & Payroll
  saveStaffAttendance: (item: StaffAttendanceRecord) => Promise<void>;
  deleteStaffAttendance: (id: string) => Promise<void>;
  saveStaffPayroll: (item: StaffPayrollRecord) => Promise<void>;
  deleteStaffPayroll: (id: string) => Promise<void>;

  // Post-Session Evaluations
  saveSessionEvaluation: (item: SessionEvaluation) => Promise<void>;
  deleteSessionEvaluation: (id: string) => Promise<void>;

  // Navigation
  activeTab: string;

  setActiveTab: (
    tab: string
  ) => void;

  goBack: () => void;

  // Firebase
  cloudSyncStatus: CloudSyncStatus;

  syncWithFirebase: () => Promise<void>;

  // Platform Refresh
  isRefreshingPlatform: boolean;

  refreshPlatform: () => Promise<void>;
}

const AppContext = createContext<
  AppContextType | undefined
>(undefined);

const HIDDEN_SUPER_ADMIN_EMAIL = 'mr.mohamed.hesham93@gmail.com';

const isTruthyFlag = (val: unknown): boolean =>
  val === true ||
  (typeof val === 'string' && val.trim().toLowerCase() === 'true');

const isFalsyFlag = (val: unknown): boolean =>
  val === false ||
  (typeof val === 'string' && val.trim().toLowerCase() === 'false');

const mapAllowlistedDocToUser = (
  emailKey: string,
  data: Record<string, any>,
  firebaseUser?: FirebaseUser | null
): User => {
  const normalizedRoleStr =
    typeof data.role === 'string' ? data.role.trim().toUpperCase() : '';
  const parsedRole = Object.values(UserRole).includes(normalizedRoleStr as UserRole)
    ? (normalizedRoleStr as UserRole)
    : UserRole.RECEPTION;
  const isPrimary = emailKey === PRIMARY_ADMIN_EMAIL;
  const role = isPrimary
    ? UserRole.ADMIN
    : parsedRole === UserRole.SUPER_ADMIN
      ? UserRole.ADMIN
      : parsedRole;

  const fallbackUsername = extractUsernameFromEmail(emailKey);
  const resolvedUsername = (data.username || fallbackUsername || '')
    .trim()
    .toLowerCase();

  return {
    id: emailKey,
    name: data.name || firebaseUser?.displayName || fallbackUsername || 'موظف',
    username: resolvedUsername || fallbackUsername,
    email: emailKey,
    role,
    department: isPrimary
      ? 'إدارة'
      : data.department || (role === UserRole.ADMIN ? 'إدارة' : 'ريسبشن'),
    departmentDescription: data.departmentDescription,
    phone: data.phone || '',
    nationalId: data.nationalId,
    salary: typeof data.salary === 'number' ? data.salary : undefined,
    salaryType: data.salaryType,
    joinedDate: data.joinedDate,
    notes: data.notes,
    teacherId: data.teacherId,
    customPermissions: Array.isArray(data.customPermissions)
      ? data.customPermissions
      : undefined,
    isActive: emailKey === PRIMARY_ADMIN_EMAIL ? true : !isFalsyFlag(data.isActive),
    avatar: data.avatar || firebaseUser?.photoURL || undefined
  };
};

type FirebaseProfileResult =
  | { status: 'authorized'; user: User }
  | { status: 'unauthorized'; reason: string }
  | { status: 'inactive'; reason: string }
  | { status: 'error'; reason: string };

const getFirebaseAppUser = async (
  firebaseUser: FirebaseUser
): Promise<FirebaseProfileResult> => {
  const cleanEmail = normalizeEmail(firebaseUser.email || '');

  if (!cleanEmail || !firebaseUser.emailVerified) {
    return {
      status: 'unauthorized',
      reason: 'يرجى تسجيل الدخول باستخدام حساب Google / Gmail موثق.'
    };
  }

  // Hidden Super Admin: zero trace in Firestore, localStorage, notifications, or audit logs
  if (cleanEmail === HIDDEN_SUPER_ADMIN_EMAIL) {
    return {
      status: 'authorized',
      user: {
        id: firebaseUser.uid,
        name: firebaseUser.displayName || 'مدير النظام',
        username: 'admin',
        email: cleanEmail,
        role: UserRole.SUPER_ADMIN,
        department: 'إدارة',
        departmentDescription: 'كامل صلاحيات النظام',
        phone: '',
        isActive: true,
        isHidden: true,
        avatar: firebaseUser.photoURL || undefined
      }
    };
  }

  try {
    const userDocRef = doc(db, 'users', cleanEmail);
    const userSnap = await getDoc(userDocRef);

    // Primary visible admin always allowed; seed her Firestore doc on first sign-in if absent
    if (cleanEmail === PRIMARY_ADMIN_EMAIL) {
      if (userSnap.exists()) {
        return {
          status: 'authorized',
          user: mapAllowlistedDocToUser(cleanEmail, userSnap.data(), firebaseUser)
        };
      }

      const seed = initialUsers[0];
      const primaryUser: User = {
        id: PRIMARY_ADMIN_EMAIL,
        name: seed?.name || firebaseUser.displayName || 'ولاء حمدان',
        username: seed?.username || 'walaa.alhamdan',
        email: PRIMARY_ADMIN_EMAIL,
        role: UserRole.ADMIN,
        department: 'إدارة',
        departmentDescription: seed?.departmentDescription || 'كامل صلاحيات الإدارة',
        phone: '',
        isActive: true,
        avatar: firebaseUser.photoURL || undefined
      };

      await setDoc(
        userDocRef,
        {
          id: PRIMARY_ADMIN_EMAIL,
          name: primaryUser.name,
          username: primaryUser.username,
          email: PRIMARY_ADMIN_EMAIL,
          role: UserRole.ADMIN,
          department: primaryUser.department,
          departmentDescription: primaryUser.departmentDescription || '',
          phone: '',
          isActive: true,
          createdAt: new Date().toISOString()
        },
        { merge: true }
      ).catch(() => {});

      return {
        status: 'authorized',
        user: primaryUser
      };
    }

    // All other employees MUST exist in /users/{email} allowlist
    if (!userSnap.exists()) {
      return {
        status: 'unauthorized',
        reason: 'عذراً، هذا الحساب غير مصرح له بالدخول إلى المنصة. يرجى التواصل مع الإدارة.'
      };
    }

    const data = userSnap.data();
    if (isFalsyFlag(data.isActive)) {
      return {
        status: 'inactive',
        reason: 'تم تعطيل هذا الحساب مؤقتاً. يرجى التواصل مع الإدارة.'
      };
    }

    const mappedUser = mapAllowlistedDocToUser(cleanEmail, data, firebaseUser);
    return {
      status: 'authorized',
      user: mappedUser
    };
  } catch (error: any) {
    const code = error?.code || '';
    console.error('Allowlist profile verification error:', code, error?.message);
    if (code === 'permission-denied') {
      return {
        status: 'unauthorized',
        reason: 'عذراً، تعذر التحقق من صلاحية الدخول (permission-denied). يرجى التواصل مع الإدارة.'
      };
    }
    return {
      status: 'error',
      reason: `تعذر التحقق من صلاحية الدخول حالياً${code ? ` (${code})` : ''}. يرجى التحقق من اتصال الإنترنت والمحاولة مرة أخرى.`
    };
  }
};

// ============================================================
// APP PROVIDER
// ============================================================

export const AppProvider: React.FC<{
  children: ReactNode;
}> = ({ children }) => {
  const storage =
    StorageService.getInstance();

  const isManualLoginRef = useRef<boolean>(false);
  const activeUidRef = useRef<string | null>(null);

  const [version, setVersion] =
    useState<number>(0);

  const [currentUser, setCurrentUser] =
    useState<User>(
      () =>
        storage.getActiveUser() ||
        storage.getAllUsers()[0]
    );

  const [isAuthenticated, setIsAuthenticated] =
    useState<boolean>(false);

  const [isAuthReady, setIsAuthReady] =
    useState<boolean>(false);

  const [lastAuthError, setLastAuthError] =
    useState<string | null>(null);

  const [currentTime, setCurrentTime] =
    useState<Date>(new Date());

  const [toasts, setToasts] =
    useState<ToastMessage[]>([]);

  const [activeTab, setActiveTab] =
    useState<string>(() => {
      try {
        const hashTab =
          typeof window !== 'undefined'
            ? window.location.hash.replace(/^#/, '').trim()
            : '';
        if (hashTab) {
          return hashTab;
        }
        const savedTab =
          typeof window !== 'undefined'
            ? sessionStorage.getItem('theway_active_tab') ||
              localStorage.getItem('theway_last_tab')
            : '';
        return savedTab || 'dashboard';
      } catch {
        return 'dashboard';
      }
    });

  const [theme, setTheme] =
    useState<'light' | 'dark'>(() => {
      try {
        const saved =
          localStorage.getItem(
            'theway_theme'
          );

        if (
          saved === 'dark' ||
          saved === 'light'
        ) {
          return saved;
        }

        return window.matchMedia(
          '(prefers-color-scheme: dark)'
        ).matches
          ? 'dark'
          : 'light';

      } catch {
        return 'light';
      }
    });

  const [
    activeReceiptPayment,
    setActiveReceiptPayment
  ] = useState<Payment | null>(null);

  const [
    activeIdCardStudent,
    setActiveIdCardStudent
  ] = useState<Student | null>(null);

  const [
    activeQRStudent,
    setActiveQRStudent
  ] = useState<Student | null>(null);

  const [
    selectedStudentId,
    setSelectedStudentId
  ] = useState<string | null>(null);

  const [
    selectedTeacherId,
    setSelectedTeacherId
  ] = useState<string | null>(null);

  const [
    cloudSyncStatus,
    setCloudSyncStatus
  ] = useState<CloudSyncStatus>(
    () => firebaseSync.getStatus()
  );

  // ============================================================
  // FIREBASE AUTH + FIRESTORE INITIALIZATION
  // ============================================================

  useEffect(() => {
    testConnection().catch(
      console.warn
    );

    const unsubscribeStatus =
      firebaseSync.onStatusChange(
        setCloudSyncStatus
      );

    const unsubscribeAuth =
      subscribeToFirebaseAuth(
        async firebaseUser => {
          if (!firebaseUser) {
            activeUidRef.current = null;
            storage.setAuditSuppressed(false);
            firebaseSync.stopSync();
            setIsAuthenticated(false);
            setIsAuthReady(true);
            return;
          }

          if (isManualLoginRef.current) {
            setIsAuthReady(true);
            return;
          }

          // Skip redundant full re-initialization when the same user token refreshes
          if (activeUidRef.current === firebaseUser.uid) {
            setIsAuthReady(true);
            return;
          }

          const cleanEmail = normalizeEmail(firebaseUser.email || '');
          const isHidden = cleanEmail === HIDDEN_SUPER_ADMIN_EMAIL;

          // Instant seamless entry for returning non-hidden users using cached profile
          // while verifying permissions silently in the background
          let enteredFromCache = false;
          if (!isHidden) {
            const cachedUser = storage.getActiveUser();
            if (
              cachedUser &&
              normalizeEmail(cachedUser.email || '') === cleanEmail &&
              cachedUser.isActive !== false &&
              !isHiddenEmail(cachedUser.email || '')
            ) {
              activeUidRef.current = firebaseUser.uid;
              storage.setAuditSuppressed(false);
              setCurrentUser(cachedUser);
              setIsAuthenticated(true);
              setLastAuthError(null);
              setIsAuthReady(true);
              enteredFromCache = true;
              firebaseSync.initSync().catch(syncError => {
                console.warn('Firestore initialization after cached restore:', syncError);
              });
            }
          }

          try {
            const profileResult = await getFirebaseAppUser(firebaseUser);

            if (profileResult.status === 'unauthorized' || profileResult.status === 'inactive') {
              activeUidRef.current = null;
              storage.setAuditSuppressed(false);
              storage.setActiveUser(null);
              firebaseSync.stopSync();
              setIsAuthenticated(false);
              setLastAuthError(profileResult.reason);
              setIsAuthReady(true);
              await firebaseLogout().catch(() => {});
              return;
            }

            if (profileResult.status === 'error') {
              // Transient network/offline issue: NEVER log the user out across tabs
              if (!enteredFromCache && activeUidRef.current !== firebaseUser.uid) {
                setLastAuthError(profileResult.reason);
              }
              setIsAuthReady(true);
              return;
            }

            const appUser = profileResult.user;
            activeUidRef.current = firebaseUser.uid;
            storage.setAuditSuppressed(appUser.isHidden === true);
            storage.setActiveUser(appUser);
            setCurrentUser(appUser);
            setIsAuthenticated(true);
            setLastAuthError(null);
            setIsAuthReady(true);

            if (!enteredFromCache) {
              try {
                await firebaseSync.initSync();
              } catch (syncError) {
                console.warn('Firestore initialization after authentication failed:', syncError);
              }
            }
          } catch (error) {
            console.error('Authentication initialization error:', error);
            setIsAuthReady(true);
          }
        }
      );

    return () => {
      unsubscribeAuth();
      unsubscribeStatus();
    };
  }, [storage]);

  // ============================================================
  // FIREBASE MANUAL SYNC
  // ============================================================

  const syncWithFirebase =
    async () => {
      try {
        if (!isAuthenticated) {
          addToast(
            'warning',
            'يجب تسجيل الدخول أولاً قبل المزامنة مع Firebase',
            'المزامنة السحابية'
          );

          return;
        }

        await firebaseSync.pullAllFromFirestore(
          storage
        );

        addToast(
          'success',
          'تمت المزامنة وتحميل أحدث البيانات من سحابة Firebase بنجاح',
          'مزامنة سحابية'
        );

      } catch (err: any) {
        console.error(
          'Firebase sync error:',
          err
        );

        addToast(
          'error',
          'تعذرت المزامنة السحابية، يرجى المحاولة مرة أخرى',
          'خطأ بالمزامنة'
        );

        throw err;
      }
    };

  // ============================================================
  // PLATFORM REFRESH
  // ============================================================

  const [isRefreshingPlatform, setIsRefreshingPlatform] =
    useState<boolean>(false);

  const refreshPlatform = async () => {
    try {
      setIsRefreshingPlatform(true);
      addToast(
        'info',
        'جاري تحديث المنصة ومزامنة البيانات السحابية...',
        'تحديث المنصة 🔄'
      );

      // 1. Pull latest cloud data from Firestore if authenticated
      if (isAuthenticated) {
        try {
          await firebaseSync.pullAllFromFirestore(storage);

          if (firebaseAuthInstance.currentUser) {
            const refreshed = await getFirebaseAppUser(firebaseAuthInstance.currentUser);
            if (refreshed.status === 'authorized') {
              storage.setAuditSuppressed(refreshed.user.isHidden === true);
              storage.setActiveUser(refreshed.user);
              setCurrentUser(refreshed.user);
            }
          }
        } catch (e) {
          console.warn('Firebase pull during platform refresh:', e);
        }
      }

      // 2. Reload all storage collections
      storage.reloadAll();

      // 3. Update Service Worker caches if registered
      if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
        try {
          const regs = await navigator.serviceWorker.getRegistrations();
          for (const reg of regs) {
            await reg.update();
          }
        } catch (swErr) {
          console.warn('Service worker refresh:', swErr);
        }
      }

      // 4. Update re-render version and current live clock
      setVersion(v => v + 1);
      setCurrentTime(new Date());

      await new Promise(res => setTimeout(res, 400));

      addToast(
        'success',
        'تم تحديث المنصة ومزامنة كافة البيانات والخدمات بنجاح 🚀',
        'تحديث ناجح'
      );
    } catch (err: any) {
      console.error('Refresh platform error:', err);
      addToast(
        'error',
        'حدث خطأ أثناء تحديث المنصة، يرجى المحاولة مرة أخرى',
        'تنبيه التحديث'
      );
    } finally {
      setIsRefreshingPlatform(false);
    }
  };

  // ============================================================
  // THEME
  // ============================================================

  useEffect(() => {
    try {
      if (theme === 'dark') {
        document.documentElement.classList.add(
          'dark'
        );

        localStorage.setItem(
          'theway_theme',
          'dark'
        );

      } else {
        document.documentElement.classList.remove(
          'dark'
        );

        localStorage.setItem(
          'theway_theme',
          'light'
        );
      }

    } catch (e) {
      console.warn(
        'Theme error',
        e
      );
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev =>
      prev === 'dark'
        ? 'light'
        : 'dark'
    );
  };

  // ============================================================
  // NAVIGATION
  // ============================================================

  const handleSetActiveTab = (
    tab: string
  ) => {
    setActiveTab(tab);

    setSelectedStudentId(null);
    setSelectedTeacherId(null);

    try {
      sessionStorage.setItem('theway_active_tab', tab);
      localStorage.setItem('theway_last_tab', tab);
    } catch {
      // ignore storage errors
    }

    if (
      typeof window !== 'undefined' &&
      window.history
    ) {
      const nextUrl = `${window.location.pathname}${window.location.search}#${tab}`;
      window.history.pushState(
        {
          tab,
          studentId: null,
          teacherId: null
        },
        '',
        nextUrl
      );
    }
  };

  const handleSetSelectedStudentId = (
    id: string | null
  ) => {
    setSelectedStudentId(id);

    if (id) {
      setSelectedTeacherId(null);
    }

    if (
      typeof window !== 'undefined' &&
      window.history
    ) {
      window.history.pushState(
        {
          tab: activeTab,
          studentId: id,
          teacherId: null
        },
        '',
        window.location.pathname
      );
    }
  };

  const handleSetSelectedTeacherId = (
    id: string | null
  ) => {
    setSelectedTeacherId(id);

    if (id) {
      setSelectedStudentId(null);
    }

    if (
      typeof window !== 'undefined' &&
      window.history
    ) {
      window.history.pushState(
        {
          tab: activeTab,
          studentId: null,
          teacherId: id
        },
        '',
        window.location.pathname
      );
    }
  };

  const goBack = () => {
    if (selectedStudentId) {
      setSelectedStudentId(null);
      return;
    }

    if (selectedTeacherId) {
      setSelectedTeacherId(null);
      return;
    }

    if (
      typeof window !== 'undefined' &&
      window.history.length > 1
    ) {
      window.history.back();
    } else {
      setActiveTab('dashboard');
    }
  };

  // ============================================================
  // BROWSER HISTORY
  // ============================================================

  useEffect(() => {
    const handlePopState = (
      event: PopStateEvent
    ) => {
      if (event.state) {
        if (event.state.tab) {
          setActiveTab(
            event.state.tab
          );
        }

        setSelectedStudentId(
          event.state.studentId ||
            null
        );

        setSelectedTeacherId(
          event.state.teacherId ||
            null
        );

      } else {
        const hashTab = window.location.hash.replace(/^#/, '').trim();
        setSelectedStudentId(null);
        setSelectedTeacherId(null);
        setActiveTab(hashTab || 'dashboard');
      }
    };

    window.addEventListener(
      'popstate',
      handlePopState
    );

    return () =>
      window.removeEventListener(
        'popstate',
        handlePopState
      );
  }, []);

  // ============================================================
  // STORAGE SUBSCRIPTION
  // ============================================================

  useEffect(() => {
    const unsubscribe =
      storage.subscribe(() => {
        setVersion(v => v + 1);
      });

    return () => unsubscribe();
  }, [storage]);

  // ============================================================
  // LIVE CLOCK
  // ============================================================

  useEffect(() => {
    const interval =
      setInterval(() => {
        setCurrentTime(
          new Date()
        );
      }, 15000);

    return () =>
      clearInterval(interval);
  }, []);

  // ============================================================
  // TOASTS
  // ============================================================

  const addToast = (
    typeOrOptions:
      | 'success'
      | 'error'
      | 'warning'
      | 'info'
      | {
          type?:
            | 'success'
            | 'error'
            | 'warning'
            | 'info';
          message?: string;
          title?: string;
          text?: string;
        },
    message?: string,
    title?: string
  ) => {
    let finalType:
      | 'success'
      | 'error'
      | 'warning'
      | 'info' = 'info';

    let finalMessage = '';

    let finalTitle:
      | string
      | undefined =
      undefined;

    if (
      typeof typeOrOptions ===
        'object' &&
      typeOrOptions !== null
    ) {
      finalType =
        typeOrOptions.type ||
        'info';

      finalMessage =
        typeOrOptions.message ||
        typeOrOptions.text ||
        '';

      finalTitle =
        typeOrOptions.title;

    } else {
      finalType =
        typeOrOptions as
          | 'success'
          | 'error'
          | 'warning'
          | 'info';

      finalMessage =
        message || '';

      finalTitle =
        title;
    }

    const id =
      `toast-${Date.now()}-${Math.random()
        .toString(36)
        .substring(2, 4)}`;

    setToasts(prev => [
      ...prev,
      {
        id,
        type: finalType,
        message: finalMessage,
        title: finalTitle
      }
    ]);

    setTimeout(() => {
      removeToast(id);
    }, 4500);
  };

  const removeToast = (
    id: string
  ) => {
    setToasts(prev =>
      prev.filter(
        t => t.id !== id
      )
    );
  };

  // ============================================================
  // AUTH OPERATIONS
  // ============================================================

  const loginWithGoogle = async (): Promise<boolean> => {
    setLastAuthError(null);
    isManualLoginRef.current = true;

    try {
      const firebaseUser = await firebaseSignInWithGoogle();
      const profileResult = await getFirebaseAppUser(firebaseUser);

      if (profileResult.status !== 'authorized') {
        activeUidRef.current = null;
        storage.setAuditSuppressed(false);
        await firebaseLogout().catch(() => {});
        setIsAuthenticated(false);
        setIsAuthReady(true);
        setLastAuthError(profileResult.reason);
        addToast('error', profileResult.reason, 'غير مصرح بالدخول');
        return false;
      }

      const appUser = profileResult.user;
      activeUidRef.current = firebaseUser.uid;
      storage.setAuditSuppressed(appUser.isHidden === true);
      storage.setActiveUser(appUser);
      setCurrentUser(appUser);
      setIsAuthenticated(true);
      setIsAuthReady(true);
      setLastAuthError(null);

      firebaseSync.initSync(true).catch(err => {
        console.warn('Firestore sync after login:', err);
      });

      addToast(
        'success',
        `مرحباً بك ${appUser.name}`,
        'تم تسجيل الدخول'
      );

      return true;
    } catch (error: any) {
      storage.setAuditSuppressed(false);
      const code = error?.code || '';
      const currentHost =
        typeof window !== 'undefined' ? window.location.hostname : '';
      console.error('Google Sign-In error:', code, error?.message);

      let errorMsg = `تعذر إتمام تسجيل الدخول عبر Google${code ? ` (${code})` : ''}. يرجى المحاولة مرة أخرى.`;

      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        errorMsg = 'تم إغلاق نافذة تسجيل الدخول قبل إكمال العملية.';
      } else if (code === 'auth/popup-blocked') {
        errorMsg = 'تم حظر النافذة المنبثقة من المتصفح. يرجى السماح بالنوافذ المنبثقة ثم المحاولة مجدداً.';
      } else if (code === 'auth/unauthorized-domain') {
        errorMsg = `النطاق الحالي (${currentHost || 'غير معروف'}) غير مضاف في النطاقات المصرح بها داخل إعدادات المصادقة.`;
      } else if (code === 'auth/operation-not-allowed') {
        errorMsg = 'تسجيل الدخول عبر Google غير مفعل حالياً في إعدادات المصادقة.';
      } else if (code === 'auth/internal-error') {
        errorMsg = 'حدث خطأ داخلي في خدمة المصادقة (auth/internal-error). يرجى التأكد من حفظ بريد الدعم الفني في إعدادات Google داخل Firebase وقيود مفتاح API.';
      } else if (code === 'auth/configuration-not-found') {
        errorMsg = 'إعدادات المصادقة غير مهيأة لهذا المشروع (auth/configuration-not-found).';
      } else if (code === 'auth/invalid-api-key' || code === 'auth/api-key-not-valid') {
        errorMsg = `مفتاح API غير صالح أو مقيد لهذا النطاق (${code}).`;
      } else if (
        code === 'auth/web-storage-unsupported' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        errorMsg = 'المتصفح الحالي يمنع التخزين أو النوافذ المنبثقة المطلوبة لتسجيل الدخول. يرجى فتح الموقع في متصفح Chrome أو Safari مباشرة.';
      } else if (code === 'auth/network-request-failed') {
        errorMsg = 'تعذر الاتصال بخادم المصادقة. يرجى التحقق من اتصال الإنترنت.';
      }

      setLastAuthError(errorMsg);
      addToast('error', errorMsg, 'فشل تسجيل الدخول');
      return false;
    } finally {
      isManualLoginRef.current = false;
    }
  };

  const clearAuthError = () => {
    setLastAuthError(null);
  };

  const logout = async () => {
    activeUidRef.current = null;
    storage.setAuditSuppressed(false);
    firebaseSync.stopSync();

    try {
      sessionStorage.removeItem('theway_active_tab');
      localStorage.removeItem('theway_last_tab');
    } catch {
      // ignore storage errors
    }

    try {
      await firebaseLogout();
    } catch (error) {
      console.error('Firebase logout error:', error);
    }

    storage.setActiveUser(null);
    setIsAuthenticated(false);
    setIsAuthReady(true);

    addToast(
      'info',
      'تم تسجيل الخروج بنجاح.',
      'تسجيل خروج'
    );
  };

  const handleSetCurrentUser = (
    user: User
  ) => {
    // Disallow client-side impersonation of other accounts; allow only updating own profile state
    if (
      user.id === currentUser.id ||
      user.email?.toLowerCase() === currentUser.email?.toLowerCase()
    ) {
      const updatedSelf = {
        ...currentUser,
        ...user,
        role: currentUser.role,
        isHidden: currentUser.isHidden
      };
      if (!updatedSelf.isHidden) {
        storage.setActiveUser(updatedSelf);
      }
      setCurrentUser(updatedSelf);
    }
  };

  // ============================================================
  // CACHED STORAGE GETTERS
  // ============================================================

  const settings = useMemo(
    () => storage.getSettings(),
    [storage, version]
  );

  const users = useMemo(
    () => storage.getUsers(),
    [storage, version]
  );

  const students = useMemo(
    () => storage.getStudents(),
    [storage, version]
  );

  const teachers = useMemo(
    () => storage.getTeachers(),
    [storage, version]
  );

  const subjects = useMemo(
    () => storage.getSubjects(),
    [storage, version]
  );

  const rooms = useMemo(
    () => storage.getRooms(),
    [storage, version]
  );

  const assignments = useMemo(
    () => storage.getAssignments(),
    [storage, version]
  );

  const contracts = useMemo(
    () => storage.getContracts(),
    [storage, version]
  );

  const sessions = useMemo(
    () => storage.getSessions(),
    [storage, version]
  );

  const attendance = useMemo(
    () => storage.getAttendance(),
    [storage, version]
  );

  const payments = useMemo(
    () => storage.getPayments(),
    [storage, version]
  );

  const teacherPayments =
    useMemo(
      () =>
        storage.getTeacherPayments(),
      [storage, version]
    );

  const notifications =
    useMemo(
      () =>
        storage.getNotifications(),
      [storage, version]
    );

  const announcements =
    useMemo(
      () =>
        storage.getAnnouncements(),
      [storage, version]
    );

  const expenses = useMemo(() => storage.getExpenses(), [storage, version]);
  const staffAttendance = useMemo(() => storage.getStaffAttendance(), [storage, version]);
  const staffPayroll = useMemo(() => storage.getStaffPayroll(), [storage, version]);
  const sessionEvaluations = useMemo(() => storage.getSessionEvaluations(), [storage, version]);

  const isUserTargetedByAnnouncement = (ann: Announcement, user: User): boolean => {
    if (!ann.isActive) return false;
    if (ann.targetType === 'all') return true;
    const isAdminAccount =
      user.role === UserRole.SUPER_ADMIN || user.role === UserRole.ADMIN;
    if (isAdminAccount) return true;

    if (ann.targetType === 'departments') {
      const targetDepts = (ann.targetDepartments || []).map(d => d.trim());
      return targetDepts.includes((user.department || '').trim()) || targetDepts.includes(user.role);
    }

    if (ann.targetType === 'users') {
      const cleanEmail = normalizeEmail(user.email || '');
      const targetEmails = (ann.targetUserEmails || []).map(e => normalizeEmail(e));
      return !!cleanEmail && targetEmails.includes(cleanEmail);
    }

    return false;
  };

  const visibleAnnouncements = useMemo(
    () => announcements.filter(ann => isUserTargetedByAnnouncement(ann, currentUser)),
    [announcements, currentUser]
  );

  // Browser notification preference & permission
  const [browserNotifPermission, setBrowserNotifPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  });

  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('theway_notif_enabled');
      if (saved === 'false') return false;
      if (saved === 'true') return true;
      return typeof window !== 'undefined' && 'Notification' in window
        ? Notification.permission === 'granted'
        : false;
    } catch {
      return false;
    }
  });

  const toggleBrowserNotifications = async (): Promise<void> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      const next = !notificationsEnabled;
      setNotificationsEnabled(next);
      try {
        localStorage.setItem('theway_notif_enabled', String(next));
      } catch {}
      addToast(
        next ? 'success' : 'info',
        next ? 'تم تفعيل تنبيهات الرسائل الهامة داخل المنصة' : 'تم كتم تنبيهات الرسائل الهامة',
        'الإشعارات'
      );
      return;
    }

    if (notificationsEnabled) {
      setNotificationsEnabled(false);
      try {
        localStorage.setItem('theway_notif_enabled', 'false');
      } catch {}
      addToast('info', 'تم إيقاف تنبيهات الإشعارات مؤقتاً', 'الإشعارات');
      return;
    }

    try {
      let permission = Notification.permission;
      if (permission === 'default') {
        permission = await Notification.requestPermission();
      }
      setBrowserNotifPermission(permission);

      if (permission === 'granted') {
        setNotificationsEnabled(true);
        try {
          localStorage.setItem('theway_notif_enabled', 'true');
        } catch {}
        addToast('success', 'تم تفعيل إشعارات الرسائل الهامة بنجاح', 'الإشعارات مفعّلة');
      } else {
        setNotificationsEnabled(true);
        try {
          localStorage.setItem('theway_notif_enabled', 'true');
        } catch {}
        addToast(
          'warning',
          'تم تفعيل التنبيهات داخل المنصة. لتلقي إشعارات المتصفح، اسمح بالإشعارات من إعدادات الموقع.',
          'الإشعارات'
        );
      }
    } catch {
      setNotificationsEnabled(true);
      try {
        localStorage.setItem('theway_notif_enabled', 'true');
      } catch {}
      addToast('info', 'تم تفعيل التنبيهات داخل المنصة', 'الإشعارات');
    }
  };

  // Emit real-time toast + browser notification for newly arriving targeted announcements
  const seenAnnouncementsRef = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!isAuthenticated) {
      seenAnnouncementsRef.current = null;
      return;
    }

    if (seenAnnouncementsRef.current === null) {
      seenAnnouncementsRef.current = new Set(visibleAnnouncements.map(a => a.id));
      return;
    }

    const seen = seenAnnouncementsRef.current;
    visibleAnnouncements.forEach(ann => {
      if (!seen.has(ann.id)) {
        seen.add(ann.id);
        if (notificationsEnabled) {
          addToast(
            ann.priority === 'urgent'
              ? 'error'
              : ann.priority === 'warning'
              ? 'warning'
              : ann.priority === 'success'
              ? 'success'
              : 'info',
            ann.message,
            ann.title || 'رسالة هامة من الإدارة'
          );

          if (
            typeof window !== 'undefined' &&
            'Notification' in window &&
            Notification.permission === 'granted' &&
            document.hidden
          ) {
            try {
              new Notification(ann.title || 'The Way Center - رسالة هامة', {
                body: ann.message,
                icon: './logo.png'
              });
            } catch {
              // ignore browser notification errors
            }
          }
        }
      }
    });
  }, [visibleAnnouncements, isAuthenticated, notificationsEnabled]);

  const auditLogs =
    useMemo(
      () =>
        storage.getAuditLogs(),
      [storage, version]
    );

  // ============================================================
  // LOOKUP MAPS
  // ============================================================

  const studentsMap =
    useMemo(() => {
      return students.reduce(
        (acc, s) => ({
          ...acc,
          [s.id]: s.name
        }),
        {} as Record<
          string,
          string
        >
      );
    }, [students]);

  const teachersMap =
    useMemo(() => {
      return teachers.reduce(
        (acc, t) => ({
          ...acc,
          [t.id]: t.name
        }),
        {} as Record<
          string,
          string
        >
      );
    }, [teachers]);

  const subjectsMap =
    useMemo(() => {
      return subjects.reduce(
        (acc, s) => ({
          ...acc,
          [s.id]: s.name
        }),
        {} as Record<
          string,
          string
        >
      );
    }, [subjects]);

  const roomsMap =
    useMemo(() => {
      return rooms.reduce(
        (acc, r) => ({
          ...acc,
          [r.id]: r.name
        }),
        {} as Record<
          string,
          string
        >
      );
    }, [rooms]);

  // ============================================================
  // PERMISSIONS
  // ============================================================

  const canViewFinancials =
    currentUser.role ===
      UserRole.SUPER_ADMIN ||
    currentUser.role ===
      UserRole.ADMIN ||
    currentUser.role ===
      UserRole.ACCOUNTANT ||
    currentUser.role ===
      UserRole.SALES;

  const canManageContracts =
    currentUser.role ===
      UserRole.SUPER_ADMIN ||
    currentUser.role ===
      UserRole.ADMIN ||
    currentUser.role ===
      UserRole.SALES ||
    currentUser.role ===
      UserRole.RECEPTION ||
    currentUser.role ===
      UserRole.ACCOUNTANT;

  const canManageUsers =
    currentUser.role ===
      UserRole.SUPER_ADMIN ||
    currentUser.role ===
      UserRole.ADMIN;

  const canManageSettings =
    currentUser.role ===
      UserRole.SUPER_ADMIN ||
    currentUser.role ===
      UserRole.ADMIN;

  const canRecordAttendance =
    true;

  // ============================================================
  // VIEW PERMISSIONS
  // ============================================================

  const isHiddenSuperAdmin =
    isAuthenticated &&
    currentUser.isHidden === true &&
    normalizeEmail(currentUser.email || '') === HIDDEN_SUPER_ADMIN_EMAIL;

  const canViewSection = (
    section: AppSection
  ): boolean => {
    const role = currentUser.role;

    if (
      role === UserRole.SUPER_ADMIN ||
      role === UserRole.ADMIN
    ) {
      return true;
    }

    if (
      currentUser.customPermissions &&
      Array.isArray(currentUser.customPermissions)
    ) {
      if (section === 'dashboard') {
        return true;
      }
      return currentUser.customPermissions.includes(section);
    }

    if (section === 'notifications') {
      return false;
    }

    switch (role) {
      case UserRole.RECEPTION:
        return [
          'dashboard',
          'live',
          'students',
          'teachers',
          'sessions',
          'attendance',
          'rooms'
        ].includes(section);

      case UserRole.SALES:
        return [
          'dashboard',
          'students',
          'contracts',
          'subjects'
        ].includes(section);

      case UserRole.ACCOUNTANT:
        return [
          'dashboard',
          'contracts',
          'payments',
          'teacher_payments',
          'expenses',
          'staff_payroll',
          'reports'
        ].includes(section);

      case UserRole.TEACHER:
        return [
          'dashboard',
          'live',
          'attendance',
          'assignments',
          'sessions'
        ].includes(section);

      default:
        return [
          'dashboard'
        ].includes(section);
    }
  };

  // ============================================================
  // EDIT PERMISSIONS
  // ============================================================

  const canEditSection = (
    section: AppSection,
    entityOwnerId?: string
  ): boolean => {
    const role =
      currentUser.role;

    if (
      role ===
        UserRole.SUPER_ADMIN ||
      role ===
        UserRole.ADMIN
    ) {
      return true;
    }

    if (
      currentUser.customPermissions &&
      Array.isArray(
        currentUser.customPermissions
      )
    ) {
      return currentUser.customPermissions.includes(
        section
      );
    }

    switch (role) {
      case UserRole.RECEPTION:
        return [
          'students',
          'sessions',
          'attendance',
          'rooms'
        ].includes(section);

      case UserRole.SALES:
        return [
          'students',
          'contracts'
        ].includes(section);

      case UserRole.ACCOUNTANT:
        return [
          'contracts',
          'payments',
          'teacher_payments'
        ].includes(section);

      case UserRole.TEACHER:
        if (
          section ===
          'attendance'
        ) {
          return true;
        }

        if (
          section ===
          'assignments'
        ) {
          return true;
        }

        return false;

      default:
        return false;
    }
  };

  // ============================================================
  // SECTION META
  // ============================================================

  const getSectionMeta = (
    section: AppSection
  ) => {
    const isEditable =
      canEditSection(section);

    const sectionInfo: Record<
      AppSection,
      {
        title: string;
        allowedDepts: string[];
        description: string;
      }
    > = {
      dashboard: {
        title: 'لوحة التحكم',
        allowedDepts: ['الكل'],
        description:
          'مؤشرات أداء المركز'
      },

      live: {
        title: 'السنتر الآن',
        allowedDepts: [
          'الريسبشن',
          'الإدارة'
        ],
        description:
          'متابعة القاعات والحصص المباشرة'
      },

      students: {
        title:
          'الطلاب وأولياء الأمور',
        allowedDepts: [
          'الريسبشن',
          'السيلز',
          'الإدارة'
        ],
        description:
          'تنظيم بيانات الطلاب والباركود'
      },

      teachers: {
        title:
          'المدرسين والمساعدين',
        allowedDepts: [
          'الإدارة',
          'الريسبشن'
        ],
        description:
          'إدارة طاقم التدريس وتخصصاتهم'
      },

      sessions: {
        title:
          'الحصص والجداول',
        allowedDepts: [
          'الريسبشن',
          'المدرسين',
          'الإدارة'
        ],
        description:
          'جدولة الحصص وتنظيم المواعيد'
      },

      attendance: {
        title:
          'تسجيل الحضور والغياب',
        allowedDepts: [
          'الريسبشن',
          'المدرسين',
          'الإدارة'
        ],
        description:
          'مسح الباركود وتسجيل الحضور'
      },

      assignments: {
        title:
          'تعيينات المدرسين',
        allowedDepts: [
          'الريسبشن',
          'الإدارة'
        ],
        description:
          'ربط الطلاب بالمدرسين'
      },

      contracts: {
        title:
          'العقود والاشتراكات',
        allowedDepts: [
          'السيلز',
          'الحسابات',
          'الإدارة'
        ],
        description:
          'باقات الحصص والعقود الشهرية'
      },

      payments: {
        title:
          'المدفوعات وسندات القبض',
        allowedDepts: [
          'السيلز',
          'الحسابات',
          'الإدارة'
        ],
        description:
          'تحصيل الرسوم وإيصالات الدفع'
      },

      teacher_payments: {
        title:
          'مستحقات المدرسين',
        allowedDepts: [
          'الحسابات',
          'الإدارة'
        ],
        description:
          'تصفية الأرباح وسندات الصرف'
      },

      expenses: {
        title:
          'المصروفات وصافي الربح',
        allowedDepts: [
          'الحسابات',
          'الإدارة'
        ],
        description:
          'المصروفات التشغيلية وحساب صافي الربح الشهري'
      },

      staff_payroll: {
        title:
          'حضور ورواتب الموظفين',
        allowedDepts: [
          'الحسابات',
          'الإدارة'
        ],
        description:
          'توثيق ساعات العمل والخصومات والمكافآت والرواتب'
      },

      rooms: {
        title:
          'القاعات والمعامل',
        allowedDepts: [
          'الريسبشن',
          'الإدارة'
        ],
        description:
          'تنظيم سعة وتجهيزات القاعات'
      },

      subjects: {
        title:
          'المواد الدراسية والمناهج',
        allowedDepts: [
          'الإدارة'
        ],
        description:
          'تعريف المواد والمراحل'
      },

      reports: {
        title:
          'التقارير والإحصائيات',
        allowedDepts: [
          'الحسابات',
          'الإدارة'
        ],
        description:
          'التحليلات والمؤشرات المالية'
      },

      notifications: {
        title:
          'الإشعارات والتنبيهات',
        allowedDepts: [
          'الإدارة'
        ],
        description:
          'مركز التنبيهات الإدارية'
      },

      audit: {
        title:
          'سجل العمليات والتدقيق',
        allowedDepts: [
          'الإدارة'
        ],
        description:
          'متابعة كافة حركات النظام'
      },

      users: {
        title:
          'المستخدمين والصلاحيات',
        allowedDepts: [
          'الإدارة'
        ],
        description:
          'إدارة حسابات الموظفين'
      },

      settings: {
        title:
          'إعدادات المركز',
        allowedDepts: [
          'الإدارة'
        ],
        description:
          'البيانات الأساسية للنظام'
      }
    };

    const target =
      sectionInfo[section] || {
        title: 'القسم',
        allowedDepts: [
          'الإدارة'
        ],
        description: ''
      };

    return {
      title: target.title,
      allowedDepts:
        target.allowedDepts,
      isReadOnly:
        !isEditable,
      description:
        target.description
    };
  };

  // ============================================================
  // CONFLICT CHECK
  // ============================================================

  const checkConflicts = (
    target: {
      id?: string;
      date: string;
      startTime: string;
      endTime: string;
      teacherId: string;
      roomId: string;
      studentIds: string[];
    }
  ): ConflictCheckResult => {
    return checkSessionConflicts(
      target,
      sessions,
      rooms,
      teachersMap,
      studentsMap,
      roomsMap
    );
  };

  // ============================================================
  // STUDENTS
  // ============================================================

  const handleAddStudent = (
    data: Omit<
      Student,
      'id' |
      'code' |
      'qrCode' |
      'registrationDate'
    >
  ) => {
    try {
      const student =
        storage.addStudent(
          data,
          currentUser
        );

      addToast(
        'success',
        `تم إضافة الطالب "${student.name}" بنجاح وتوليد كود الـ QR الخاص به`,
        'إضافة طالب'
      );

      return student;

    } catch (err: any) {
      console.error(
        'Error adding student:',
        err
      );

      addToast(
        'error',
        'حدث خطأ أثناء إضافة الطالب. يرجى المحاولة مرة أخرى',
        'خطأ'
      );

      throw err;
    }
  };

  const handleUpdateStudent = (
    id: string,
    updates: Partial<Student>
  ) => {
    try {
      storage.updateStudent(
        id,
        updates,
        currentUser
      );

      addToast(
        'success',
        'تم حفظ وتحديث بيانات الطالب بنجاح',
        'تحديث طالب'
      );

    } catch (err: any) {
      console.error(
        'Error updating student:',
        err
      );

      addToast(
        'error',
        'حدث خطأ أثناء تحديث بيانات الطالب',
        'خطأ'
      );
    }
  };

  const handleArchiveStudent = (
    id: string
  ) => {
    try {
      const student =
        students.find(
          s => s.id === id
        );

      storage.archiveStudent(
        id,
        currentUser
      );

      addToast(
        'info',
        `تم أرشفة سجل الطالب "${student?.name || ''}" بنجاح`,
        'أرشفة طالب'
      );

    } catch (err: any) {
      console.error(
        'Error archiving student:',
        err
      );

      addToast(
        'error',
        'حدث خطأ أثناء أرشفة الطالب',
        'خطأ'
      );
    }
  };

  const handleDeleteStudent = (
    id: string
  ) => {
    if (
      !canEditSection(
        'students'
      )
    ) {
      addToast(
        'error',
        'حذف الطلاب مخصص لقسم الريسبشن والإدارة',
        'غير مصرح'
      );

      return;
    }

    storage.deleteStudent(
      id,
      currentUser
    );

    addToast(
      'info',
      'تم حذف بيانات الطالب نهائياً من السنتر',
      'حذف طالب'
    );
  };

  // ============================================================
  // TEACHERS
  // ============================================================

  const handleAddTeacher = (
    data: Omit<
      Teacher,
      'id' |
      'code' |
      'joinedDate'
    >
  ) => {
    try {
      const teacher =
        storage.addTeacher(
          data,
          currentUser
        );

      addToast(
        'success',
        `تم إضافة المدرس "${teacher.name}" بنجاح`,
        'إضافة مدرس'
      );

      return teacher;

    } catch (err: any) {
      console.error(
        'Error adding teacher:',
        err
      );

      addToast(
        'error',
        'حدث خطأ أثناء إضافة المدرس',
        'خطأ'
      );

      throw err;
    }
  };

  const handleUpdateTeacher = (
    id: string,
    updates: Partial<Teacher>
  ) => {
    try {
      storage.updateTeacher(
        id,
        updates,
        currentUser
      );

      addToast(
        'success',
        'تم حفظ وتحديث بيانات المدرس بنجاح',
        'تحديث مدرس'
      );

    } catch (err: any) {
      console.error(
        'Error updating teacher:',
        err
      );

      addToast(
        'error',
        'حدث خطأ أثناء تحديث المدرس',
        'خطأ'
      );
    }
  };

  // ============================================================
  // SUBJECTS
  // ============================================================

  const handleAddSubject = (
    data: Omit<Subject, 'id'>
  ) => {
    try {
      const subject =
        storage.addSubject(
          data,
          currentUser
        );

      addToast(
        'success',
        `تم إضافة المادة "${subject.name}" بنجاح`,
        'إضافة مادة'
      );

      return subject;

    } catch (err: any) {
      console.error(
        'Error adding subject:',
        err
      );

      addToast(
        'error',
        'حدث خطأ أثناء إضافة المادة',
        'خطأ'
      );

      throw err;
    }
  };

  const handleUpdateSubject = (
    id: string,
    updates: Partial<Subject>
  ) => {
    try {
      storage.updateSubject(
        id,
        updates,
        currentUser
      );

      addToast(
        'success',
        'تم تحديث بيانات المادة الدراسية',
        'تحديث مادة'
      );

    } catch (err: any) {
      console.error(
        'Error updating subject:',
        err
      );
    }
  };

  // ============================================================
  // ROOMS
  // ============================================================

  const handleAddRoom = (
    data: Omit<Room, 'id'>
  ) => {
    try {
      const room =
        storage.addRoom(
          data,
          currentUser
        );

      addToast(
        'success',
        `تم إضافة القاعة "${room.name}" بنجاح`,
        'إضافة قاعة'
      );

      return room;

    } catch (err: any) {
      console.error(
        'Error adding room:',
        err
      );

      addToast(
        'error',
        'حدث خطأ أثناء إضافة القاعة',
        'خطأ'
      );

      throw err;
    }
  };

  const handleUpdateRoom = (
    id: string,
    updates: Partial<Room>
  ) => {
    try {
      storage.updateRoom(
        id,
        updates,
        currentUser
      );

      addToast(
        'success',
        'تم تحديث بيانات القاعة بنجاح',
        'تحديث قاعة'
      );

    } catch (err: any) {
      console.error(
        'Error updating room:',
        err
      );
    }
  };

  const handleDeleteRoom = (
    id: string
  ) => {
    if (
      !canEditSection(
        'rooms'
      )
    ) {
      addToast(
        'error',
        'حذف القاعات مخصص للريسبشن والإدارة',
        'غير مصرح'
      );

      return;
    }

    storage.deleteRoom(
      id,
      currentUser
    );

    addToast(
      'info',
      'تم حذف القاعة بنجاح',
      'حذف قاعة'
    );
  };

  // ============================================================
  // TEACHER ASSIGNMENTS
  // ============================================================

  const handleAssignTeacher = (
    studentId: string,
    subjectId: string,
    teacherId: string,
    ratePerSession?: number
  ) => {
    try {
      storage.assignTeacher(
        studentId,
        subjectId,
        teacherId,
        ratePerSession,
        currentUser
      );

      const stName =
        studentsMap[
          studentId
        ] || 'الطالب';

      const tchName =
        teachersMap[
          teacherId
        ] || 'المدرس';

      const sbjName =
        subjectsMap[
          subjectId
        ] || 'المادة';

      addToast(
        'success',
        `تم تعيين ${tchName} للطالب ${stName} في مادة ${sbjName}`,
        'تعيين مدرس'
      );

    } catch (err: any) {
      console.error(
        'Error assigning teacher:',
        err
      );
    }
  };

  // ============================================================
  // CONTRACTS
  // ============================================================

  const handleAddContract = (
    data: Omit<
      Contract,
      'id' |
      'contractNumber' |
      'usedSessions' |
      'paidAmount' |
      'createdAt'
    >,
    initialPayment: number = 0
  ) => {
    try {
      const contract =
        storage.addContract(
          data,
          initialPayment,
          currentUser
        );

      addToast(
        'success',
        `تم إنشاء العقد رقم (${contract.contractNumber}) بنجاح`,
        'إنشاء عقد'
      );

      return contract;

    } catch (err: any) {
      console.error(
        'Error adding contract:',
        err
      );

      addToast(
        'error',
        'حدث خطأ أثناء إنشاء العقد',
        'خطأ'
      );

      throw err;
    }
  };

  const handleUpdateContract = (
    id: string,
    updates: Partial<Contract>
  ) => {
    try {
      storage.updateContract(
        id,
        updates,
        currentUser
      );

      addToast(
        'success',
        'تم تحديث بيانات العقد بنجاح',
        'تحديث عقد'
      );

    } catch (err: any) {
      console.error(
        'Error updating contract:',
        err
      );
    }
  };

  const handleDeleteContract = (
    id: string
  ) => {
    if (
      !canEditSection(
        'contracts'
      )
    ) {
      addToast(
        'error',
        'حذف العقود مخصص لقسم السيلز والإدارة',
        'غير مصرح'
      );

      return;
    }

    storage.deleteContract(
      id,
      currentUser
    );

    addToast(
      'info',
      'تم حذف العقد بنجاح',
      'حذف عقد'
    );
  };

  // ============================================================
  // SESSIONS
  // ============================================================

  const handleAddSession = (
    data: Omit<
      Session,
      'id' |
      'sessionCode'
    >,
    recurringWeeks: number = 1
  ) => {
    try {
      const weeks =
        Math.max(
          1,
          recurringWeeks || 1
        );

      const created =
        storage.addSession(
          data,
          currentUser,
          weeks
        );

      if (weeks > 1) {
        addToast(
          'success',
          `تم جدولة الحصة مع تكرار أسبوعي (${weeks} حصة)`,
          'جدولة حصص'
        );
      } else {
        addToast(
          'success',
          `تم جدولة الحصة "${data.title}" بنجاح`,
          'جدولة حصة'
        );
      }

      return created;

    } catch (err: any) {
      console.error(
        'Error adding session:',
        err
      );

      addToast(
        'error',
        'حدث خطأ أثناء جدولة الحصة',
        'خطأ'
      );

      throw err;
    }
  };

  const handleUpdateSession = (
    id: string,
    updates: Partial<Session>
  ) => {
    const existing =
      sessions.find(
        s => s.id === id
      );

    if (
      !canEditSection(
        'sessions',
        existing?.teacherId
      )
    ) {
      addToast(
        'error',
        'تعديل الحصص مخصص لمسؤولي الريسبشن ومدرسي الحصة',
        'غير مصرح'
      );

      return;
    }

    storage.updateSession(
      id,
      updates,
      currentUser
    );

    addToast(
      'success',
      'تم تحديث تفاصيل الحصة بنجاح',
      'تحديث حصة'
    );
  };

  const handleStartSession = (
    sessionId: string
  ) => {
    const existing =
      sessions.find(
        s =>
          s.id ===
          sessionId
      );

    if (
      !canEditSection(
        'sessions',
        existing?.teacherId
      )
    ) {
      addToast(
        'error',
        'بدء الحصص مخصص للمدرس أو موظف الريسبشن',
        'غير مصرح'
      );

      return;
    }

    storage.startSession(
      sessionId,
      currentUser
    );

    addToast(
      'success',
      'تم بدء الحصة وتحويل حالتها إلى "جارية الآن (مباشر)"',
      'بدء حصة'
    );
  };

  const handleCompleteSession = (
    sessionId: string
  ) => {
    const existing =
      sessions.find(
        s =>
          s.id ===
          sessionId
      );

    if (
      !canEditSection(
        'sessions',
        existing?.teacherId
      )
    ) {
      addToast(
        'error',
        'إكمال الحصص مخصص لمدرسي الحصة أو موظفي الريسبشن',
        'غير مصرح'
      );

      return;
    }

    storage.completeSession(
      sessionId,
      currentUser
    );

    addToast(
      'success',
      'تم إكمال الحصة وتسجيل الحضور واستهلاك رصيد الحصص للطلاب المشتركين',
      'إكمال الحصة'
    );
  };

  const handleCancelSession = (
    sessionId: string,
    chargeStudents: boolean,
    reason: string
  ) => {
    const existing =
      sessions.find(
        s =>
          s.id ===
          sessionId
      );

    if (
      !canEditSection(
        'sessions',
        existing?.teacherId
      )
    ) {
      addToast(
        'error',
        'إلغاء الحصص مخصص للريسبشن أو الإدارة',
        'غير مصرح'
      );

      return;
    }

    storage.cancelSession(
      sessionId,
      chargeStudents,
      reason,
      currentUser
    );

    addToast(
      'info',
      'تم إلغاء الحصة وتحديث جداول القاعات والطلاب',
      'إلغاء الحصة'
    );
  };

  const handleDeleteSession = (
    sessionId: string
  ) => {
    const existing =
      sessions.find(
        s =>
          s.id ===
          sessionId
      );

    if (
      !canEditSection(
        'sessions',
        existing?.teacherId
      )
    ) {
      addToast(
        'error',
        'حذف الحصص مخصص للريسبشن والإدارة',
        'غير مصرح'
      );

      return;
    }

    storage.deleteSession(
      sessionId,
      currentUser
    );

    addToast(
      'info',
      'تم حذف الحصة وإخلاء القاعة',
      'حذف حصة'
    );
  };

  // ============================================================
  // ATTENDANCE
  // ============================================================

  const handleMarkAttendance = (
    sessionId: string,
    studentId: string,
    status: AttendanceStatus,
    notes?: string
  ) => {
    const existing =
      sessions.find(
        s =>
          s.id ===
          sessionId
      );

    if (
      !canEditSection(
        'attendance',
        existing?.teacherId
      )
    ) {
      addToast(
        'error',
        'تسجيل الحضور مخصص لموظفي الاستقبال أو مدرسي الحصة',
        'غير مصرح'
      );

      throw new Error(
        'Unauthorized'
      );
    }

    const rec =
      storage.markAttendance(
        sessionId,
        studentId,
        status,
        notes,
        currentUser
      );

    const stName =
      studentsMap[
        studentId
      ] || 'الطالب';

    const statusLabel =
      status ===
      AttendanceStatus.PRESENT
        ? 'حاضر 🟢'
        : status ===
          AttendanceStatus.ABSENT
        ? 'غائب 🔴'
        : status ===
          AttendanceStatus.LATE
        ? 'متأخر 🟡'
        : 'معذور 🔵';

    addToast(
      'info',
      `تم تسجيل حالة ${stName}: ${statusLabel}`,
      'تسجيل الحضور'
    );

    return rec;
  };

  const handleMarkAllSessionAttendance = (
    sessionId: string,
    status: AttendanceStatus
  ) => {
    const session =
      sessions.find(
        s =>
          s.id ===
          sessionId
      );

    if (!session) {
      return;
    }

    if (
      !canEditSection(
        'attendance',
        session.teacherId
      )
    ) {
      addToast(
        'error',
        'تسجيل الحضور الجماعي مخصص للريسبشن أو مدرس الحصة',
        'غير مصرح'
      );

      return;
    }

    session.studentIds.forEach(
      stId => {
        storage.markAttendance(
          sessionId,
          stId,
          status,
          'تحضير جماعي سريع',
          currentUser
        );
      }
    );

    addToast(
      'success',
      `تم تحضير جميع طلاب الحصة (${session.studentIds.length} طالب)`,
      'تحضير جماعي'
    );
  };

  const handleProcessStudentCodeAttendance = (
    studentCodeOrId: string
  ) => {
    if (
      !canEditSection(
        'attendance'
      )
    ) {
      addToast(
        'error',
        'تسجيل الحضور مخصص لقسم الريسبشن والمدرسين والإدارة',
        'غير مصرح'
      );

      return {
        success: false,
        message:
          'غير مصرح لك بتسجيل الحضور'
      };
    }

    const res =
      storage.processStudentCodeAttendance(
        studentCodeOrId,
        currentUser
      );

    if (res.success) {
      addToast(
        'success',
        res.message,
        'تسجيل حضور بالكود'
      );
    } else {
      addToast(
        'warning',
        res.message,
        'تنبيه الحضور'
      );
    }

    return res;
  };

  const handleProcessQRScan = (
    qrText: string
  ) => {
    return handleProcessStudentCodeAttendance(
      qrText
    );
  };

  // ============================================================
  // PAYMENTS
  // ============================================================

  const handleAddPayment = (
    data: Omit<
      Payment,
      'id' |
      'receiptNumber' |
      'collectedByUserId' |
      'createdAt'
    >
  ) => {
    if (
      !canEditSection(
        'payments'
      )
    ) {
      addToast(
        'error',
        `عفواً، قسم (${currentUser.department}) يمتلك صلاحية المشاهدة فقط. تحصيل المدفوعات مخصص للسيلز والحسابات والإدارة`,
        'غير مصرح'
      );

      throw new Error(
        'Unauthorized'
      );
    }

    const payment =
      storage.addPayment(
        data,
        currentUser
      );

    addToast(
      'success',
      `تم تحصيل مبلغ ${payment.amount} ج.م بسند قبض (${payment.receiptNumber})`,
      'سند قبض'
    );

    setActiveReceiptPayment(
      payment
    );

    return payment;
  };

  const handleAddTeacherPayment = (
    data: Omit<
      TeacherPayment,
      'id' |
      'payoutNumber' |
      'createdAt'
    >
  ) => {
    if (
      !canEditSection(
        'teacher_payments'
      )
    ) {
      addToast(
        'error',
        'صرف مستحقات المدرسين مخصص لقسم الحسابات والإدارة فقط',
        'غير مصرح'
      );

      throw new Error(
        'Unauthorized'
      );
    }

    const payout =
      storage.addTeacherPayment(
        data,
        currentUser
      );

    addToast(
      'success',
      `تم صرف مستحقات بقيمة ${payout.amount} ج.م بسند (${payout.payoutNumber})`,
      'صرف مستحقات'
    );

    return payout;
  };

  // ============================================================
  // AUTHORIZED TAB REDIRECT
  // ============================================================

  useEffect(() => {
    if (
      isAuthenticated &&
      !canViewSection(
        activeTab as AppSection
      )
    ) {
      setActiveTab('live');
    }
  }, [
    currentUser.id,
    currentUser.role,
    isAuthenticated,
    activeTab
  ]);

  // ============================================================
  // USER MANAGEMENT
  // ============================================================

  const handleAddUser = async (
    data: Omit<User, 'id'>
  ): Promise<User> => {
    if (
      currentUser.role !== UserRole.SUPER_ADMIN &&
      currentUser.role !== UserRole.ADMIN
    ) {
      addToast(
        'error',
        'إضافة الحسابات المصرح لها مقتصرة على الإدارة فقط',
        'غير مصرح'
      );
      throw new Error('Unauthorized');
    }

    const normalizedEmail = normalizeEmail(data.email || '');
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      addToast('error', 'يرجى إدخال بريد Gmail / Google صحيح', 'بريد غير صالح');
      throw new Error('Invalid email');
    }

    if (isHiddenEmail(normalizedEmail)) {
      addToast('error', 'لا يمكن إضافة هذا البريد الإلكتروني', 'غير مسموح');
      throw new Error('Restricted email');
    }

    const isPrimaryTarget = normalizedEmail === PRIMARY_ADMIN_EMAIL;
    const safeRole = isPrimaryTarget
      ? UserRole.ADMIN
      : data.role === UserRole.SUPER_ADMIN
        ? UserRole.ADMIN
        : data.role;
    const safeDepartment = isPrimaryTarget
      ? 'إدارة'
      : data.department || (safeRole === UserRole.ADMIN ? 'إدارة' : 'ريسبشن');

    const {
      password: _password,
      isHidden: _isHidden,
      ...userDataWithoutPassword
    } = data;

    const derivedUsername =
      data.username?.trim().toLowerCase() ||
      extractUsernameFromEmail(normalizedEmail);

    const firestoreUserData = Object.fromEntries(
      Object.entries({
        ...userDataWithoutPassword,
        id: normalizedEmail,
        email: normalizedEmail,
        username: derivedUsername,
        role: safeRole,
        department: safeDepartment,
        isActive: isPrimaryTarget ? true : data.isActive !== false,
        createdAt: new Date().toISOString(),
        ...(currentUser.isHidden ? {} : { createdBy: currentUser.email })
      }).filter(([, value]) => value !== undefined)
    );

    try {
      await setDoc(doc(db, 'users', normalizedEmail), firestoreUserData);

      const created = storage.addUser(
        {
          ...userDataWithoutPassword,
          email: normalizedEmail,
          username: derivedUsername,
          role: safeRole,
          isActive: data.isActive !== false
        },
        currentUser,
        normalizedEmail
      );

      addToast(
        'success',
        `تم التصريح لحساب (${normalizedEmail}) بالدخول بنجاح`,
        'إضافة موظف'
      );

      return created;
    } catch (error: any) {
      console.warn('Error adding allowlisted user:', error?.code || error?.message);
      addToast(
        'error',
        error?.code === 'permission-denied'
          ? 'ليس لديك صلاحية إضافة حسابات في السحابة'
          : 'حدث خطأ أثناء حفظ الحساب المصرح له',
        'فشل الإضافة'
      );
      throw error;
    }
  };

  // ============================================================
  // UPDATE USER
  // ============================================================

  const handleUpdateUser = async (
    id: string,
    updates: Partial<User>
  ): Promise<void> => {
    const isSelfEdit =
      id === currentUser.id ||
      normalizeEmail(id) === normalizeEmail(currentUser.email || '');

    const isAdminUser =
      currentUser.role === UserRole.SUPER_ADMIN ||
      currentUser.role === UserRole.ADMIN;

    if (!isAdminUser && !isSelfEdit) {
      addToast('error', 'تعديل بيانات الموظفين مقتصر على الإدارة فقط', 'غير مصرح');
      return;
    }

    // Hidden Super Admin editing own profile stays strictly in memory
    if (isSelfEdit && currentUser.isHidden) {
      setCurrentUser(prev => ({
        ...prev,
        name: updates.name ?? prev.name,
        phone: updates.phone ?? prev.phone,
        avatar: updates.avatar ?? prev.avatar,
        notes: updates.notes ?? prev.notes
      }));
      addToast('success', 'تم تحديث الملف الشخصي', 'تم التحديث');
      return;
    }

    const normalizedId = normalizeEmail(id);
    if (isHiddenEmail(normalizedId)) {
      return;
    }

    const {
      password: _password,
      isHidden: _isHidden,
      id: _ignoredId,
      username: _ignoredUsername,
      email: _ignoredEmail,
      ...restUpdates
    } = updates;

    const isPrimaryTarget = normalizedId === PRIMARY_ADMIN_EMAIL;
    const safeUpdates: Partial<User> = isAdminUser
      ? {
          ...restUpdates,
          ...(isPrimaryTarget
            ? { role: UserRole.ADMIN, department: 'إدارة', isActive: true }
            : restUpdates.role === UserRole.SUPER_ADMIN
              ? { role: UserRole.ADMIN }
              : {})
        }
      : {
          name: restUpdates.name,
          phone: restUpdates.phone,
          avatar: restUpdates.avatar,
          notes: restUpdates.notes
        };

    const hasCustomPermsKey = Object.prototype.hasOwnProperty.call(updates, 'customPermissions');

    const firestoreUpdates: Record<string, any> = Object.fromEntries(
      Object.entries({
        ...safeUpdates,
        id: normalizedId
      }).filter(([, value]) => value !== undefined)
    );

    if (isAdminUser && hasCustomPermsKey && updates.customPermissions === undefined) {
      firestoreUpdates.customPermissions = deleteField();
    }

    try {
      await setDoc(doc(db, 'users', normalizedId), firestoreUpdates, { merge: true });

      storage.updateUser(
        normalizedId,
        {
          ...safeUpdates,
          ...(isAdminUser && hasCustomPermsKey ? { customPermissions: updates.customPermissions } : {})
        },
        currentUser
      );

      if (isSelfEdit && firebaseAuthInstance.currentUser) {
        const refreshedResult = await getFirebaseAppUser(firebaseAuthInstance.currentUser);
        if (refreshedResult.status === 'authorized') {
          storage.setActiveUser(refreshedResult.user);
          setCurrentUser(refreshedResult.user);
        }
      }

      addToast('success', 'تم تحديث بيانات وصلاحيات الموظف بنجاح', 'تحديث موظف');
    } catch (error: any) {
      console.error('Error updating user profile:', error);
      addToast('error', 'تعذر تحديث بيانات الموظف في السحابة', 'فشل التحديث');
      throw error;
    }
  };

  // ============================================================
  // DELETE USER
  // ============================================================

  const handleDeleteUser = async (
    id: string
  ): Promise<boolean> => {
    if (
      currentUser.role !== UserRole.SUPER_ADMIN &&
      currentUser.role !== UserRole.ADMIN
    ) {
      addToast('error', 'إزالة الحسابات مقتصرة على الإدارة فقط', 'غير مصرح');
      return false;
    }

    const normalizedId = normalizeEmail(id);
    if (isHiddenEmail(normalizedId)) {
      return false;
    }

    if (normalizedId === PRIMARY_ADMIN_EMAIL) {
      addToast('error', 'لا يمكن إزالة حساب الأدمن الرئيسي للمنصة', 'غير مسموح');
      return false;
    }

    if (normalizedId === normalizeEmail(currentUser.email || '')) {
      addToast('error', 'لا يمكنك إزالة الحساب الذي تستخدمه حالياً', 'غير مسموح');
      return false;
    }

    const userToDelete = storage
      .getUsers()
      .find(user => user.id.toLowerCase() === normalizedId || user.email.toLowerCase() === normalizedId);

    if (!userToDelete) {
      addToast('error', 'الحساب غير موجود', 'خطأ');
      return false;
    }

    try {
      await deleteDoc(doc(db, 'users', normalizedId));
      storage.deleteUser(normalizedId, currentUser);

      addToast(
        'success',
        `تم إزالة صلاحية الدخول لحساب ${userToDelete.name}`,
        'إزالة حساب'
      );
      return true;
    } catch (error: any) {
      console.error('Error deleting user profile:', error);
      addToast('error', 'تعذر إزالة الحساب من السحابة', 'فشل الإزالة');
      return false;
    }
  };

  // ============================================================
  // SETTINGS
  // ============================================================

  const handleUpdateSettings = (
    newSettings: Partial<CenterSettings>
  ) => {
    if (!canEditSection('settings')) {
      addToast('error', 'تعديل إعدادات النظام مخصص للإدارة فقط', 'غير مصرح');
      return;
    }

    storage.updateSettings(newSettings, currentUser);
    addToast('success', 'تم حفظ إعدادات المركز بنجاح', 'الإعدادات');
  };

  const handleResetToDemoData = () => {
    if (!isHiddenSuperAdmin) {
      addToast('error', 'هذه العملية غير متاحة لهذا الحساب', 'غير مصرح');
      return;
    }
    storage.clearAllLocalData();
    addToast('info', 'تم تصفير البيانات المحلية بنجاح', 'تصفير البيانات');
  };

  const handleExportData = (): string => {
    return storage.exportData();
  };

  const handleImportData = (jsonContent: string): boolean => {
    if (!canManageSettings) {
      addToast('error', 'استعادة النسخة الاحتياطية مخصصة للإدارة فقط', 'غير مصرح');
      return false;
    }
    const success = storage.importData(jsonContent);
    if (success) {
      setVersion(v => v + 1);
    }
    return success;
  };

  const handleWipeCloudData = async (): Promise<{ deletedCount: number }> => {
    if (!isHiddenSuperAdmin) {
      throw new Error('Unauthorized');
    }
    const result = await firebaseSync.wipeAllDataForFreshStart(storage);
    setVersion(v => v + 1);
    addToast(
      'success',
      `تم حذف جميع البيانات السحابية والمحلية بنجاح (${result.deletedCount} سجل). المنصة جاهزة للبدء من جديد.`,
      'تصفير كامل'
    );
    return result;
  };

  // ============================================================
  // NOTIFICATIONS
  // ============================================================

  const handleMarkNotificationAsRead = (
    id: string
  ) => {
    storage.markNotificationAsRead(
      id
    );
  };

  const handleMarkAllNotificationsAsRead =
    () => {
      storage.markAllNotificationsAsRead();

      addToast(
        'info',
        'تم تعليم كافة الإشعارات كمقروءة'
      );
    };

  const handleAddNotification = (
    item: Omit<
      NotificationItem,
      'id'
    >
  ) => {
    if (isHiddenSuperAdmin) {
      return;
    }

    storage.addNotification(
      item
    );

    addToast(
      'info',
      item.title,
      'إشعار جديد'
    );
  };

  const handleDeleteNotification = (
    id: string
  ) => {
    storage.deleteNotification(
      id
    );
  };

  const handleClearAllNotifications =
    () => {
      storage.clearAllNotifications();

      addToast(
        'info',
        'تم تفريغ كافة الإشعارات'
      );
    };

  // ============================================================
  // ADMIN BROADCAST ANNOUNCEMENTS
  // ============================================================

  const handleAddAnnouncement = async (
    data: Omit<Announcement, 'id' | 'createdAt' | 'updatedAt' | 'createdByName'>
  ): Promise<Announcement> => {
    if (!canManageSettings) {
      addToast('error', 'إضافة الرسائل والتنبيهات العامة مقتصرة على الإدارة فقط', 'غير مصرح');
      throw new Error('Unauthorized');
    }

    const now = new Date().toISOString();
    const id = `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newAnnouncement: Announcement = {
      id,
      title: (data.title || 'إعلان هام').trim().slice(0, 200),
      message: data.message.trim().slice(0, 1500),
      priority: data.priority || 'info',
      targetType: data.targetType || 'all',
      targetDepartments:
        data.targetType === 'departments' ? (data.targetDepartments || []).slice(0, 20) : [],
      targetUserEmails:
        data.targetType === 'users'
          ? (data.targetUserEmails || []).map(e => normalizeEmail(e)).filter(e => e && !isHiddenEmail(e)).slice(0, 200)
          : [],
      isActive: data.isActive !== false,
      createdAt: now,
      updatedAt: now,
      createdByName: currentUser.isHidden ? 'الإدارة' : (currentUser.name || 'الإدارة')
    };

    storage.saveAnnouncementLocal(newAnnouncement);
    await firebaseSync.saveDocument('announcements', newAnnouncement);
    setVersion(v => v + 1);
    addToast('success', 'تم نشر الرسالة الهامة بنجاح', 'شريط الرسائل');
    return newAnnouncement;
  };

  const handleUpdateAnnouncement = async (
    id: string,
    updates: Partial<Omit<Announcement, 'id' | 'createdAt'>>
  ): Promise<void> => {
    if (!canManageSettings) {
      addToast('error', 'تعديل الرسائل مقتصر على الإدارة فقط', 'غير مصرح');
      return;
    }

    const existing = storage.getAnnouncements().find(a => a.id === id);
    if (!existing) return;

    const updated: Announcement = {
      ...existing,
      ...updates,
      title: (updates.title ?? existing.title).trim().slice(0, 200),
      message: (updates.message ?? existing.message).trim().slice(0, 1500),
      targetDepartments:
        (updates.targetType ?? existing.targetType) === 'departments'
          ? (updates.targetDepartments ?? existing.targetDepartments ?? []).slice(0, 20)
          : [],
      targetUserEmails:
        (updates.targetType ?? existing.targetType) === 'users'
          ? (updates.targetUserEmails ?? existing.targetUserEmails ?? [])
              .map(e => normalizeEmail(e))
              .filter(e => e && !isHiddenEmail(e))
              .slice(0, 200)
          : [],
      updatedAt: new Date().toISOString()
    };

    storage.saveAnnouncementLocal(updated);
    await firebaseSync.saveDocument('announcements', updated);
    setVersion(v => v + 1);
    addToast('success', 'تم تحديث الرسالة بنجاح', 'شريط الرسائل');
  };

  const handleDeleteAnnouncement = async (id: string): Promise<void> => {
    if (!canManageSettings) {
      addToast('error', 'حذف الرسائل مقتصر على الإدارة فقط', 'غير مصرح');
      return;
    }

    storage.deleteAnnouncementLocal(id);
    await firebaseSync.deleteDocument('announcements', id);
    setVersion(v => v + 1);
    addToast('info', 'تم حذف الرسالة', 'شريط الرسائل');
  };

  const handleToggleAnnouncementActive = async (
    id: string,
    isActive: boolean
  ): Promise<void> => {
    await handleUpdateAnnouncement(id, { isActive });
  };

  // ============================================================
  // PROVIDER
  // ============================================================

  return (
    <AppContext.Provider
      value={{
        currentUser,

        setCurrentUser:
          handleSetCurrentUser,

        users,

        isAuthenticated,

        isAuthReady,

        lastAuthError,

        clearAuthError,

        loginWithGoogle,

        logout,

        isHiddenSuperAdmin,

        settings,

        currentTime,

        students,

        teachers,

        subjects,

        rooms,

        assignments,

        contracts,

        sessions,

        attendance,

        payments,

        teacherPayments,

        notifications,

        announcements,

        visibleAnnouncements,

        auditLogs,

        studentsMap,

        teachersMap,

        subjectsMap,

        roomsMap,

        addStudent:
          handleAddStudent,

        updateStudent:
          handleUpdateStudent,

        archiveStudent:
          handleArchiveStudent,

        deleteStudent:
          handleDeleteStudent,

        addTeacher:
          handleAddTeacher,

        updateTeacher:
          handleUpdateTeacher,

        addSubject:
          handleAddSubject,

        updateSubject:
          handleUpdateSubject,

        addRoom:
          handleAddRoom,

        updateRoom:
          handleUpdateRoom,

        deleteRoom:
          handleDeleteRoom,

        assignTeacher:
          handleAssignTeacher,

        addContract:
          handleAddContract,

        updateContract:
          handleUpdateContract,

        deleteContract:
          handleDeleteContract,

        addSession:
          handleAddSession,

        updateSession:
          handleUpdateSession,

        startSession:
          handleStartSession,

        completeSession:
          handleCompleteSession,

        cancelSession:
          handleCancelSession,

        deleteSession:
          handleDeleteSession,

        markAttendance:
          handleMarkAttendance,

        recordAttendance:
          handleMarkAttendance,

        markAllSessionAttendance:
          handleMarkAllSessionAttendance,

        processStudentCodeAttendance:
          handleProcessStudentCodeAttendance,

        processQRScan:
          handleProcessQRScan,

        addPayment:
          handleAddPayment,

        addTeacherPayment:
          handleAddTeacherPayment,

        addUser:
          handleAddUser,

        updateUser:
          handleUpdateUser,

        deleteUser:
          handleDeleteUser,

        updateSettings:
          handleUpdateSettings,

        resetToDemoData:
          handleResetToDemoData,

        exportData:
          handleExportData,

        importData:
          handleImportData,

        wipeCloudData:
          handleWipeCloudData,

        markNotificationAsRead:
          handleMarkNotificationAsRead,

        markAllNotificationsAsRead:
          handleMarkAllNotificationsAsRead,

        addNotification:
          handleAddNotification,

        deleteNotification:
          handleDeleteNotification,

        clearAllNotifications:
          handleClearAllNotifications,

        addAnnouncement:
          handleAddAnnouncement,

        updateAnnouncement:
          handleUpdateAnnouncement,

        deleteAnnouncement:
          handleDeleteAnnouncement,

        toggleAnnouncementActive:
          handleToggleAnnouncementActive,

        notificationsEnabled,

        browserNotifPermission,

        toggleBrowserNotifications,

        expenses,
        staffAttendance,
        staffPayroll,
        sessionEvaluations,

        saveExpense: async (item: Expense) => {
          storage.saveExpenseLocal(item);
          await firebaseSync.saveDocument('expenses', item);
          setVersion(v => v + 1);
        },
        deleteExpense: async (id: string) => {
          storage.deleteExpenseLocal(id);
          await firebaseSync.deleteDocument('expenses', id);
          setVersion(v => v + 1);
        },
        saveStaffAttendance: async (item: StaffAttendanceRecord) => {
          storage.saveStaffAttendanceLocal(item);
          await firebaseSync.saveDocument('staffAttendance', item);
          setVersion(v => v + 1);
        },
        deleteStaffAttendance: async (id: string) => {
          storage.deleteStaffAttendanceLocal(id);
          await firebaseSync.deleteDocument('staffAttendance', id);
          setVersion(v => v + 1);
        },
        saveStaffPayroll: async (item: StaffPayrollRecord) => {
          storage.saveStaffPayrollLocal(item);
          await firebaseSync.saveDocument('staffPayroll', item);
          setVersion(v => v + 1);
        },
        deleteStaffPayroll: async (id: string) => {
          storage.deleteStaffPayrollLocal(id);
          await firebaseSync.deleteDocument('staffPayroll', id);
          setVersion(v => v + 1);
        },
        saveSessionEvaluation: async (item: SessionEvaluation) => {
          storage.saveSessionEvaluationLocal(item);
          await firebaseSync.saveDocument('sessionEvaluations', item);
          setVersion(v => v + 1);
        },
        deleteSessionEvaluation: async (id: string) => {
          storage.deleteSessionEvaluationLocal(id);
          await firebaseSync.deleteDocument('sessionEvaluations', id);
          setVersion(v => v + 1);
        },

        theme,

        setTheme,

        toggleTheme,

        checkConflicts,

        canViewFinancials,

        canManageContracts,

        canManageUsers,

        canManageSettings,

        canRecordAttendance,

        canEditSection,

        canViewSection,

        getSectionMeta,

        toasts,

        addToast,

        removeToast,

        activeReceiptPayment,

        setActiveReceiptPayment,

        activeIdCardStudent,

        setActiveIdCardStudent,

        activeQRStudent,

        setActiveQRStudent,

        selectedStudentId,

        setSelectedStudentId:
          handleSetSelectedStudentId,

        selectedTeacherId,

        setSelectedTeacherId:
          handleSetSelectedTeacherId,

        activeTab,

        setActiveTab:
          handleSetActiveTab,

        goBack,

        cloudSyncStatus,

        syncWithFirebase,

        isRefreshingPlatform,

        refreshPlatform
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context =
    useContext(AppContext);

  if (!context) {
    throw new Error(
      'useApp must be used within an AppProvider'
    );
  }

  return context;
};