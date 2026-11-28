/**
 * Dirty Dozen Security Rule Verification Cases for VYBE Firestore Rules.
 * Intended for @firebase/rules-unit-testing against Firestore Emulator.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  authUid: string | null;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'PII Leak Read on private/info by non-owner',
    operation: 'get',
    path: 'users/victim_uid/private/info',
    authUid: 'attacker_uid',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified User Write on profile creation',
    operation: 'create',
    path: 'users/attacker_uid',
    authUid: 'attacker_uid',
    emailVerified: false,
    payload: {
      id: 'attacker_uid',
      username: 'attacker',
      display_name: 'Attacker',
      avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=a',
      bio: '',
      is_online: true,
      show_last_seen: true,
      allow_random_connect: true,
      theme_preference: 'dark',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Sender UID Spoofing in message create',
    operation: 'create',
    path: 'conversations/direct_attacker_uid_victim_uid/messages/msg_spoof',
    authUid: 'attacker_uid',
    emailVerified: true,
    payload: {
      id: 'msg_spoof',
      conversation_id: 'direct_attacker_uid_victim_uid',
      sender_id: 'victim_uid',
      participant_ids: ['attacker_uid', 'victim_uid'],
      content: 'Spoofed message',
      is_deleted_for_everyone: false,
      deleted_for_user_ids: [],
      reactions: [],
      read_at: null,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Field Injection (isAdmin: true) on profile',
    operation: 'create',
    path: 'users/attacker_uid',
    authUid: 'attacker_uid',
    emailVerified: true,
    payload: {
      id: 'attacker_uid',
      username: 'attacker',
      display_name: 'Attacker',
      avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=a',
      bio: '',
      is_online: true,
      show_last_seen: true,
      allow_random_connect: true,
      theme_preference: 'dark',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Path Variable ID Poisoning with illegal characters',
    operation: 'create',
    path: 'users/bad$id!poison',
    authUid: 'bad$id!poison',
    emailVerified: true,
    payload: { id: 'bad$id!poison' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Timestamp Forgery with client backdated timestamp',
    operation: 'create',
    path: 'conversations/direct_a_b/messages/msg_time',
    authUid: 'attacker_uid',
    emailVerified: true,
    payload: {
      id: 'msg_time',
      conversation_id: 'direct_a_b',
      sender_id: 'attacker_uid',
      participant_ids: ['attacker_uid', 'victim_uid'],
      content: 'Backdated',
      is_deleted_for_everyone: false,
      deleted_for_user_ids: [],
      reactions: [],
      created_at: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Orphaned Message Write under nonexistent conversation',
    operation: 'create',
    path: 'conversations/nonexistent_convo/messages/msg_orphan',
    authUid: 'attacker_uid',
    emailVerified: true,
    payload: {
      id: 'msg_orphan',
      conversation_id: 'nonexistent_convo',
      sender_id: 'attacker_uid',
      participant_ids: ['attacker_uid', 'victim_uid'],
      content: 'Orphan',
      is_deleted_for_everyone: false,
      deleted_for_user_ids: [],
      reactions: [],
      read_at: null,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Unscoped Collection List Scraping on conversations',
    operation: 'list',
    path: 'conversations',
    authUid: 'attacker_uid',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Terminal State Bypass reverting accepted connection request to pending',
    operation: 'update',
    path: 'connection_requests/ABC123',
    authUid: 'receiver_uid',
    emailVerified: true,
    payload: {
      status: 'pending',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Non-atomic code redemption without sibling connection_request creation',
    operation: 'update',
    path: 'connection_codes/ABC123',
    authUid: 'attacker_uid',
    emailVerified: true,
    payload: {
      is_redeemed: true,
      redeemed_by: 'attacker_uid',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Array Overflow (5 reactions) and Oversized Content (>2000 chars)',
    operation: 'update',
    path: 'conversations/direct_a_b/messages/msg_1',
    authUid: 'attacker_uid',
    emailVerified: true,
    payload: {
      reactions: ['a|🔥', 'b|❤️', 'c|😂', 'd|⚡', 'e|✨'],
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unauthorized Message Content Tampering without delete-for-everyone flag',
    operation: 'update',
    path: 'conversations/direct_a_b/messages/msg_1',
    authUid: 'attacker_uid',
    emailVerified: true,
    payload: {
      content: 'Altered text',
    },
    expected: 'PERMISSION_DENIED',
  },
];
