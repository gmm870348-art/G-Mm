import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  generateInviteCode,
  toMillis,
  VALIDATION,
  type AdminRoleRecord,
  type Announcement,
  type AnnouncementCategory,
  type ChannelSettings,
  type DemoPlanId,
  type DemoTransaction,
  type FilerStatus,
  type PlatformTask,
  type TaskCategory,
  type TaskCompletion,
  type TeamLink,
  type UserProfile,
} from './types';

function cleanUsername(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, VALIDATION.USERNAME_MAX);
}

function cleanMobile(raw: string): string {
  return raw.trim().slice(0, VALIDATION.MOBILE_MAX);
}

function cleanCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, VALIDATION.INVITE_CODE_MAX);
}

export function validateUsernameInput(raw: string): string | null {
  const val = cleanUsername(raw);
  if (val.length < VALIDATION.USERNAME_MIN || val.length > VALIDATION.USERNAME_MAX) {
    return `Username must be ${VALIDATION.USERNAME_MIN}–${VALIDATION.USERNAME_MAX} characters.`;
  }
  if (!VALIDATION.USERNAME_PATTERN.test(val)) {
    return "Username may only contain letters, numbers, spaces, and _ . ' -";
  }
  return null;
}

export function validateMobileInput(raw: string): string | null {
  const val = cleanMobile(raw);
  if (val.length < VALIDATION.MOBILE_MIN || val.length > VALIDATION.MOBILE_MAX) {
    return `Mobile number must be ${VALIDATION.MOBILE_MIN}–${VALIDATION.MOBILE_MAX} characters.`;
  }
  if (!VALIDATION.MOBILE_PATTERN.test(val)) {
    return 'Mobile number may only contain digits, +, (), hyphens, and spaces.';
  }
  return null;
}

export async function createUserProfile(params: {
  uid: string;
  email: string;
  username: string;
  mobile: string;
  referredByCode?: string;
}): Promise<void> {
  const username = cleanUsername(params.username);
  const mobile = cleanMobile(params.mobile);
  const referredByCode = cleanCode(params.referredByCode ?? '');
  const inviteCode = generateInviteCode(params.uid);

  const uErr = validateUsernameInput(username);
  if (uErr) throw new Error(uErr);
  const mErr = validateMobileInput(mobile);
  if (mErr) throw new Error(mErr);
  if (referredByCode && (referredByCode.length < VALIDATION.INVITE_CODE_MIN || referredByCode === inviteCode)) {
    throw new Error('Optional invite code must be 6–16 uppercase letters/digits and cannot be your own code.');
  }

  const userRef = doc(db, 'users', params.uid);
  const now = serverTimestamp();

  const batch = writeBatch(db);
  batch.set(userRef, {
    uid: params.uid,
    username,
    mobile,
    email: params.email,
    inviteCode,
    referredByCode,
    taxReference: '',
    filerStatus: 'unrecorded' as FilerStatus,
    demoTodayBalance: 0,
    demoInvestedBalance: 0,
    demoPlanId: 'none' as DemoPlanId,
    termsAccepted: true,
    createdAt: now,
    updatedAt: now,
  });

  if (referredByCode.length >= VALIDATION.INVITE_CODE_MIN) {
    const teamLinkRef = doc(db, 'teamLinks', params.uid);
    batch.set(teamLinkRef, {
      memberId: params.uid,
      memberUsername: username,
      sponsorCode: referredByCode,
      status: 'active_demo',
      createdAt: now,
      updatedAt: now,
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${params.uid}`);
  }
}

export async function updateOwnProfile(params: {
  uid: string;
  username: string;
  mobile: string;
  hasTeamLink: boolean;
}): Promise<void> {
  const username = cleanUsername(params.username);
  const mobile = cleanMobile(params.mobile);
  const uErr = validateUsernameInput(username);
  if (uErr) throw new Error(uErr);
  const mErr = validateMobileInput(mobile);
  if (mErr) throw new Error(mErr);

  const now = serverTimestamp();
  const userRef = doc(db, 'users', params.uid);

  try {
    if (params.hasTeamLink) {
      const linkRef = doc(db, 'teamLinks', params.uid);
      const linkSnap = await getDoc(linkRef);
      if (linkSnap.exists()) {
        const batch = writeBatch(db);
        batch.update(userRef, { username, mobile, updatedAt: now });
        batch.update(linkRef, { memberUsername: username, updatedAt: now });
        await batch.commit();
        return;
      }
    }
    await updateDoc(userRef, { username, mobile, updatedAt: now });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${params.uid}`);
  }
}

export async function updateOwnFbrRecord(params: {
  uid: string;
  taxReference: string;
  filerStatus: FilerStatus;
}): Promise<void> {
  const taxReference = params.taxReference.trim().slice(0, VALIDATION.TAX_REF_MAX);
  if (!VALIDATION.TAX_REF_PATTERN.test(taxReference)) {
    throw new Error('Tax reference may only contain letters, numbers, hyphens, and spaces.');
  }
  const path = `users/${params.uid}`;
  try {
    await updateDoc(doc(db, 'users', params.uid), {
      taxReference,
      filerStatus: params.filerStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function selectDemoPlan(params: {
  uid: string;
  username: string;
  planId: DemoPlanId;
  planName: string;
}): Promise<void> {
  const now = serverTimestamp();
  const txRef = doc(collection(db, 'transactions'));
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', params.uid), {
    demoPlanId: params.planId,
    updatedAt: now,
  });
  batch.set(txRef, {
    userId: params.uid,
    username: cleanUsername(params.username),
    type: 'plan_select',
    amount: 0,
    currency: 'PKR',
    status: 'recorded_demo',
    method: 'Sandbox Tier Selector',
    reference: `Selected ${params.planName}`.slice(0, VALIDATION.REFERENCE_MAX),
    adminNote: '',
    isDemo: true,
    createdAt: now,
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${params.uid}`);
  }
}

export async function submitDemoWalletRequest(params: {
  uid: string;
  username: string;
  type: 'deposit_demo' | 'withdraw_demo';
  amount: number;
  method: string;
  reference: string;
}): Promise<void> {
  const amount = Math.round(params.amount * 100) / 100;
  if (!Number.isFinite(amount) || amount <= 0 || amount > VALIDATION.TX_AMOUNT_MAX) {
    throw new Error(`Enter a DEMO amount between 1 and ${VALIDATION.TX_AMOUNT_MAX.toLocaleString()} PKR.`);
  }
  const method = params.method.trim().slice(0, VALIDATION.METHOD_MAX);
  if (method.length < VALIDATION.METHOD_MIN) {
    throw new Error('Please choose a valid sandbox method.');
  }
  const reference = params.reference.trim().slice(0, VALIDATION.REFERENCE_MAX);

  const txRef = doc(collection(db, 'transactions'));
  const now = serverTimestamp();
  try {
    await setDoc(txRef, {
      userId: params.uid,
      username: cleanUsername(params.username),
      type: params.type,
      amount,
      currency: 'PKR',
      status: 'pending_demo',
      method,
      reference,
      adminNote: '',
      isDemo: true,
      createdAt: now,
      updatedAt: now,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `transactions/${txRef.id}`);
  }
}

export async function cancelOwnPendingRequest(txId: string): Promise<void> {
  const path = `transactions/${txId}`;
  try {
    await updateDoc(doc(db, 'transactions', txId), {
      status: 'cancelled_demo',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function completeChecklistTask(params: {
  uid: string;
  username: string;
  task: PlatformTask;
}): Promise<void> {
  const now = serverTimestamp();
  const completionRef = doc(db, 'users', params.uid, 'taskCompletions', params.task.id);
  const txRef = doc(collection(db, 'transactions'));

  const batch = writeBatch(db);
  batch.set(completionRef, {
    userId: params.uid,
    taskId: params.task.id,
    taskTitle: params.task.title.slice(0, VALIDATION.TASK_TITLE_MAX),
    completedAt: now,
  });
  batch.set(txRef, {
    userId: params.uid,
    username: cleanUsername(params.username),
    type: 'task_log',
    amount: 0,
    currency: 'PKR',
    status: 'recorded_demo',
    method: 'Checklist Verification',
    reference: params.task.title.slice(0, VALIDATION.REFERENCE_MAX),
    adminNote: '',
    isDemo: true,
    createdAt: now,
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `users/${params.uid}/taskCompletions/${params.task.id}`,
    );
  }
}

export async function fetchActiveTasks(includeInactive: boolean): Promise<PlatformTask[]> {
  const path = 'tasks';
  try {
    const q = includeInactive
      ? query(collection(db, path), limit(100))
      : query(collection(db, path), where('active', '==', true), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<PlatformTask, 'id'>) }))
      .sort((a, b) => a.sortOrder - b.sortOrder || toMillis(a.createdAt) - toMillis(b.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchUserTaskCompletions(uid: string): Promise<TaskCompletion[]> {
  const path = `users/${uid}/taskCompletions`;
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'taskCompletions'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TaskCompletion, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAnnouncements(includeDrafts: boolean): Promise<Announcement[]> {
  const path = 'announcements';
  try {
    const q = includeDrafts
      ? query(collection(db, path), limit(100))
      : query(collection(db, path), where('published', '==', true), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Announcement, 'id'>) }))
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchSponsoredTeamLinks(inviteCode: string): Promise<TeamLink[]> {
  const path = 'teamLinks';
  try {
    const q = query(collection(db, path), where('sponsorCode', '==', inviteCode), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<TeamLink, 'id'>) }))
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ---------------------------------------------------------------------------
// Admin-Only Operations (Strictly Enforced by Firestore Rules)
// ---------------------------------------------------------------------------

export async function adminFetchAllUsers(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const snap = await getDocs(query(collection(db, path), limit(200)));
    return snap.docs
      .map((d) => d.data() as UserProfile)
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminFetchAllAdmins(): Promise<AdminRoleRecord[]> {
  const path = 'admins';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => d.data() as AdminRoleRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminFetchAllTransactions(): Promise<DemoTransaction[]> {
  const path = 'transactions';
  try {
    const snap = await getDocs(query(collection(db, path), limit(200)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<DemoTransaction, 'id'>) }))
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminReviewDemoRequest(params: {
  tx: DemoTransaction;
  decision: 'approved_demo' | 'rejected_demo';
  adminNote: string;
}): Promise<void> {
  const note = params.adminNote.trim().slice(0, VALIDATION.ADMIN_NOTE_MAX);
  const now = serverTimestamp();
  const txRef = doc(db, 'transactions', params.tx.id);

  try {
    if (params.decision === 'rejected_demo') {
      await updateDoc(txRef, {
        status: 'rejected_demo',
        adminNote: note || 'Rejected during DEMO review.',
        updatedAt: now,
      });
      return;
    }

    const userRef = doc(db, 'users', params.tx.userId);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      throw new Error('Target member profile no longer exists.');
    }
    const profile = userSnap.data() as UserProfile;
    let nextToday = profile.demoTodayBalance;

    if (params.tx.type === 'deposit_demo') {
      nextToday = Math.round((nextToday + params.tx.amount) * 100) / 100;
      if (nextToday > VALIDATION.BALANCE_MAX) {
        throw new Error('DEMO balance limit exceeded.');
      }
    } else if (params.tx.type === 'withdraw_demo') {
      if (params.tx.amount > nextToday) {
        throw new Error('Insufficient DEMO Today Balance to approve this withdrawal request.');
      }
      nextToday = Math.round((nextToday - params.tx.amount) * 100) / 100;
    }

    const batch = writeBatch(db);
    batch.update(userRef, {
      demoTodayBalance: nextToday,
      updatedAt: now,
    });
    batch.update(txRef, {
      status: 'approved_demo',
      adminNote: note || 'Approved as DEMO sandbox entry (no real funds moved).',
      updatedAt: now,
    });
    await batch.commit();
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('Insufficient DEMO') || error.message.includes('Target member'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `transactions/${params.tx.id}`);
  }
}

export async function adminAdjustDemoBalances(params: {
  user: UserProfile;
  demoTodayBalance: number;
  demoInvestedBalance: number;
  note: string;
}): Promise<void> {
  const today = Math.round(params.demoTodayBalance * 100) / 100;
  const invested = Math.round(params.demoInvestedBalance * 100) / 100;
  if (
    !Number.isFinite(today) ||
    !Number.isFinite(invested) ||
    today < 0 ||
    invested < 0 ||
    today > VALIDATION.BALANCE_MAX ||
    invested > VALIDATION.BALANCE_MAX
  ) {
    throw new Error('DEMO balances must be non-negative numbers within allowed limits.');
  }
  const cleanNote = params.note.trim().slice(0, VALIDATION.ADMIN_NOTE_MAX);
  if (cleanNote.length < 3) {
    throw new Error('Please provide a short audit note (at least 3 characters).');
  }

  const now = serverTimestamp();
  const userRef = doc(db, 'users', params.user.uid);
  const txRef = doc(collection(db, 'transactions'));
  const delta = Math.abs(today - params.user.demoTodayBalance);

  const batch = writeBatch(db);
  batch.update(userRef, {
    demoTodayBalance: today,
    demoInvestedBalance: invested,
    updatedAt: now,
  });
  batch.set(txRef, {
    userId: params.user.uid,
    username: cleanUsername(params.user.username),
    type: 'admin_adjust_demo',
    amount: Math.min(Math.round(delta * 100) / 100, VALIDATION.TX_AMOUNT_MAX),
    currency: 'PKR',
    status: 'recorded_demo',
    method: 'Admin DEMO Adjustment',
    reference: `Today: ${today} | Invested: ${invested}`.slice(0, VALIDATION.REFERENCE_MAX),
    adminNote: cleanNote,
    isDemo: true,
    createdAt: now,
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${params.user.uid}`);
  }
}

export async function adminGrantRole(params: {
  targetUid: string;
  targetEmail: string;
  grantedByUid: string;
}): Promise<void> {
  const path = `admins/${params.targetUid}`;
  try {
    await setDoc(doc(db, 'admins', params.targetUid), {
      uid: params.targetUid,
      email: params.targetEmail.trim().slice(0, VALIDATION.EMAIL_MAX),
      grantedBy: params.grantedByUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminRevokeRole(targetUid: string): Promise<void> {
  const path = `admins/${targetUid}`;
  try {
    await deleteDoc(doc(db, 'admins', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminCreateTask(params: {
  title: string;
  description: string;
  category: TaskCategory;
  pointsLabel: string;
  sortOrder: number;
  createdBy: string;
}): Promise<void> {
  const title = params.title.trim().slice(0, VALIDATION.TASK_TITLE_MAX);
  const description = params.description.trim().slice(0, VALIDATION.TASK_DESC_MAX);
  const pointsLabel = params.pointsLabel.trim().slice(0, VALIDATION.TASK_POINTS_MAX) || 'Checklist Step';
  if (title.length < VALIDATION.TASK_TITLE_MIN) {
    throw new Error(`Title must be at least ${VALIDATION.TASK_TITLE_MIN} characters.`);
  }
  if (description.length < VALIDATION.TASK_DESC_MIN) {
    throw new Error(`Description must be at least ${VALIDATION.TASK_DESC_MIN} characters.`);
  }
  const ref = doc(collection(db, 'tasks'));
  const now = serverTimestamp();
  try {
    await setDoc(ref, {
      title,
      description,
      category: params.category,
      pointsLabel,
      active: true,
      sortOrder: Math.max(0, Math.min(1000, Math.round(params.sortOrder))),
      createdBy: params.createdBy,
      createdAt: now,
      updatedAt: now,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tasks/${ref.id}`);
  }
}

export async function adminToggleTaskActive(taskId: string, active: boolean): Promise<void> {
  const path = `tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'tasks', taskId), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteTask(taskId: string): Promise<void> {
  const path = `tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminSeedStarterTasks(adminUid: string): Promise<void> {
  const starters: Array<{
    id: string;
    title: string;
    description: string;
    category: TaskCategory;
    pointsLabel: string;
    sortOrder: number;
  }> = [
    {
      id: 'starter_profile_review',
      title: 'Confirm profile details & mobile number',
      description: 'Open Account Profile and verify that your display username and mobile number are accurate.',
      category: 'onboarding',
      pointsLabel: 'Onboarding Step',
      sortOrder: 1,
    },
    {
      id: 'starter_safety_policy',
      title: 'Review Financial Safety & DEMO policy',
      description: 'Confirm you understand all balances shown in this portal are DEMO only with no real payments enabled.',
      category: 'compliance',
      pointsLabel: 'Compliance Step',
      sortOrder: 2,
    },
    {
      id: 'starter_fbr_record',
      title: 'Check FBR tax compliance guidance',
      description: 'Visit the FBR Compliance hub to review official tax portal guidance and optionally save your filer status.',
      category: 'compliance',
      pointsLabel: 'Compliance Step',
      sortOrder: 3,
    },
    {
      id: 'starter_demo_request',
      title: 'Try submitting a sandbox DEMO request',
      description: 'Practice logging a DEMO deposit request and inspect how pending status appears in Deposit History.',
      category: 'sandbox',
      pointsLabel: 'Sandbox Step',
      sortOrder: 4,
    },
  ];

  const existingSnaps = await Promise.all(starters.map((item) => getDoc(doc(db, 'tasks', item.id))));
  const toCreate = starters.filter((_, idx) => !existingSnaps[idx].exists());
  if (toCreate.length === 0) {
    return;
  }

  const batch = writeBatch(db);
  const now = serverTimestamp();
  for (const item of toCreate) {
    batch.set(doc(db, 'tasks', item.id), {
      title: item.title,
      description: item.description,
      category: item.category,
      pointsLabel: item.pointsLabel,
      active: true,
      sortOrder: item.sortOrder,
      createdBy: adminUid,
      createdAt: now,
      updatedAt: now,
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'tasks');
  }
}

export async function adminCreateAnnouncement(params: {
  title: string;
  body: string;
  category: AnnouncementCategory;
  authorName: string;
  createdBy: string;
}): Promise<void> {
  const title = params.title.trim().slice(0, VALIDATION.ANN_TITLE_MAX);
  const body = params.body.trim().slice(0, VALIDATION.ANN_BODY_MAX);
  const authorName = params.authorName.trim().slice(0, VALIDATION.ANN_AUTHOR_MAX) || 'Admin Team';
  if (title.length < VALIDATION.ANN_TITLE_MIN) {
    throw new Error(`Headline must be at least ${VALIDATION.ANN_TITLE_MIN} characters.`);
  }
  if (body.length < VALIDATION.ANN_BODY_MIN) {
    throw new Error(`Message body must be at least ${VALIDATION.ANN_BODY_MIN} characters.`);
  }
  const ref = doc(collection(db, 'announcements'));
  const now = serverTimestamp();
  try {
    await setDoc(ref, {
      title,
      body,
      category: params.category,
      published: true,
      authorName,
      createdBy: params.createdBy,
      createdAt: now,
      updatedAt: now,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `announcements/${ref.id}`);
  }
}

export async function adminToggleAnnouncementPublished(id: string, published: boolean): Promise<void> {
  const path = `announcements/${id}`;
  try {
    await updateDoc(doc(db, 'announcements', id), {
      published,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteAnnouncement(id: string): Promise<void> {
  const path = `announcements/${id}`;
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchChannelSettings(): Promise<ChannelSettings | null> {
  const path = 'settings/channel';
  try {
    const snap = await getDoc(doc(db, 'settings', 'channel'));
    if (!snap.exists()) return null;
    return snap.data() as ChannelSettings;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function adminSaveChannelSettings(params: {
  channelName: string;
  channelDescription: string;
  whatsappChannelUrl: string;
  whatsappSupportUrl: string;
  updatedBy: string;
}): Promise<void> {
  const channelName = params.channelName.trim().slice(0, VALIDATION.CHANNEL_NAME_MAX);
  const channelDescription = params.channelDescription.trim().slice(0, VALIDATION.CHANNEL_DESC_MAX);
  const whatsappChannelUrl = params.whatsappChannelUrl.trim().slice(0, VALIDATION.WHATSAPP_URL_MAX);
  const whatsappSupportUrl = params.whatsappSupportUrl.trim().slice(0, VALIDATION.WHATSAPP_URL_MAX);

  if (channelName.length < VALIDATION.CHANNEL_NAME_MIN) {
    throw new Error(`Channel name must be at least ${VALIDATION.CHANNEL_NAME_MIN} characters.`);
  }
  if (whatsappChannelUrl && !VALIDATION.WHATSAPP_URL_PATTERN.test(whatsappChannelUrl)) {
    throw new Error(
      'Enter a valid HTTPS WhatsApp link starting with https://whatsapp.com/, https://chat.whatsapp.com/, or https://wa.me/.',
    );
  }
  if (whatsappSupportUrl && !VALIDATION.WHATSAPP_URL_PATTERN.test(whatsappSupportUrl)) {
    throw new Error(
      'Support link must start with https://wa.me/, https://whatsapp.com/, or https://chat.whatsapp.com/.',
    );
  }

  const path = 'settings/channel';
  try {
    await setDoc(doc(db, 'settings', 'channel'), {
      channelName,
      channelDescription,
      whatsappChannelUrl,
      whatsappSupportUrl,
      updatedBy: params.updatedBy,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
