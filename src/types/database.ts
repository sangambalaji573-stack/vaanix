export interface Profile {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string;
  bio: string;
  is_online: boolean;
  last_seen: string;
  show_last_seen: boolean;
  allow_random_connect: boolean;
  theme_preference: 'dark' | 'light';
  created_at: string;
  updated_at?: string;
}

export interface SavedFriendName {
  id: string;
  user_id: string;
  friend_id: string;
  custom_name: string;
  created_at?: string;
  updated_at?: string;
}

export interface Conversation {
  id: string;
  type: 'direct' | 'random';
  participant_ids?: string[];
  created_at: string;
  updated_at: string;
  is_favourite?: boolean;
  custom_friend_name?: string;
  peer_profile?: Profile;
  last_message?: Message;
  unread_count?: number;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  participant_ids?: string[];
  content: string;
  is_deleted_for_everyone: boolean;
  deleted_for_user_ids?: string[];
  delivered_at: string | null;
  read_at: string | null;
  created_at: string;
  updated_at?: string;
  reactions?: MessageReaction[];
  is_deleted_for_me?: boolean;
}

export interface MessageReaction {
  id: string;
  message_id: string;
  user_id: string;
  emoji: string;
  created_at?: string;
}

export interface ConnectionRequest {
  id: string;
  sender_id: string;
  receiver_id: string;
  code_used?: string;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
  updated_at?: string;
  sender_profile?: Profile;
  receiver_profile?: Profile;
}

export interface ConnectionCode {
  id: string;
  user_id: string;
  code: string;
  expires_at: string;
  is_redeemed: boolean;
  redeemed_by: string | null;
  created_at: string;
}

export interface BlockedUser {
  id: string;
  blocker_id: string;
  blocked_id: string;
  created_at: string;
  blocked_profile?: Profile;
}

export interface Report {
  id: string;
  reporter_id: string;
  reported_user_id: string;
  conversation_id: string | null;
  reason: 'harassment' | 'bullying' | 'spam' | 'inappropriate_content' | 'suspicious_account';
  details: string;
  created_at: string;
}
