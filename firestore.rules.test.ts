/**
 * Phase 0 TDD Security Rules Test Suite (Dirty Dozen Verification)
 *
 * Run locally with the Firebase Emulator Suite installed:
 *   npm i -D @firebase/rules-unit-testing vitest
 *   firebase emulators:exec --only firestore "npx vitest run firestore.rules.test.ts"
 *
 * All 12 attack vectors below MUST return PERMISSION_DENIED against firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  path: string;
  auth: {
    uid: string;
    email: string;
    email_verified: boolean;
  } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
  enforcingGate: string;
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Self-credited demo balance on registration',
    operation: 'create',
    path: '/users/attacker_1',
    auth: { uid: 'attacker_1', email: 'attacker@example.com', email_verified: true },
    payload: {
      uid: 'attacker_1',
      username: 'Attacker',
      mobile: '+923001234567',
      email: 'attacker@example.com',
      inviteCode: 'ATK12345',
      referredByCode: '',
      taxReference: '',
      filerStatus: 'unrecorded',
      demoTodayBalance: 500000,
      demoInvestedBalance: 0,
      demoPlanId: 'none',
      termsAccepted: true,
    },
    expected: 'PERMISSION_DENIED',
    enforcingGate: 'incoming().demoTodayBalance == 0',
  },
  {
    id: 2,
    name: 'Shadow field injection on user profile create',
    operation: 'create',
    path: '/users/attacker_2',
    auth: { uid: 'attacker_2', email: 'a2@example.com', email_verified: true },
    payload: {
      uid: 'attacker_2',
      username: 'GhostUser',
      mobile: '+923001234568',
      email: 'a2@example.com',
      inviteCode: 'GST12345',
      referredByCode: '',
      taxReference: '',
      filerStatus: 'unrecorded',
      demoTodayBalance: 0,
      demoInvestedBalance: 0,
      demoPlanId: 'none',
      termsAccepted: true,
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
    enforcingGate: 'isValidUserProfile -> data.keys().hasOnly(...)',
  },
  {
    id: 3,
    name: 'Owner tampering with own demo balance on update',
    operation: 'update',
    path: '/users/member_1',
    auth: { uid: 'member_1', email: 'm1@example.com', email_verified: true },
    payload: {
      demoTodayBalance: 999999,
    },
    expected: 'PERMISSION_DENIED',
    enforcingGate: 'affectedKeys().hasOnly([username, mobile, updatedAt])',
  },
  {
    id: 4,
    name: 'Non-admin self-granting /admins document',
    operation: 'create',
    path: '/admins/member_1',
    auth: { uid: 'member_1', email: 'm1@example.com', email_verified: true },
    payload: {
      uid: 'member_1',
      email: 'm1@example.com',
      grantedBy: 'member_1',
    },
    expected: 'PERMISSION_DENIED',
    enforcingGate: 'isAdmin() on /admins/{adminId} create',
  },
  {
    id: 5,
    name: 'Unverified email spoofing bootstrapped admin',
    operation: 'list',
    path: '/users',
    auth: { uid: 'spoof_uid', email: 'gmm870348@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
    enforcingGate: 'isBootstrappedAdmin() requires isVerified() (email_verified == true)',
  },
  {
    id: 6,
    name: 'Cross-user PII scrape via direct get',
    operation: 'get',
    path: '/users/victim_user',
    auth: { uid: 'member_1', email: 'm1@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
    enforcingGate: 'isOwner(userId) || isAdmin()',
  },
  {
    id: 7,
    name: 'Forged non-demo transaction (isDemo: false)',
    operation: 'create',
    path: '/transactions/tx_forged_1',
    auth: { uid: 'member_1', email: 'm1@example.com', email_verified: true },
    payload: {
      userId: 'member_1',
      username: 'MemberOne',
      type: 'deposit_demo',
      amount: 1000,
      currency: 'PKR',
      status: 'pending_demo',
      method: 'Bank Transfer',
      reference: 'FAKE-LIVE',
      adminNote: '',
      isDemo: false,
    },
    expected: 'PERMISSION_DENIED',
    enforcingGate: 'isValidTransaction -> data.isDemo == true',
  },
  {
    id: 8,
    name: 'Self-approved deposit request on create',
    operation: 'create',
    path: '/transactions/tx_self_approve',
    auth: { uid: 'member_1', email: 'm1@example.com', email_verified: true },
    payload: {
      userId: 'member_1',
      username: 'MemberOne',
      type: 'deposit_demo',
      amount: 50000,
      currency: 'PKR',
      status: 'approved_demo',
      method: 'Sandbox Bank',
      reference: 'REF-1',
      adminNote: 'auto',
      isDemo: true,
    },
    expected: 'PERMISSION_DENIED',
    enforcingGate: "incoming().status == 'pending_demo' && incoming().adminNote == ''",
  },
  {
    id: 9,
    name: 'State shortcutting pending transaction to approved',
    operation: 'update',
    path: '/transactions/tx_pending_1',
    auth: { uid: 'member_1', email: 'm1@example.com', email_verified: true },
    payload: {
      status: 'approved_demo',
    },
    expected: 'PERMISSION_DENIED',
    enforcingGate: "incoming().status == 'cancelled_demo' for non-admin owner",
  },
  {
    id: 10,
    name: 'Terminal state resurrection from rejected_demo to pending_demo',
    operation: 'update',
    path: '/transactions/tx_rejected_1',
    auth: { uid: 'member_1', email: 'm1@example.com', email_verified: true },
    payload: {
      status: 'pending_demo',
    },
    expected: 'PERMISSION_DENIED',
    enforcingGate: "existing().status == 'pending_demo' terminal state lock",
  },
  {
    id: 11,
    name: 'Orphaned task completion referencing nonexistent task or invalid ID',
    operation: 'create',
    path: '/users/member_1/taskCompletions/task_does_not_exist$bad',
    auth: { uid: 'member_1', email: 'm1@example.com', email_verified: true },
    payload: {
      userId: 'member_1',
      taskId: 'task_does_not_exist$bad',
      taskTitle: 'Fake Task',
    },
    expected: 'PERMISSION_DENIED',
    enforcingGate: 'isValidId(taskId) && exists(/tasks/$(taskId))',
  },
  {
    id: 12,
    name: 'Backdated client timestamp forgery on transaction create',
    operation: 'create',
    path: '/transactions/tx_backdated',
    auth: { uid: 'member_1', email: 'm1@example.com', email_verified: true },
    payload: {
      userId: 'member_1',
      username: 'MemberOne',
      type: 'deposit_demo',
      amount: 100,
      currency: 'PKR',
      status: 'pending_demo',
      method: 'Sandbox Bank',
      reference: 'OLD',
      adminNote: '',
      isDemo: true,
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
    enforcingGate: 'incoming().createdAt == request.time',
  },
];
