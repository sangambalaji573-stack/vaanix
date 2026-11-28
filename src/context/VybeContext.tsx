import React, { createContext, useContext, useEffect, useState, useMemo, useCallback, useRef } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  deleteUser,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  writeBatch,
  runTransaction,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType, testConnection, toIsoString } from '../lib/firebase';
import { Profile, Conversation, Message, MessageReaction, ConnectionRequest } from '../types/database';
import {
  getNotificationPermission,
  requestNotificationPermission as reqNotifPermission,
  isAppInBackground,
  sendBrowserPushNotification,
  getNotificationsEnabledPreference,
  setNotificationsEnabledPreference,
  getNotificationSoundPreference,
  setNotificationSoundPreference,
  NotificationPermissionState,
} from '../lib/notificationService';
import { ToastNotificationData } from '../components/InAppNotificationToast';

const ALPHANUM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function makeRandomCode(len = 6): string {
  let code = '';
  for (let i = 0; i < len; i++) {
    code += ALPHANUM_CODE_CHARS.charAt(Math.floor(Math.random() * ALPHANUM_CODE_CHARS.length));
  }
  return code;
}

function makeDirectConvoId(uidA: string, uidB: string): string {
  const [first, second] = [uidA, uidB].sort();
  return `direct_${first}_${second}`;
}

function makeRandomConvoId(uidA: string, uidB: string): string {
  const [first, second] = [uidA, uidB].sort();
  return `random_${first}_${second}_${Date.now().toString(36)}`;
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).substring(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function sanitizeUsernameBase(raw: string): string {
  const cleaned = raw.toLowerCase().replace(/[^a-z0-9_]/g, '');
  if (cleaned.length >= 3) return cleaned.slice(0, 18);
  return 'vaanix';
}

function parseReactions(rawList: unknown, messageId: string): MessageReaction[] {
  if (!Array.isArray(rawList)) return [];
  const results: MessageReaction[] = [];
  for (const item of rawList) {
    if (typeof item !== 'string') continue;
    const sep = item.indexOf('|');
    if (sep <= 0) continue;
    const userId = item.slice(0, sep);
    const emoji = item.slice(sep + 1);
    if (!userId || !emoji) continue;
    results.push({
      id: `${messageId}_${userId}`,
      message_id: messageId,
      user_id: userId,
      emoji,
    });
  }
  return results;
}

export interface AuthUser {
  id: string;
  email?: string;
  displayName?: string | null;
}

interface VybeContextType {
  user: AuthUser | null;
  profile: Profile | null;
  conversations: Conversation[];
  activeConversation: Conversation | null;
  messages: Message[];
  connectionRequests: ConnectionRequest[];
  savedNames: Record<string, string>;
  blockedUserIds: string[];
  blockedProfiles: Record<string, Profile>;
  theme: 'dark' | 'light';
  isConnectingRandom: boolean;
  loading: boolean;
  currentScreen: string;
  notificationPermission: NotificationPermissionState;
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  inAppToast: ToastNotificationData | null;
  requestNotificationPermission: () => Promise<NotificationPermissionState>;
  toggleNotifications: (enabled: boolean) => void;
  toggleNotificationSound: (enabled: boolean) => void;
  dismissToast: () => void;
  sendTestNotification: (delaySeconds?: number) => void;
  openConversationById: (convoId: string) => void;
  setCurrentScreen: (screen: string) => void;
  setActiveConversation: (convo: Conversation | null) => void;
  setTheme: (theme: 'dark' | 'light') => void;
  signInWithGoogle: () => Promise<{ success: boolean; error?: string }>;
  fetchProfile: () => Promise<void>;
  updateProfile: (updates: {
    username?: string;
    display_name?: string;
    bio?: string;
    avatar_url?: string;
  }) => Promise<{ success: boolean; message?: string }>;
  updatePrivacy: (updates: {
    show_last_seen?: boolean;
    allow_random_connect?: boolean;
    theme_preference?: 'dark' | 'light';
  }) => Promise<boolean>;
  fetchConversations: () => Promise<void>;
  fetchMessages: (convoId: string) => Promise<void>;
  sendMessage: (content: string) => Promise<boolean>;
  toggleReaction: (messageId: string, emoji: string) => Promise<boolean>;
  deleteMessage: (messageId: string, action: 'from_mine' | 'from_both') => Promise<boolean>;
  clearConversationChat: (convoId: string) => Promise<boolean>;
  saveCustomName: (friendId: string, customName: string) => Promise<boolean>;
  toggleFavourite: (convoId: string) => Promise<boolean>;
  generateNewCode: () => Promise<string | null>;
  redeemCode: (code: string) => Promise<{ success: boolean; message?: string }>;
  acceptRequest: (requestId: string) => Promise<boolean>;
  rejectRequest: (requestId: string) => Promise<boolean>;
  startRandomConnect: () => Promise<string | null>;
  leaveRandomConnect: () => Promise<void>;
  blockUser: (targetUserId: string) => Promise<boolean>;
  unblockUser: (targetUserId: string) => Promise<boolean>;
  reportUser: (reportedUserId: string, reason: string, details: string) => Promise<boolean>;
  saveRandomPeerToChats: (peerId: string, customName?: string) => Promise<boolean>;
  deleteAccount: () => Promise<boolean>;
  signOut: () => Promise<void>;
}

const VybeContext = createContext<VybeContextType | null>(null);

export const VybeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [connectionRequests, setConnectionRequests] = useState<ConnectionRequest[]>([]);
  const [savedNames, setSavedNames] = useState<Record<string, string>>({});
  const [blockedUserIds, setBlockedUserIds] = useState<string[]>([]);
  const [blockedProfiles, setBlockedProfiles] = useState<Record<string, Profile>>({});
  const [favouriteIds, setFavouriteIds] = useState<Set<string>>(new Set());
  const [peerProfiles, setPeerProfiles] = useState<Record<string, Profile>>({});
  const [clearedAtMap, setClearedAtMap] = useState<Record<string, string | null>>({});
  const [rawConversations, setRawConversations] = useState<any[]>([]);
  const [rawActiveMessages, setRawActiveMessages] = useState<Message[]>([]);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [isConnectingRandom, setIsConnectingRandom] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentScreen, setCurrentScreen] = useState('welcome');
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermissionState>(getNotificationPermission());
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(getNotificationsEnabledPreference());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(getNotificationSoundPreference());
  const [inAppToast, setInAppToast] = useState<ToastNotificationData | null>(null);

  const peerProfilesRef = useRef<Record<string, Profile>>({});
  peerProfilesRef.current = peerProfiles;

  const conversationsRef = useRef<Conversation[]>([]);
  conversationsRef.current = conversations;

  const activeConversationRef = useRef<Conversation | null>(null);
  activeConversationRef.current = activeConversation;

  const savedNamesRef = useRef<Record<string, string>>({});
  savedNamesRef.current = savedNames;

  const currentScreenRef = useRef<string>(currentScreen);
  currentScreenRef.current = currentScreen;

  const prevLastMsgByConvoRef = useRef<Record<string, string | null>>({});
  const initialConvosLoadedRef = useRef(false);

  // Auto-dismiss in-app toast
  useEffect(() => {
    if (!inAppToast) return;
    const timer = setTimeout(() => setInAppToast(null), 4500);
    return () => clearTimeout(timer);
  }, [inAppToast]);

  // Sync notification permission state on mount without triggering gestureless browser prompt
  useEffect(() => {
    setNotificationPermission(getNotificationPermission());
  }, []);

  // Helper: fetch and cache a public user profile
  const ensurePeerProfile = useCallback(async (peerUid: string): Promise<Profile | undefined> => {
    if (!peerUid) return undefined;
    if (peerProfilesRef.current[peerUid]) return peerProfilesRef.current[peerUid];
    const path = `users/${peerUid}`;
    try {
      const snap = await getDoc(doc(db, 'users', peerUid));
      if (!snap.exists()) return undefined;
      const d = snap.data();
      const prof: Profile = {
        id: d.id,
        username: d.username,
        display_name: d.display_name,
        avatar_url: d.avatar_url,
        bio: d.bio || '',
        is_online: Boolean(d.is_online),
        last_seen: toIsoString(d.last_seen),
        show_last_seen: Boolean(d.show_last_seen),
        allow_random_connect: Boolean(d.allow_random_connect),
        theme_preference: d.theme_preference === 'light' ? 'light' : 'dark',
        created_at: toIsoString(d.created_at),
        updated_at: toIsoString(d.updated_at),
      };
      setPeerProfiles((prev) => ({ ...prev, [peerUid]: prof }));
      return prof;
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }, []);

  // Ensure initial Firestore user profile & private PII doc exist on login
  const bootstrapUserInFirestore = useCallback(async (fbUser: FirebaseUser) => {
    const uid = fbUser.uid;
    const userRef = doc(db, 'users', uid);
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        await updateDoc(userRef, {
          is_online: true,
          last_seen: serverTimestamp(),
          updated_at: serverTimestamp(),
        });
        return;
      }

      // First-time user setup: choose a unique username
      const base = sanitizeUsernameBase(fbUser.displayName || fbUser.email?.split('@')[0] || 'vaanix');
      let chosenUsername = `${base}_${uid.slice(0, 4).toLowerCase()}`.replace(/[^a-z0-9_]/g, 'x').slice(0, 24);
      const unameSnap = await getDoc(doc(db, 'usernames', chosenUsername));
      if (unameSnap.exists()) {
        chosenUsername = `${base.slice(0, 14)}_${Math.random().toString(36).substring(2, 6)}`.slice(0, 24);
      }

      const displayName = (fbUser.displayName || chosenUsername).trim().slice(0, 50) || 'Vaanix User';
      const avatarUrl = `https://api.dicebear.com/7.x/bottts/svg?seed=robot_boy_${uid.slice(0, 8)}`;

      const batch = writeBatch(db);
      batch.set(userRef, {
        id: uid,
        username: chosenUsername,
        display_name: displayName,
        avatar_url: avatarUrl,
        bio: 'Chatting on Vaanix ✨',
        is_online: true,
        last_seen: serverTimestamp(),
        show_last_seen: true,
        allow_random_connect: true,
        theme_preference: 'dark',
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
      batch.set(doc(db, 'usernames', chosenUsername), {
        username: chosenUsername,
        user_id: uid,
        created_at: serverTimestamp(),
      });
      batch.set(doc(db, 'users', uid, 'private', 'info'), {
        user_id: uid,
        email: (fbUser.email || '').slice(0, 254),
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setAuthReady(false);
        setProfile(null);
        setConversations([]);
        setRawConversations([]);
        setActiveConversation(null);
        setMessages([]);
        setConnectionRequests([]);
        setSavedNames({});
        setBlockedUserIds([]);
        setBlockedProfiles({});
        setFavouriteIds(new Set());
        setPeerProfiles({});
        setClearedAtMap({});
        initialConvosLoadedRef.current = false;
        prevLastMsgByConvoRef.current = {};
        setCurrentScreen('welcome');
        setLoading(false);
        return;
      }

      testConnection();
      await bootstrapUserInFirestore(fbUser);
      setUser({
        id: fbUser.uid,
        email: fbUser.email ?? undefined,
        displayName: fbUser.displayName,
      });
      setAuthReady(true);
      setCurrentScreen((prev) =>
        ['welcome', 'login', 'register', 'otp_verify'].includes(prev) ? 'home' : prev
      );
      setLoading(false);
    });

    return () => unsub();
  }, [bootstrapUserInFirestore]);

  // Online/offline presence updates on visibility change
  useEffect(() => {
    if (!authReady || !user?.id) return;
    const uid = user.id;

    const handleVisibility = () => {
      if (!auth.currentUser) return;
      const online = document.visibilityState === 'visible';
      updateDoc(doc(db, 'users', uid), {
        is_online: online,
        last_seen: serverTimestamp(),
        updated_at: serverTimestamp(),
      }).catch(() => {});
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [authReady, user?.id]);

  // Subscribe to current user profile
  useEffect(() => {
    if (!authReady || !user?.id) return;
    const path = `users/${user.id}`;
    return onSnapshot(
      doc(db, 'users', user.id),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        const prof: Profile = {
          id: d.id,
          username: d.username,
          display_name: d.display_name,
          avatar_url: d.avatar_url,
          bio: d.bio || '',
          is_online: Boolean(d.is_online),
          last_seen: toIsoString(d.last_seen),
          show_last_seen: Boolean(d.show_last_seen),
          allow_random_connect: Boolean(d.allow_random_connect),
          theme_preference: d.theme_preference === 'light' ? 'light' : 'dark',
          created_at: toIsoString(d.created_at),
          updated_at: toIsoString(d.updated_at),
        };
        setProfile(prof);
        setTheme(prof.theme_preference);
      },
      (err) => handleFirestoreError(err, OperationType.GET, path)
    );
  }, [authReady, user?.id]);

  // Subscribe to saved_names, favourites, blocked, connection_requests
  useEffect(() => {
    if (!authReady || !user?.id) return;
    const uid = user.id;

    const unsubNames = onSnapshot(
      query(collection(db, 'users', uid, 'saved_names'), where('user_id', '==', uid)),
      (snap) => {
        const next: Record<string, string> = {};
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (d.friend_id && d.custom_name) {
            next[d.friend_id] = d.custom_name;
          }
        });
        setSavedNames(next);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/saved_names`)
    );

    const unsubFavs = onSnapshot(
      query(collection(db, 'users', uid, 'favourites'), where('user_id', '==', uid)),
      (snap) => {
        const next = new Set<string>();
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (d.conversation_id) next.add(d.conversation_id);
        });
        setFavouriteIds(next);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/favourites`)
    );

    const unsubBlocked = onSnapshot(
      query(collection(db, 'users', uid, 'blocked'), where('blocker_id', '==', uid)),
      async (snap) => {
        const ids: string[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (d.blocked_id) ids.push(d.blocked_id);
        });
        setBlockedUserIds(ids);

        const profMap: Record<string, Profile> = {};
        for (const bId of ids) {
          const prof = await ensurePeerProfile(bId);
          if (prof) profMap[bId] = prof;
        }
        setBlockedProfiles(profMap);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/blocked`)
    );

    const unsubReqs = onSnapshot(
      query(collection(db, 'connection_requests'), where('receiver_id', '==', uid)),
      async (snap) => {
        const pendingReqs: ConnectionRequest[] = [];
        for (const docSnap of snap.docs) {
          const d = docSnap.data();
          if (d.status !== 'pending') continue;
          const senderProfile = await ensurePeerProfile(d.sender_id);
          pendingReqs.push({
            id: d.id,
            sender_id: d.sender_id,
            receiver_id: d.receiver_id,
            code_used: d.code_used,
            status: d.status,
            created_at: toIsoString(d.created_at),
            updated_at: toIsoString(d.updated_at),
            sender_profile: senderProfile,
          });
        }
        pendingReqs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        setConnectionRequests(pendingReqs);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'connection_requests')
    );

    return () => {
      unsubNames();
      unsubFavs();
      unsubBlocked();
      unsubReqs();
    };
  }, [authReady, user?.id, ensurePeerProfile]);

  const openConversationById = useCallback(
    (convoId: string) => {
      const target = conversationsRef.current.find((c) => c.id === convoId);
      setInAppToast(null);
      if (target) {
        setActiveConversation(target);
        setCurrentScreen(target.type === 'random' ? 'random_chat' : 'chat');
      }
    },
    []
  );

  // Subscribe to conversations list in real time
  useEffect(() => {
    if (!authReady || !user?.id) return;
    const uid = user.id;

    const unsubConvos = onSnapshot(
      query(collection(db, 'conversations'), where('participant_ids', 'array-contains', uid)),
      async (snap) => {
        const docsData = snap.docs.map((d) => d.data());
        setRawConversations(docsData);

        // Fetch missing peer profiles and participant clear-history metadata
        const peerIds = new Set<string>();
        for (const c of docsData) {
          const parts = Array.isArray(c.participant_ids) ? c.participant_ids : [];
          const peerId = parts.find((p: string) => p !== uid);
          if (peerId) peerIds.add(peerId);
        }
        await Promise.all(Array.from(peerIds).map((pid) => ensurePeerProfile(pid)));

        const clearedUpdates: Record<string, string | null> = {};
        await Promise.all(
          docsData.map(async (c) => {
            try {
              const pSnap = await getDoc(doc(db, 'conversations', c.id, 'participants', uid));
              if (pSnap.exists()) {
                const pd = pSnap.data();
                clearedUpdates[c.id] = pd.cleared_history_at ? toIsoString(pd.cleared_history_at) : null;
              }
            } catch {
              // Participant doc might still be settling
            }
          })
        );
        setClearedAtMap((prev) => ({ ...prev, ...clearedUpdates }));

        // Dispatch real-time browser & in-app push notifications for newly received messages
        if (initialConvosLoadedRef.current) {
          for (const c of docsData) {
            const prevMsgId = prevLastMsgByConvoRef.current[c.id];
            const newMsgId = c.last_message_id || null;
            if (
              newMsgId &&
              newMsgId !== prevMsgId &&
              c.last_message_sender_id &&
              c.last_message_sender_id !== uid &&
              !c.last_message_deleted
            ) {
              const isBg = isAppInBackground();
              const isOtherConvo =
                !activeConversationRef.current ||
                activeConversationRef.current.id !== c.id ||
                (currentScreenRef.current !== 'chat' && currentScreenRef.current !== 'random_chat');

              if (isBg || isOtherConvo) {
                const senderId = c.last_message_sender_id as string;
                const peer = peerProfilesRef.current[senderId] || (await ensurePeerProfile(senderId));
                const customNick = savedNamesRef.current[senderId];
                const displayName =
                  customNick || peer?.display_name || peer?.username || 'New message on Vaanix';
                const bodyText = c.last_message_content || 'Sent you a message';

                sendBrowserPushNotification({
                  title: displayName,
                  body: bodyText,
                  avatarUrl: peer?.avatar_url,
                  conversationId: c.id,
                  onClick: () => openConversationById(c.id),
                });

                setInAppToast({
                  title: displayName,
                  body: bodyText,
                  avatarUrl: peer?.avatar_url,
                  conversationId: c.id,
                });
              }
            }
          }
        }

        const nextLastMap: Record<string, string | null> = {};
        for (const c of docsData) {
          nextLastMap[c.id] = c.last_message_id || null;
        }
        prevLastMsgByConvoRef.current = nextLastMap;
        initialConvosLoadedRef.current = true;
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'conversations')
    );

    return () => unsubConvos();
  }, [authReady, user?.id, ensurePeerProfile, openConversationById]);

  // Subscribe to peer profile updates in real time so online status / avatars update live
  const peerIdsKey = useMemo(() => {
    if (!user?.id) return '';
    const ids = new Set<string>();
    for (const c of rawConversations) {
      const peerId = (c.participant_ids || []).find((p: string) => p !== user.id);
      if (peerId) ids.add(peerId);
    }
    return Array.from(ids).sort().join(',');
  }, [rawConversations, user?.id]);

  useEffect(() => {
    if (!authReady || !peerIdsKey) return;
    const ids = peerIdsKey.split(',').filter(Boolean);
    const unsubs = ids.map((pid) =>
      onSnapshot(
        doc(db, 'users', pid),
        (snap) => {
          if (!snap.exists()) return;
          const d = snap.data();
          const prof: Profile = {
            id: d.id,
            username: d.username,
            display_name: d.display_name,
            avatar_url: d.avatar_url,
            bio: d.bio || '',
            is_online: Boolean(d.is_online),
            last_seen: toIsoString(d.last_seen),
            show_last_seen: Boolean(d.show_last_seen),
            allow_random_connect: Boolean(d.allow_random_connect),
            theme_preference: d.theme_preference === 'light' ? 'light' : 'dark',
            created_at: toIsoString(d.created_at),
            updated_at: toIsoString(d.updated_at),
          };
          setPeerProfiles((prev) => ({ ...prev, [pid]: prof }));
        },
        (err) => handleFirestoreError(err, OperationType.GET, `users/${pid}`)
      )
    );

    return () => unsubs.forEach((u) => u());
  }, [authReady, peerIdsKey]);

  // Compose final sorted conversations list
  useEffect(() => {
    if (!user?.id) return;
    const uid = user.id;

    const list: Conversation[] = rawConversations
      .map((c) => {
        const parts: string[] = Array.isArray(c.participant_ids) ? c.participant_ids : [];
        const peerId = parts.find((p) => p !== uid) || '';
        if (blockedUserIds.includes(peerId)) return null;

        const peerProf = peerProfiles[peerId];
        const clearedAt = clearedAtMap[c.id];
        const lastMsgAtIso = c.last_message_at ? toIsoString(c.last_message_at) : null;
        const isClearedAfterLast =
          clearedAt && lastMsgAtIso ? new Date(lastMsgAtIso).getTime() <= new Date(clearedAt).getTime() : false;

        const lastMessage: Message | undefined =
          c.last_message_id && !isClearedAfterLast
            ? {
                id: c.last_message_id,
                conversation_id: c.id,
                sender_id: c.last_message_sender_id || '',
                content: c.last_message_content || '',
                is_deleted_for_everyone: Boolean(c.last_message_deleted),
                delivered_at: lastMsgAtIso,
                read_at: null,
                created_at: lastMsgAtIso || toIsoString(c.updated_at),
              }
            : undefined;

        return {
          id: c.id,
          type: c.type,
          participant_ids: parts,
          created_at: toIsoString(c.created_at),
          updated_at: toIsoString(c.updated_at),
          is_favourite: favouriteIds.has(c.id),
          peer_profile: peerProf,
          last_message: lastMessage,
        } as Conversation;
      })
      .filter(Boolean) as Conversation[];

    list.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
    setConversations(list);

    setActiveConversation((prevActive) => {
      if (!prevActive) return null;
      const prevPeerId =
        prevActive.peer_profile?.id ||
        (prevActive.participant_ids || []).find((p) => p !== uid) ||
        '';
      if (prevPeerId && blockedUserIds.includes(prevPeerId)) {
        return null;
      }
      const updated = list.find((c) => c.id === prevActive.id);
      if (!updated) {
        const refreshedPeer = prevPeerId ? peerProfiles[prevPeerId] || prevActive.peer_profile : prevActive.peer_profile;
        if (refreshedPeer !== prevActive.peer_profile) {
          return { ...prevActive, peer_profile: refreshedPeer };
        }
        return prevActive;
      }
      if (
        prevActive.updated_at === updated.updated_at &&
        prevActive.type === updated.type &&
        prevActive.is_favourite === updated.is_favourite &&
        prevActive.peer_profile?.is_online === updated.peer_profile?.is_online &&
        prevActive.peer_profile?.display_name === updated.peer_profile?.display_name &&
        prevActive.peer_profile?.username === updated.peer_profile?.username &&
        prevActive.peer_profile?.avatar_url === updated.peer_profile?.avatar_url &&
        prevActive.last_message?.id === updated.last_message?.id &&
        prevActive.last_message?.is_deleted_for_everyone === updated.last_message?.is_deleted_for_everyone
      ) {
        return prevActive;
      }
      return updated;
    });
  }, [rawConversations, user?.id, blockedUserIds, peerProfiles, favouriteIds, clearedAtMap]);

  // Real-time messages subscription for activeConversation
  useEffect(() => {
    if (!authReady || !user?.id || !activeConversation?.id) {
      setRawActiveMessages([]);
      setMessages([]);
      return;
    }

    const uid = user.id;
    const convoId = activeConversation.id;

    const unsubParticipant = onSnapshot(
      doc(db, 'conversations', convoId, 'participants', uid),
      (pSnap) => {
        if (pSnap.exists()) {
          const pd = pSnap.data();
          const clearedIso = pd.cleared_history_at ? toIsoString(pd.cleared_history_at) : null;
          setClearedAtMap((prev) => ({ ...prev, [convoId]: clearedIso }));
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `conversations/${convoId}/participants/${uid}`)
    );

    const msgQuery = query(
      collection(db, 'conversations', convoId, 'messages'),
      where('participant_ids', 'array-contains', uid)
    );

    const unsubMessages = onSnapshot(
      msgQuery,
      (snap) => {
        const mapped: Message[] = [];
        const unreadToAck: string[] = [];

        snap.forEach((mDoc) => {
          const d = mDoc.data();
          const createdIso = toIsoString(d.created_at);
          const deletedFor: string[] = Array.isArray(d.deleted_for_user_ids) ? d.deleted_for_user_ids : [];
          if (deletedFor.includes(uid)) {
            return;
          }

          if (
            d.sender_id !== uid &&
            !d.read_at &&
            (currentScreenRef.current === 'chat' || currentScreenRef.current === 'random_chat')
          ) {
            unreadToAck.push(d.id);
          }

          mapped.push({
            id: d.id,
            conversation_id: d.conversation_id,
            sender_id: d.sender_id,
            participant_ids: d.participant_ids,
            content: d.content,
            is_deleted_for_everyone: Boolean(d.is_deleted_for_everyone),
            deleted_for_user_ids: deletedFor,
            delivered_at: d.delivered_at ? toIsoString(d.delivered_at) : null,
            read_at: d.read_at ? toIsoString(d.read_at) : null,
            created_at: createdIso,
            updated_at: d.updated_at ? toIsoString(d.updated_at) : undefined,
            reactions: parseReactions(d.reactions, d.id),
          });
        });

        mapped.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
        setRawActiveMessages(mapped);

        // Acknowledge read receipts in real time (bounded below Firestore 500-op batch limit)
        if (unreadToAck.length > 0) {
          const batch = writeBatch(db);
          for (const mId of unreadToAck.slice(0, 450)) {
            batch.update(doc(db, 'conversations', convoId, 'messages', mId), {
              read_at: serverTimestamp(),
              updated_at: serverTimestamp(),
            });
          }
          batch.commit().catch(() => {});
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `conversations/${convoId}/messages`)
    );

    return () => {
      unsubParticipant();
      unsubMessages();
    };
  }, [authReady, user?.id, activeConversation?.id]);

  // Keep visible messages synchronized with cleared_history_at even if participant doc arrives after messages
  useEffect(() => {
    const convoId = activeConversation?.id;
    if (!convoId) {
      setMessages([]);
      return;
    }
    const clearedAt = clearedAtMap[convoId];
    if (!clearedAt) {
      setMessages(rawActiveMessages);
      return;
    }
    const clearedTime = new Date(clearedAt).getTime();
    setMessages(rawActiveMessages.filter((m) => new Date(m.created_at).getTime() > clearedTime));
  }, [rawActiveMessages, activeConversation?.id, clearedAtMap]);

  // Real-time Find My Vibe matchmaking listener when waiting in queue
  useEffect(() => {
    if (!authReady || !user?.id || !isConnectingRandom) return;
    const uid = user.id;

    const unsubQueue = onSnapshot(
      doc(db, 'random_queue', uid),
      async (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        if (d.status === 'matched' && d.matched_conversation_id) {
          const convoId = d.matched_conversation_id as string;
          try {
            const cSnap = await getDoc(doc(db, 'conversations', convoId));
            if (cSnap.exists()) {
              const cd = cSnap.data();
              const peerId = (cd.participant_ids || []).find((p: string) => p !== uid) || '';
              const peerProf = await ensurePeerProfile(peerId);
              const fullConvo: Conversation = {
                id: cd.id,
                type: cd.type,
                participant_ids: cd.participant_ids,
                created_at: toIsoString(cd.created_at),
                updated_at: toIsoString(cd.updated_at),
                peer_profile: peerProf,
              };
              setActiveConversation(fullConvo);
              setIsConnectingRandom(false);
              setCurrentScreen('random_chat');
              deleteDoc(doc(db, 'random_queue', uid)).catch(() => {});
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.GET, `conversations/${convoId}`);
          }
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `random_queue/${uid}`)
    );

    return () => unsubQueue();
  }, [authReady, user?.id, isConnectingRandom, ensurePeerProfile]);

  // Cancel active random matchmaking if user navigates away or closes the tab
  useEffect(() => {
    if (!authReady || !user?.id || !isConnectingRandom) return;
    const uid = user.id;

    if (currentScreen !== 'random_connect') {
      setIsConnectingRandom(false);
      deleteDoc(doc(db, 'random_queue', uid)).catch(() => {});
      return;
    }

    const handlePageHide = () => {
      deleteDoc(doc(db, 'random_queue', uid)).catch(() => {});
    };

    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handlePageHide);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handlePageHide);
    };
  }, [authReady, user?.id, isConnectingRandom, currentScreen]);

  // Actions
  const signInWithGoogle = async (): Promise<{ success: boolean; error?: string }> => {
    try {
      await signInWithPopup(auth, googleProvider);
      return { success: true };
    } catch (err: any) {
      const msg = err?.message || 'Google sign-in failed.';
      return { success: false, error: msg };
    }
  };

  const fetchProfile = useCallback(async () => {
    if (!user?.id) return;
    const path = `users/${user.id}`;
    try {
      const snap = await getDoc(doc(db, 'users', user.id));
      if (snap.exists()) {
        const d = snap.data();
        setProfile({
          id: d.id,
          username: d.username,
          display_name: d.display_name,
          avatar_url: d.avatar_url,
          bio: d.bio || '',
          is_online: Boolean(d.is_online),
          last_seen: toIsoString(d.last_seen),
          show_last_seen: Boolean(d.show_last_seen),
          allow_random_connect: Boolean(d.allow_random_connect),
          theme_preference: d.theme_preference === 'light' ? 'light' : 'dark',
          created_at: toIsoString(d.created_at),
          updated_at: toIsoString(d.updated_at),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }, [user?.id]);

  const updateProfile = async (updates: {
    username?: string;
    display_name?: string;
    bio?: string;
    avatar_url?: string;
  }): Promise<{ success: boolean; message?: string }> => {
    if (!user?.id || !profile) return { success: false, message: 'Not authenticated.' };
    const uid = user.id;

    const nextUsername = (updates.username ?? profile.username).toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24);
    if (nextUsername.length < 3) {
      return { success: false, message: 'Username must be at least 3 characters (letters, numbers, underscores).' };
    }
    const nextDisplay = (updates.display_name ?? profile.display_name).trim().slice(0, 50);
    if (!nextDisplay) {
      return { success: false, message: 'Display name cannot be empty.' };
    }
    const nextBio = (updates.bio ?? profile.bio).trim().slice(0, 140);
    const nextAvatar = (updates.avatar_url ?? profile.avatar_url).trim().slice(0, 300) || profile.avatar_url;

    try {
      const batch = writeBatch(db);
      if (nextUsername !== profile.username) {
        const existingUname = await getDoc(doc(db, 'usernames', nextUsername));
        if (existingUname.exists() && existingUname.data().user_id !== uid) {
          return { success: false, message: `Username @${nextUsername} is already taken.` };
        }
        batch.delete(doc(db, 'usernames', profile.username));
        batch.set(doc(db, 'usernames', nextUsername), {
          username: nextUsername,
          user_id: uid,
          created_at: serverTimestamp(),
        });
      }

      batch.update(doc(db, 'users', uid), {
        username: nextUsername,
        display_name: nextDisplay,
        bio: nextBio,
        avatar_url: nextAvatar,
        updated_at: serverTimestamp(),
      });
      await batch.commit();
      return { success: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const updatePrivacy = async (updates: {
    show_last_seen?: boolean;
    allow_random_connect?: boolean;
    theme_preference?: 'dark' | 'light';
  }): Promise<boolean> => {
    if (!user?.id) return false;
    const path = `users/${user.id}`;
    try {
      await updateDoc(doc(db, 'users', user.id), {
        ...updates,
        updated_at: serverTimestamp(),
      });
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const fetchConversations = useCallback(async () => {
    // Conversations stay synced automatically via onSnapshot
  }, []);

  const fetchMessages = useCallback(async (_convoId: string) => {
    // Active conversation messages stay synced automatically via onSnapshot
  }, []);

  const sendMessage = async (content: string): Promise<boolean> => {
    if (!user?.id || !activeConversation) return false;
    const trimmed = content.trim().slice(0, 2000);
    if (!trimmed) return false;

    const uid = user.id;
    const convoId = activeConversation.id;
    const participantIds =
      activeConversation.participant_ids && activeConversation.participant_ids.length === 2
        ? activeConversation.participant_ids
        : [uid, activeConversation.peer_profile?.id || ''].filter(Boolean).sort();

    if (participantIds.length !== 2) return false;

    const msgId = makeDocId('msg');
    const msgRef = doc(db, 'conversations', convoId, 'messages', msgId);
    const convoRef = doc(db, 'conversations', convoId);

    try {
      const batch = writeBatch(db);
      batch.set(msgRef, {
        id: msgId,
        conversation_id: convoId,
        sender_id: uid,
        participant_ids: participantIds,
        content: trimmed,
        is_deleted_for_everyone: false,
        deleted_for_user_ids: [],
        reactions: [],
        delivered_at: serverTimestamp(),
        read_at: null,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
      batch.update(convoRef, {
        last_message_id: msgId,
        last_message_content: trimmed,
        last_message_sender_id: uid,
        last_message_deleted: false,
        last_message_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
      await batch.commit();
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `conversations/${convoId}/messages/${msgId}`);
    }
  };

  const toggleReaction = async (messageId: string, emoji: string): Promise<boolean> => {
    if (!user?.id || !activeConversation) return false;
    const uid = user.id;
    const convoId = activeConversation.id;
    const msgRef = doc(db, 'conversations', convoId, 'messages', messageId);

    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(msgRef);
        if (!snap.exists()) return;
        const data = snap.data();
        if (data.is_deleted_for_everyone) return;
        const current: string[] = Array.isArray(data.reactions) ? data.reactions : [];
        const existingIdx = current.findIndex((r) => typeof r === 'string' && r.startsWith(`${uid}|`));
        let next = [...current];

        if (existingIdx >= 0) {
          if (current[existingIdx] === `${uid}|${emoji}`) {
            next.splice(existingIdx, 1);
          } else {
            next[existingIdx] = `${uid}|${emoji}`;
          }
        } else {
          if (next.length < 2) {
            next.push(`${uid}|${emoji}`);
          }
        }

        tx.update(msgRef, {
          reactions: next,
          updated_at: serverTimestamp(),
        });
      });
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `conversations/${convoId}/messages/${messageId}`);
    }
  };

  const deleteMessage = async (messageId: string, action: 'from_mine' | 'from_both'): Promise<boolean> => {
    if (!user?.id || !activeConversation) return false;
    const uid = user.id;
    const convoId = activeConversation.id;
    const msgRef = doc(db, 'conversations', convoId, 'messages', messageId);
    const convoRef = doc(db, 'conversations', convoId);

    try {
      await runTransaction(db, async (tx) => {
        const [snap, convoSnap] = await Promise.all([tx.get(msgRef), tx.get(convoRef)]);
        if (!snap.exists()) return;
        const data = snap.data();

        if (action === 'from_mine') {
          const existingDel: string[] = Array.isArray(data.deleted_for_user_ids) ? data.deleted_for_user_ids : [];
          if (!existingDel.includes(uid) && existingDel.length < 2) {
            tx.update(msgRef, {
              deleted_for_user_ids: [...existingDel, uid],
              updated_at: serverTimestamp(),
            });
          }
        } else if (action === 'from_both') {
          if (!data.is_deleted_for_everyone) {
            tx.update(msgRef, {
              is_deleted_for_everyone: true,
              content: 'This message was deleted',
              reactions: [],
              updated_at: serverTimestamp(),
            });
          }
          if (convoSnap.exists() && convoSnap.data().last_message_id === messageId) {
            tx.update(convoRef, {
              last_message_content: 'This message was deleted',
              last_message_deleted: true,
              updated_at: serverTimestamp(),
            });
          }
        }
      });
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `conversations/${convoId}/messages/${messageId}`);
    }
  };

  const clearConversationChat = async (convoId: string): Promise<boolean> => {
    if (!user?.id) return false;
    const uid = user.id;
    const path = `conversations/${convoId}/participants/${uid}`;
    const participantRef = doc(db, 'conversations', convoId, 'participants', uid);
    try {
      const pSnap = await getDoc(participantRef);
      if (!pSnap.exists()) {
        await setDoc(participantRef, {
          user_id: uid,
          conversation_id: convoId,
          cleared_history_at: null,
          joined_at: serverTimestamp(),
          updated_at: serverTimestamp(),
        });
      }
      await updateDoc(participantRef, {
        cleared_history_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
      setClearedAtMap((prev) => ({ ...prev, [convoId]: new Date().toISOString() }));
      setMessages([]);
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const saveCustomName = async (friendId: string, customName: string): Promise<boolean> => {
    if (!user?.id) return false;
    const cleaned = customName.trim().slice(0, 50);
    if (!cleaned) return false;
    const uid = user.id;
    const ref = doc(db, 'users', uid, 'saved_names', friendId);

    try {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) {
        await updateDoc(ref, {
          custom_name: cleaned,
          updated_at: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          user_id: uid,
          friend_id: friendId,
          custom_name: cleaned,
          created_at: serverTimestamp(),
          updated_at: serverTimestamp(),
        });
      }
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/saved_names/${friendId}`);
    }
  };

  const toggleFavourite = async (convoId: string): Promise<boolean> => {
    if (!user?.id) return false;
    const uid = user.id;
    const favRef = doc(db, 'users', uid, 'favourites', convoId);
    try {
      if (favouriteIds.has(convoId)) {
        await deleteDoc(favRef);
      } else {
        await setDoc(favRef, {
          user_id: uid,
          conversation_id: convoId,
          created_at: serverTimestamp(),
        });
      }
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/favourites/${convoId}`);
    }
  };

  const generateNewCode = async (): Promise<string | null> => {
    if (!user?.id) return null;
    const uid = user.id;

    for (let attempt = 0; attempt < 5; attempt++) {
      const code = makeRandomCode(6);
      const codeRef = doc(db, 'connection_codes', code);
      try {
        const existingSnap = await getDoc(codeRef);
        if (existingSnap.exists()) continue;

        const expiresAt = Timestamp.fromDate(new Date(Date.now() + 10 * 60 * 1000));
        await setDoc(codeRef, {
          code,
          user_id: uid,
          is_redeemed: false,
          redeemed_by: null,
          expires_at: expiresAt,
          created_at: serverTimestamp(),
          updated_at: serverTimestamp(),
        });
        return code;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `connection_codes/${code}`);
      }
    }
    return null;
  };

  const redeemCode = async (rawCode: string): Promise<{ success: boolean; message?: string }> => {
    if (!user?.id) return { success: false, message: 'Sign in required.' };
    const code = rawCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) {
      return { success: false, message: 'Please enter a valid 6-character code.' };
    }

    const uid = user.id;
    const codeRef = doc(db, 'connection_codes', code);
    const reqRef = doc(db, 'connection_requests', code);

    try {
      const snap = await getDoc(codeRef);
      if (!snap.exists()) {
        return { success: false, message: 'Code not found. Check spelling and try again.' };
      }

      const data = snap.data();
      if (data.user_id === uid) {
        return { success: false, message: 'You cannot redeem your own connection code.' };
      }
      if (data.is_redeemed) {
        return { success: false, message: 'This connection code has already been used.' };
      }
      const expiresDate = data.expires_at instanceof Timestamp ? data.expires_at.toDate() : new Date(data.expires_at);
      if (expiresDate.getTime() <= Date.now()) {
        return { success: false, message: 'This connection code has expired.' };
      }

      const batch = writeBatch(db);
      batch.update(codeRef, {
        is_redeemed: true,
        redeemed_by: uid,
        updated_at: serverTimestamp(),
      });
      batch.set(reqRef, {
        id: code,
        sender_id: uid,
        receiver_id: data.user_id,
        code_used: code,
        status: 'pending',
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
      await batch.commit();
      return { success: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `connection_codes/${code}`);
    }
  };

  const acceptRequest = async (requestId: string): Promise<boolean> => {
    if (!user?.id) return false;
    const uid = user.id;
    const reqRef = doc(db, 'connection_requests', requestId);

    try {
      const reqSnap = await getDoc(reqRef);
      if (!reqSnap.exists()) return false;
      const reqData = reqSnap.data();
      if (reqData.status !== 'pending' || reqData.receiver_id !== uid) return false;

      const senderId = reqData.sender_id as string;
      const convoId = makeDirectConvoId(uid, senderId);
      const convoRef = doc(db, 'conversations', convoId);
      const convoAlreadyExists = rawConversations.some((c) => c.id === convoId);

      const batch = writeBatch(db);
      batch.update(reqRef, {
        status: 'accepted',
        updated_at: serverTimestamp(),
      });

      if (!convoAlreadyExists) {
        const participantIds = [uid, senderId].sort();
        batch.set(convoRef, {
          id: convoId,
          type: 'direct',
          participant_ids: participantIds,
          created_by: uid,
          last_message_id: null,
          last_message_content: null,
          last_message_sender_id: null,
          last_message_deleted: false,
          last_message_at: null,
          created_at: serverTimestamp(),
          updated_at: serverTimestamp(),
        });
        batch.set(doc(db, 'conversations', convoId, 'participants', uid), {
          user_id: uid,
          conversation_id: convoId,
          cleared_history_at: null,
          joined_at: serverTimestamp(),
          updated_at: serverTimestamp(),
        });
        batch.set(doc(db, 'conversations', convoId, 'participants', senderId), {
          user_id: senderId,
          conversation_id: convoId,
          cleared_history_at: null,
          joined_at: serverTimestamp(),
          updated_at: serverTimestamp(),
        });
      }

      await batch.commit();
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `connection_requests/${requestId}`);
    }
  };

  const rejectRequest = async (requestId: string): Promise<boolean> => {
    if (!user?.id) return false;
    const path = `connection_requests/${requestId}`;
    try {
      await updateDoc(doc(db, 'connection_requests', requestId), {
        status: 'rejected',
        updated_at: serverTimestamp(),
      });
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const startRandomConnect = async (): Promise<string | null> => {
    if (!user?.id) return null;
    if (profile?.allow_random_connect === false) return null;
    const uid = user.id;
    setIsConnectingRandom(true);

    try {
      // Check waiting pool for an eligible peer (ignore stale entries > 3 mins old)
      const waitingSnap = await getDocs(
        query(collection(db, 'random_queue'), where('status', '==', 'waiting'))
      );

      const staleCutoff = Date.now() - 3 * 60 * 1000;
      const candidates = waitingSnap.docs
        .map((d) => d.data())
        .filter((q) => {
          if (!q.user_id || q.user_id === uid || blockedUserIds.includes(q.user_id)) return false;
          const updatedMs = q.updated_at ? new Date(toIsoString(q.updated_at)).getTime() : 0;
          return updatedMs >= staleCutoff;
        });

      for (const candidate of candidates) {
        const peerId = candidate.user_id as string;
        const candidateProf = await ensurePeerProfile(peerId);
        if (!candidateProf || candidateProf.allow_random_connect === false) {
          continue;
        }
        const convoId = makeRandomConvoId(uid, peerId);
        const peerQueueRef = doc(db, 'random_queue', peerId);
        const convoRef = doc(db, 'conversations', convoId);
        const myQueueRef = doc(db, 'random_queue', uid);

        try {
          const matchedConvoId = await runTransaction(db, async (tx) => {
            const pQueue = await tx.get(peerQueueRef);
            if (!pQueue.exists() || pQueue.data().status !== 'waiting') {
              return null;
            }
            const participantIds = [uid, peerId].sort();
            tx.set(convoRef, {
              id: convoId,
              type: 'random',
              participant_ids: participantIds,
              created_by: uid,
              last_message_id: null,
              last_message_content: null,
              last_message_sender_id: null,
              last_message_deleted: false,
              last_message_at: null,
              created_at: serverTimestamp(),
              updated_at: serverTimestamp(),
            });
            tx.set(doc(db, 'conversations', convoId, 'participants', uid), {
              user_id: uid,
              conversation_id: convoId,
              cleared_history_at: null,
              joined_at: serverTimestamp(),
              updated_at: serverTimestamp(),
            });
            tx.set(doc(db, 'conversations', convoId, 'participants', peerId), {
              user_id: peerId,
              conversation_id: convoId,
              cleared_history_at: null,
              joined_at: serverTimestamp(),
              updated_at: serverTimestamp(),
            });
            tx.update(peerQueueRef, {
              status: 'matched',
              matched_conversation_id: convoId,
              matched_with: uid,
              updated_at: serverTimestamp(),
            });
            return convoId;
          });

          if (matchedConvoId) {
            // Remove self from waiting queue if previously queued
            const mySnap = await getDoc(myQueueRef);
            if (mySnap.exists()) {
              await deleteDoc(myQueueRef);
            }
            const peerProf = await ensurePeerProfile(peerId);
            const fullConvo: Conversation = {
              id: matchedConvoId,
              type: 'random',
              participant_ids: [uid, peerId].sort(),
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
              peer_profile: peerProf,
            };
            setActiveConversation(fullConvo);
            setIsConnectingRandom(false);
            setCurrentScreen('random_chat');
            return matchedConvoId;
          }
        } catch {
          // Candidate was claimed simultaneously by another peer; try next candidate
        }
      }

      // No waiting peer yet: enter the waiting queue and wait for real-time match via onSnapshot
      const myQueueRef = doc(db, 'random_queue', uid);
      const mySnap = await getDoc(myQueueRef);
      if (mySnap.exists()) {
        await updateDoc(myQueueRef, {
          status: 'waiting',
          matched_conversation_id: null,
          matched_with: null,
          updated_at: serverTimestamp(),
        });
      } else {
        await setDoc(myQueueRef, {
          user_id: uid,
          status: 'waiting',
          matched_conversation_id: null,
          matched_with: null,
          created_at: serverTimestamp(),
          updated_at: serverTimestamp(),
        });
      }
      return null;
    } catch (err) {
      setIsConnectingRandom(false);
      handleFirestoreError(err, OperationType.WRITE, `random_queue/${uid}`);
    }
  };

  const leaveRandomConnect = async () => {
    setIsConnectingRandom(false);
    if (!user?.id) return;
    const uid = user.id;
    try {
      const ref = doc(db, 'random_queue', uid);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await deleteDoc(ref);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `random_queue/${uid}`);
    }
  };

  const saveRandomPeerToChats = async (peerId: string, customName?: string): Promise<boolean> => {
    if (!user?.id || !activeConversation) return false;
    const convoId = activeConversation.id;
    try {
      if (activeConversation.type === 'random') {
        await updateDoc(doc(db, 'conversations', convoId), {
          type: 'direct',
          updated_at: serverTimestamp(),
        });
      }
      if (customName?.trim()) {
        await saveCustomName(peerId, customName.trim());
      }
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `conversations/${convoId}`);
    }
  };

  const blockUser = async (targetUserId: string): Promise<boolean> => {
    if (!user?.id || !targetUserId || targetUserId === user.id) return false;
    const uid = user.id;
    const path = `users/${uid}/blocked/${targetUserId}`;
    try {
      await setDoc(doc(db, 'users', uid, 'blocked', targetUserId), {
        blocker_id: uid,
        blocked_id: targetUserId,
        created_at: serverTimestamp(),
      });
      if (activeConversation?.peer_profile?.id === targetUserId) {
        setActiveConversation(null);
        setCurrentScreen('home');
      }
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const unblockUser = async (targetUserId: string): Promise<boolean> => {
    if (!user?.id) return false;
    const uid = user.id;
    const path = `users/${uid}/blocked/${targetUserId}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'blocked', targetUserId));
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const reportUser = async (reportedUserId: string, reason: string, details: string): Promise<boolean> => {
    if (!user?.id || !reportedUserId || reportedUserId === user.id) return false;
    const uid = user.id;
    const reportId = makeDocId('rep');
    const path = `reports/${reportId}`;
    const validReasons = ['harassment', 'bullying', 'spam', 'inappropriate_content', 'suspicious_account'];
    const safeReason = validReasons.includes(reason) ? reason : 'spam';

    try {
      await setDoc(doc(db, 'reports', reportId), {
        id: reportId,
        reporter_id: uid,
        reported_user_id: reportedUserId,
        conversation_id: activeConversation?.id ?? null,
        reason: safeReason,
        details: details.trim().slice(0, 1000),
        created_at: serverTimestamp(),
      });
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const signOut = async () => {
    if (user?.id && profile && auth.currentUser) {
      await updateDoc(doc(db, 'users', user.id), {
        is_online: false,
        last_seen: serverTimestamp(),
        updated_at: serverTimestamp(),
      }).catch(() => {});
    }
    await firebaseSignOut(auth);
    setCurrentScreen('welcome');
  };

  const deleteAccount = async (): Promise<boolean> => {
    if (!user?.id || !auth.currentUser) return false;
    const uid = user.id;
    try {
      const queueSnap = await getDoc(doc(db, 'random_queue', uid));
      const batch = writeBatch(db);
      if (queueSnap.exists()) {
        batch.delete(doc(db, 'random_queue', uid));
      }
      if (profile?.username) {
        batch.delete(doc(db, 'usernames', profile.username));
      }
      batch.delete(doc(db, 'users', uid, 'private', 'info'));
      batch.delete(doc(db, 'users', uid));
      await batch.commit();

      try {
        await deleteUser(auth.currentUser);
      } catch {
        await firebaseSignOut(auth);
      }
      setCurrentScreen('welcome');
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
    }
  };

  const requestNotificationPermission = async (): Promise<NotificationPermissionState> => {
    const res = await reqNotifPermission();
    setNotificationPermission(res);
    return res;
  };

  const toggleNotifications = (enabled: boolean) => {
    setNotificationsEnabled(enabled);
    setNotificationsEnabledPreference(enabled);
  };

  const toggleNotificationSound = (enabled: boolean) => {
    setSoundEnabled(enabled);
    setNotificationSoundPreference(enabled);
  };

  const dismissToast = () => setInAppToast(null);

  const sendTestNotification = (delaySeconds: number = 0) => {
    const dispatch = () => {
      sendBrowserPushNotification({
        title: 'Vaanix Notifications 🔔',
        body: 'Real-time browser notifications and audio chimes are active!',
        avatarUrl: profile?.avatar_url,
        conversationId: conversations[0]?.id || 'test',
        onClick: () => {
          if (conversations[0]) {
            setActiveConversation(conversations[0]);
            setCurrentScreen('chat');
          }
        },
      });
      setInAppToast({
        title: 'Vaanix Notifications 🔔',
        body: 'Real-time browser notifications and audio chimes are active!',
        avatarUrl: profile?.avatar_url,
        conversationId: conversations[0]?.id || 'test',
      });
    };

    if (delaySeconds > 0) {
      setTimeout(dispatch, delaySeconds * 1000);
    } else {
      dispatch();
    }
  };

  const contextValue = useMemo(
    () => ({
      user,
      profile,
      conversations,
      activeConversation,
      messages,
      connectionRequests,
      savedNames,
      blockedUserIds,
      blockedProfiles,
      theme,
      isConnectingRandom,
      loading,
      currentScreen,
      notificationPermission,
      notificationsEnabled,
      soundEnabled,
      inAppToast,
      requestNotificationPermission,
      toggleNotifications,
      toggleNotificationSound,
      dismissToast,
      sendTestNotification,
      openConversationById,
      setCurrentScreen,
      setActiveConversation,
      setTheme,
      signInWithGoogle,
      fetchProfile,
      updateProfile,
      updatePrivacy,
      fetchConversations,
      fetchMessages,
      sendMessage,
      toggleReaction,
      deleteMessage,
      clearConversationChat,
      saveCustomName,
      toggleFavourite,
      generateNewCode,
      redeemCode,
      acceptRequest,
      rejectRequest,
      startRandomConnect,
      leaveRandomConnect,
      blockUser,
      unblockUser,
      reportUser,
      saveRandomPeerToChats,
      deleteAccount,
      signOut,
    }),
    [
      user,
      profile,
      conversations,
      activeConversation,
      messages,
      connectionRequests,
      savedNames,
      blockedUserIds,
      blockedProfiles,
      theme,
      isConnectingRandom,
      loading,
      currentScreen,
      notificationPermission,
      notificationsEnabled,
      soundEnabled,
      inAppToast,
      openConversationById,
      fetchProfile,
      fetchConversations,
      fetchMessages,
    ]
  );

  return <VybeContext.Provider value={contextValue}>{children}</VybeContext.Provider>;
};

export const useVybe = () => {
  const context = useContext(VybeContext);
  if (!context) throw new Error('useVybe must be used within VybeProvider');
  return context;
};
