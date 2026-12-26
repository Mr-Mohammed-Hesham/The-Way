import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  getDocs,
  getDoc,
  query,
  limit
} from 'firebase/firestore';

import {
  db,
  handleFirestoreError,
  OperationType,
  firebaseConfig
} from './firebase';

import { StorageService, isHiddenEmail } from './storageService';
import { initialSettings, initialUsers, PRIMARY_ADMIN_EMAIL } from '../data/initialData';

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
  CenterSettings,
  User,
  Expense,
  StaffAttendanceRecord,
  StaffPayrollRecord,
  SessionEvaluation
} from '../types';

const COLLECTION_QUERY_LIMITS: Record<string, number> = {
  sessions: 600,
  attendance: 1200,
  auditLogs: 300,
  notifications: 200,
  payments: 600,
  teacherPayments: 350,
  expenses: 600,
  staffAttendance: 600,
  staffPayroll: 350,
  sessionEvaluations: 600
};

function getCollectionQuery(collectionName: string) {
  const maxDocs = COLLECTION_QUERY_LIMITS[collectionName];
  if (maxDocs) {
    return query(collection(db, collectionName), limit(maxDocs));
  }
  return collection(db, collectionName);
}

export interface CloudSyncStatus {
  isConnected: boolean;
  isSyncing: boolean;
  lastSyncedAt: Date | null;
  projectId: string;
  databaseId: string;
  error: string | null;
  isPermissionDenied?: boolean;
}

/**
 * Recursively strips all `undefined` values from an object or array.
 * Firestore strictly rejects documents with any property set to `undefined`.
 */
export function sanitizeForFirestore<T>(data: T): T {
  if (data === null || data === undefined) {
    return null as unknown as T;
  }
  if (Array.isArray(data)) {
    return data
      .filter(item => item !== undefined)
      .map(item => sanitizeForFirestore(item)) as unknown as T;
  }
  if (typeof data === 'object' && !(data instanceof Date)) {
    const cleanObj: Record<string, any> = {};
    for (const [key, value] of Object.entries(data as Record<string, any>)) {
      if (value !== undefined) {
        cleanObj[key] = sanitizeForFirestore(value);
      }
    }
    return cleanObj as T;
  }
  return data;
}

function isPermissionDeniedError(err: unknown): boolean {
  const code = (err as any)?.code;
  const msg = err instanceof Error ? err.message : String(err);
  return (
    code === 'permission-denied' ||
    msg.includes('Missing or insufficient permissions') ||
    msg.includes('permission-denied')
  );
}

class FirebaseSyncService {
  private static instance: FirebaseSyncService;

  private isInitialized = false;
  private unsubscribers: (() => void)[] = [];

  private statusListeners: Set<
    (status: CloudSyncStatus) => void
  > = new Set();

  private status: CloudSyncStatus = {
    isConnected: true,
    isSyncing: false,
    lastSyncedAt: null,
    projectId: firebaseConfig.projectId,
    databaseId:
      firebaseConfig.firestoreDatabaseId ||
      '(default)',
    error: null,
    isPermissionDenied: false
  };

  public static getInstance(): FirebaseSyncService {
    if (!FirebaseSyncService.instance) {
      FirebaseSyncService.instance =
        new FirebaseSyncService();
    }

    return FirebaseSyncService.instance;
  }

  public getStatus(): CloudSyncStatus {
    return {
      ...this.status
    };
  }

  public onStatusChange(
    listener: (status: CloudSyncStatus) => void
  ): () => void {
    this.statusListeners.add(listener);

    listener(this.getStatus());

    return () =>
      this.statusListeners.delete(listener);
  }

  private updateStatus(
    patch: Partial<CloudSyncStatus>
  ) {
    this.status = {
      ...this.status,
      ...patch
    };

    this.statusListeners.forEach(listener =>
      listener(this.getStatus())
    );
  }

  private reportListenerError(
    error: unknown,
    operationType: OperationType,
    path: string
  ) {
    const permDenied = isPermissionDeniedError(error);
    this.updateStatus({
      isConnected: false,
      isSyncing: false,
      isPermissionDenied: permDenied,
      error:
        error instanceof Error
          ? error.message
          : String(error)
    });

    try {
      handleFirestoreError(error, operationType, path);
    } catch {
      // Structured FirestoreErrorInfo is already logged to console.error by handleFirestoreError
    }
  }

  /**
   * Stops active real-time listeners cleanly (e.g. on sign-out).
   */
  public stopSync(): void {
    this.unsubscribers.forEach(unsub => {
      try {
        unsub();
      } catch {
        // ignore unsubscribe errors
      }
    });
    this.unsubscribers = [];
    this.isInitialized = false;
    this.updateStatus({
      isSyncing: false,
      error: null,
      isPermissionDenied: false
    });
  }

  /**
   * Initializes Firestore real-time synchronization.
   */
  public async initSync(forceRestart = false): Promise<void> {
    if (forceRestart) {
      this.stopSync();
    }

    if (this.isInitialized) {
      return;
    }

    this.isInitialized = true;

    this.updateStatus({
      isSyncing: true,
      error: null,
      isPermissionDenied: false
    });

    const storage =
      StorageService.getInstance();

    try {
      this.attachCollectionListeners(storage);

      this.updateStatus({
        isConnected: true,
        isSyncing: false,
        lastSyncedAt: new Date(),
        error: null,
        isPermissionDenied: false
      });
    } catch (err) {
      this.isInitialized = false;
      console.error(
        'Failed to initialize Firebase sync:',
        err
      );

      this.updateStatus({
        isConnected: false,
        isSyncing: false,
        isPermissionDenied: isPermissionDeniedError(err),
        error:
          err instanceof Error
            ? err.message
            : 'Unknown sync error'
      });
    }
  }

  /**
   * Pulls latest cloud documents across all collections without overwriting remote data.
   */
  public async pullAllFromFirestore(
    storage: StorageService
  ): Promise<void> {
    this.updateStatus({
      isSyncing: true,
      error: null,
      isPermissionDenied: false
    });

    try {
      const settingsSnap = await getDoc(doc(db, 'settings', 'center_config'));
      if (settingsSnap.exists()) {
        storage.mergeRemoteSettings(settingsSnap.data() as Partial<CenterSettings>);
      }

      const [
        usersSnap,
        studentsSnap,
        teachersSnap,
        subjectsSnap,
        roomsSnap,
        assignmentsSnap,
        contractsSnap,
        sessionsSnap,
        attendanceSnap,
        paymentsSnap,
        teacherPaymentsSnap,
        notificationsSnap,
        announcementsSnap,
        auditLogsSnap,
        expensesSnap,
        staffAttendanceSnap,
        staffPayrollSnap,
        sessionEvaluationsSnap
      ] = await Promise.all([
        getDocs(getCollectionQuery('users')),
        getDocs(getCollectionQuery('students')),
        getDocs(getCollectionQuery('teachers')),
        getDocs(getCollectionQuery('subjects')),
        getDocs(getCollectionQuery('rooms')),
        getDocs(getCollectionQuery('assignments')),
        getDocs(getCollectionQuery('contracts')),
        getDocs(getCollectionQuery('sessions')),
        getDocs(getCollectionQuery('attendance')),
        getDocs(getCollectionQuery('payments')),
        getDocs(getCollectionQuery('teacherPayments')),
        getDocs(getCollectionQuery('notifications')),
        getDocs(getCollectionQuery('announcements')),
        getDocs(getCollectionQuery('auditLogs')),
        getDocs(getCollectionQuery('expenses')),
        getDocs(getCollectionQuery('staffAttendance')),
        getDocs(getCollectionQuery('staffPayroll')),
        getDocs(getCollectionQuery('sessionEvaluations'))
      ]);

      const mapWithId = <T extends { id: string }>(snap: typeof studentsSnap): T[] =>
        snap.docs.map(d => ({ ...(d.data() as T), id: (d.data() as any).id || d.id }));

      storage.replaceRemoteCollection('users', mapWithId<User>(usersSnap as any));
      storage.replaceRemoteCollection('students', mapWithId<Student>(studentsSnap));
      storage.replaceRemoteCollection('teachers', mapWithId<Teacher>(teachersSnap as any));
      storage.replaceRemoteCollection('subjects', mapWithId<Subject>(subjectsSnap as any));
      storage.replaceRemoteCollection('rooms', mapWithId<Room>(roomsSnap as any));
      storage.replaceRemoteCollection('assignments', mapWithId<TeacherAssignment>(assignmentsSnap as any));
      storage.replaceRemoteCollection('contracts', mapWithId<Contract>(contractsSnap as any));
      storage.replaceRemoteCollection('sessions', mapWithId<Session>(sessionsSnap as any));
      storage.replaceRemoteCollection('attendance', mapWithId<AttendanceRecord>(attendanceSnap as any));
      storage.replaceRemoteCollection('payments', mapWithId<Payment>(paymentsSnap as any));
      storage.replaceRemoteCollection('teacherPayments', mapWithId<TeacherPayment>(teacherPaymentsSnap as any));
      storage.replaceRemoteCollection('notifications', mapWithId<NotificationItem>(notificationsSnap as any));
      storage.replaceRemoteCollection('announcements', mapWithId<Announcement>(announcementsSnap as any));
      storage.replaceRemoteCollection('auditLogs', mapWithId<AuditLogItem>(auditLogsSnap as any));
      storage.replaceRemoteCollection('expenses', mapWithId<Expense>(expensesSnap as any));
      storage.replaceRemoteCollection('staffAttendance', mapWithId<StaffAttendanceRecord>(staffAttendanceSnap as any));
      storage.replaceRemoteCollection('staffPayroll', mapWithId<StaffPayrollRecord>(staffPayrollSnap as any));
      storage.replaceRemoteCollection('sessionEvaluations', mapWithId<SessionEvaluation>(sessionEvaluationsSnap as any));

      if (!this.isInitialized) {
        this.isInitialized = true;
        this.attachCollectionListeners(storage);
      }

      this.updateStatus({
        isConnected: true,
        isSyncing: false,
        lastSyncedAt: new Date(),
        error: null,
        isPermissionDenied: false
      });
    } catch (err) {
      this.reportListenerError(err, OperationType.LIST, 'all_collections');
      throw err;
    }
  }

  /**
   * Attach real-time Firestore listeners
   * for all application collections.
   */
  private attachCollectionListeners(
    storage: StorageService
  ) {
    const markHealthy = () => {
      this.updateStatus({
        isConnected: true,
        lastSyncedAt: new Date(),
        error: null,
        isPermissionDenied: false
      });
    };

    /*
     * SETTINGS
     */
    const settingsDocPath = 'settings/center_config';
    this.unsubscribers.push(
      onSnapshot(
        doc(db, 'settings', 'center_config'),
        docSnap => {
          if (docSnap.exists()) {
            storage.mergeRemoteSettings(
              docSnap.data() as Partial<CenterSettings>
            );
          }
          markHealthy();
        },
        error => {
          this.reportListenerError(
            error,
            OperationType.GET,
            settingsDocPath
          );
        }
      )
    );

    const watchedCollections = [
      'users',
      'students',
      'teachers',
      'subjects',
      'rooms',
      'assignments',
      'contracts',
      'sessions',
      'attendance',
      'payments',
      'teacherPayments',
      'notifications',
      'announcements',
      'auditLogs',
      'expenses',
      'staffAttendance',
      'staffPayroll',
      'sessionEvaluations'
    ];

    watchedCollections.forEach(collectionName => {
      this.unsubscribers.push(
        onSnapshot(
          getCollectionQuery(collectionName),
          snapshot => {
            if (!snapshot.metadata.fromCache || !snapshot.empty) {
              const items = snapshot.docs.map(document => ({
                ...document.data(),
                id: (document.data() as any)?.id || document.id
              }));
              storage.replaceRemoteCollection(collectionName, items);
            }
            markHealthy();
          },
          error => {
            this.reportListenerError(
              error,
              OperationType.LIST,
              collectionName
            );
          }
        )
      );
    });
  }

  /**
   * Save one document to Firestore.
   */
  public async saveDocument<
    T extends { id: string }
  >(
    collectionName: string,
    item: T
  ): Promise<void> {
    if (
      (collectionName === 'auditLogs' || collectionName === 'notifications') &&
      (StorageService.getInstance().isAuditSuppressed() ||
        isHiddenEmail((item as any)?.userId) ||
        isHiddenEmail((item as any)?.userName))
    ) {
      return;
    }

    const docPath =
      `${collectionName}/${item.id}`;

    try {
      this.updateStatus({
        isSyncing: true
      });

      const sanitizedItem = sanitizeForFirestore(item);

      await setDoc(
        doc(
          db,
          collectionName,
          item.id
        ),
        sanitizedItem,
        {
          merge: true
        }
      );

      this.updateStatus({
        isConnected: true,
        isSyncing: false,
        lastSyncedAt: new Date(),
        error: null,
        isPermissionDenied: false
      });
    } catch (err) {
      this.updateStatus({
        isSyncing: false,
        isPermissionDenied: isPermissionDeniedError(err),
        error:
          err instanceof Error
            ? err.message
            : String(err)
      });

      handleFirestoreError(
        err,
        OperationType.WRITE,
        docPath
      );
    }
  }

  /**
   * Delete one document from Firestore.
   */
  public async deleteDocument(
    collectionName: string,
    id: string
  ): Promise<void> {
    const docPath =
      `${collectionName}/${id}`;

    try {
      this.updateStatus({
        isSyncing: true
      });

      await deleteDoc(
        doc(
          db,
          collectionName,
          id
        )
      );

      this.updateStatus({
        isConnected: true,
        isSyncing: false,
        lastSyncedAt: new Date(),
        error: null,
        isPermissionDenied: false
      });
    } catch (err) {
      this.updateStatus({
        isSyncing: false,
        isPermissionDenied: isPermissionDeniedError(err),
        error:
          err instanceof Error
            ? err.message
            : String(err)
      });

      handleFirestoreError(
        err,
        OperationType.DELETE,
        docPath
      );
    }
  }

  /**
   * Seed all local application data
   * into Firestore.
   */
  public async seedAllToFirestore(
    storage: StorageService
  ): Promise<void> {
    this.updateStatus({
      isSyncing: true
    });

    try {
      const settings =
        storage.getSettings();

      await setDoc(
        doc(
          db,
          'settings',
          'center_config'
        ),
        sanitizeForFirestore({
          ...settings,
          id: 'center_config'
        }),
        { merge: true }
      );

      for (const student of storage.getStudents()) {
        await setDoc(
          doc(db, 'students', student.id),
          sanitizeForFirestore(student),
          { merge: true }
        );
      }

      for (const teacher of storage.getTeachers()) {
        await setDoc(
          doc(db, 'teachers', teacher.id),
          sanitizeForFirestore(teacher),
          { merge: true }
        );
      }

      for (const subject of storage.getSubjects()) {
        await setDoc(
          doc(db, 'subjects', subject.id),
          sanitizeForFirestore(subject),
          { merge: true }
        );
      }

      for (const room of storage.getRooms()) {
        await setDoc(
          doc(db, 'rooms', room.id),
          sanitizeForFirestore(room),
          { merge: true }
        );
      }

      for (const assignment of storage.getAssignments()) {
        await setDoc(
          doc(db, 'assignments', assignment.id),
          sanitizeForFirestore(assignment),
          { merge: true }
        );
      }

      for (const contract of storage.getContracts()) {
        await setDoc(
          doc(db, 'contracts', contract.id),
          sanitizeForFirestore(contract),
          { merge: true }
        );
      }

      for (const session of storage.getSessions()) {
        await setDoc(
          doc(db, 'sessions', session.id),
          sanitizeForFirestore(session),
          { merge: true }
        );
      }

      for (const attendance of storage.getAttendance()) {
        await setDoc(
          doc(db, 'attendance', attendance.id),
          sanitizeForFirestore(attendance),
          { merge: true }
        );
      }

      for (const payment of storage.getPayments()) {
        await setDoc(
          doc(db, 'payments', payment.id),
          sanitizeForFirestore(payment),
          { merge: true }
        );
      }

      for (const teacherPayment of storage.getTeacherPayments()) {
        await setDoc(
          doc(db, 'teacherPayments', teacherPayment.id),
          sanitizeForFirestore(teacherPayment),
          { merge: true }
        );
      }

      for (const notification of storage.getNotifications()) {
        await setDoc(
          doc(db, 'notifications', notification.id),
          sanitizeForFirestore(notification),
          { merge: true }
        );
      }

      for (const auditLog of storage.getAuditLogs()) {
        await setDoc(
          doc(db, 'auditLogs', auditLog.id),
          sanitizeForFirestore(auditLog),
          { merge: true }
        );
      }

      this.updateStatus({
        isConnected: true,
        isSyncing: false,
        lastSyncedAt: new Date(),
        error: null,
        isPermissionDenied: false
      });

      console.info(
        'Successfully synced all datasets to Firestore cloud!'
      );
    } catch (err) {
      console.warn(
        'Initial seeding encountered an error:',
        err
      );

      this.updateStatus({
        isSyncing: false,
        isPermissionDenied: isPermissionDeniedError(err),
        error:
          err instanceof Error
            ? err.message
            : String(err)
      });
    }
  }

  /**
   * Completely wipes all Firestore business data and non-primary users so the
   * client starts completely fresh with only walaa.alhamdan@gmail.com as ADMIN.
   * Only callable by the hidden Super Admin account (enforced in Firestore rules & UI).
   */
  public async wipeAllDataForFreshStart(
    storage: StorageService
  ): Promise<{ deletedCount: number }> {
    this.updateStatus({ isSyncing: true, error: null, isPermissionDenied: false });
    let deletedCount = 0;

    const collectionsToWipe = [
      'students',
      'teachers',
      'subjects',
      'rooms',
      'assignments',
      'contracts',
      'sessions',
      'attendance',
      'payments',
      'teacherPayments',
      'notifications',
      'announcements',
      'auditLogs'
    ];

    try {
      for (const colName of collectionsToWipe) {
        const snap = await getDocs(collection(db, colName));
        await Promise.all(
          snap.docs.map(async d => {
            await deleteDoc(doc(db, colName, d.id));
            deletedCount += 1;
          })
        );
      }

      // Remove all legacy/other user docs while keeping only primary admin email doc
      const usersSnap = await getDocs(collection(db, 'users'));
      await Promise.all(
        usersSnap.docs.map(async d => {
          if (d.id.trim().toLowerCase() !== PRIMARY_ADMIN_EMAIL) {
            await deleteDoc(doc(db, 'users', d.id));
            deletedCount += 1;
          }
        })
      );

      const primaryAdminSeed = initialUsers[0];
      if (primaryAdminSeed) {
        await setDoc(
          doc(db, 'users', PRIMARY_ADMIN_EMAIL),
          sanitizeForFirestore({
            id: PRIMARY_ADMIN_EMAIL,
            name: primaryAdminSeed.name,
            username: primaryAdminSeed.username,
            email: PRIMARY_ADMIN_EMAIL,
            role: primaryAdminSeed.role,
            department: primaryAdminSeed.department,
            departmentDescription: primaryAdminSeed.departmentDescription || '',
            phone: '',
            isActive: true,
            createdAt: new Date().toISOString()
          }),
          { merge: false }
        );
      }

      await setDoc(
        doc(db, 'settings', 'center_config'),
        sanitizeForFirestore({
          ...initialSettings,
          id: 'center_config'
        }),
        { merge: false }
      );

      storage.clearAllLocalData();

      this.updateStatus({
        isConnected: true,
        isSyncing: false,
        lastSyncedAt: new Date(),
        error: null,
        isPermissionDenied: false
      });

      return { deletedCount };
    } catch (err) {
      this.updateStatus({
        isSyncing: false,
        isPermissionDenied: isPermissionDeniedError(err),
        error: err instanceof Error ? err.message : String(err)
      });
      throw err;
    }
  }
}

export const firebaseSync =
  FirebaseSyncService.getInstance();