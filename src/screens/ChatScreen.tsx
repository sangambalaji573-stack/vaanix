import React, { useState, useEffect, useRef } from 'react';
import { useVybe } from '../context/VybeContext';
import {
  ArrowLeft,
  Send,
  MoreVertical,
  Trash2,
  Shield,
  UserPlus,
  Heart,
  AlertOctagon,
  Check,
  CheckCheck,
  Smile,
  Plus,
  CheckCircle2,
  Circle,
  X,
  User,
} from 'lucide-react';
import { Message } from '../types/database';

const QUICK_EMOJIS = ['❤️', '🔥', '😂', '😮', '😢', '👏', '⚡', '✨'];

export const ChatScreen: React.FC<{ isRandomMode?: boolean }> = ({ isRandomMode = false }) => {
  const {
    activeConversation,
    messages,
    user,
    sendMessage,
    toggleReaction,
    deleteMessage,
    clearConversationChat,
    saveCustomName,
    savedNames,
    saveRandomPeerToChats,
    blockUser,
    reportUser,
    setCurrentScreen,
    fetchMessages,
  } = useVybe();

  const [text, setText] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);
  const [showFriendModal, setShowFriendModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [customNameInput, setCustomNameInput] = useState('');
  const [reportReason, setReportReason] = useState('spam');
  const [reportDetails, setReportDetails] = useState('');
  const [nicknameSavedNotice, setNicknameSavedNotice] = useState(false);
  const [showEllipsisMenu, setShowEllipsisMenu] = useState(false);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [chatNotice, setChatNotice] = useState<string | null>(null);

  // Multi-message selection state
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedMessageIds, setSelectedMessageIds] = useState<Set<string>>(new Set());

  // 2-second hold state for message selection (no countdown)
  const [holdingMessageId, setHoldingMessageId] = useState<string | null>(null);

  // Quick Reaction Picker state
  const [reactingMessage, setReactingMessage] = useState<{
    id: string;
    bubbleRect: { top: number; bottom: number; left: number; right: number };
    isMe: boolean;
  } | null>(null);

  const longPressTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const touchStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const isLongPressTriggeredRef = useRef(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const startLongPress = (m: Message, clientX: number, clientY: number) => {
    // If already in selection mode, tapping selects/deselects, do not start long press timer
    if (isSelectionMode) return;

    isLongPressTriggeredRef.current = false;
    touchStartPosRef.current = { x: clientX, y: clientY };
    setHoldingMessageId(m.id);

    if (longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
    }

    const DURATION = 2000; // 2 seconds holding time

    longPressTimeoutRef.current = setTimeout(() => {
      isLongPressTriggeredRef.current = true;
      setHoldingMessageId(null);
      // After holding 2s, only select the message to delete multiple messages at one time
      setIsSelectionMode(true);
      setSelectedMessageIds(new Set([m.id]));

      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(60);
        } catch (_) {}
      }
    }, DURATION);
  };

  const cancelLongPress = (currentX?: number, currentY?: number) => {
    if (currentX !== undefined && currentY !== undefined && touchStartPosRef.current) {
      const dist = Math.hypot(currentX - touchStartPosRef.current.x, currentY - touchStartPosRef.current.y);
      if (dist > 10) {
        if (longPressTimeoutRef.current) {
          clearTimeout(longPressTimeoutRef.current);
          longPressTimeoutRef.current = null;
        }
        setHoldingMessageId(null);
      }
      return;
    }

    if (longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
      longPressTimeoutRef.current = null;
    }
    setHoldingMessageId(null);
  };

  const toggleSelectMessage = (messageId: string) => {
    setSelectedMessageIds((prev) => {
      const next = new Set(prev);
      if (next.has(messageId)) {
        next.delete(messageId);
      } else {
        next.add(messageId);
      }
      return next;
    });
  };

  const handleSelectAllToggle = () => {
    if (selectedMessageIds.size === messages.length) {
      setSelectedMessageIds(new Set());
    } else {
      setSelectedMessageIds(new Set(messages.map((m) => m.id)));
    }
  };

  const handleDeleteSelected = async (action: 'from_mine' | 'from_both') => {
    const ids = Array.from(selectedMessageIds);
    if (ids.length === 0) return;
    for (const id of ids) {
      await deleteMessage(id, action);
    }
    setSelectedMessageIds(new Set());
    setIsSelectionMode(false);
    setShowDeleteModal(false);
  };

  useEffect(() => {
    return () => {
      if (longPressTimeoutRef.current) {
        clearTimeout(longPressTimeoutRef.current);
      }
    };
  }, []);

  // Close ellipsis menu when clicking outside
  useEffect(() => {
    const handleGlobalClick = () => {
      setShowEllipsisMenu(false);
    };
    if (showEllipsisMenu) {
      window.addEventListener('click', handleGlobalClick);
      return () => window.removeEventListener('click', handleGlobalClick);
    }
  }, [showEllipsisMenu]);

  const peer = activeConversation?.peer_profile;
  const friendId = peer?.id || '';
  const currentSavedName = savedNames[friendId];
  const activeChatDisplayName = currentSavedName || peer?.display_name || peer?.username || 'Vaanix Friend';

  useEffect(() => {
    if (activeConversation?.id) {
      fetchMessages(activeConversation.id);
    }
    setText('');
    setIsSelectionMode(false);
    setSelectedMessageIds(new Set());
    setReactingMessage(null);
    setShowEllipsisMenu(false);
    setShowDeleteModal(false);
    setShowClearModal(false);
    setShowFriendModal(false);
    setShowReportModal(false);
    setShowBlockModal(false);
  }, [activeConversation?.id, fetchMessages]);

  useEffect(() => {
    if (showFriendModal) {
      setCustomNameInput(currentSavedName || '');
      setNicknameSavedNotice(false);
    }
  }, [showFriendModal, currentSavedName]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const ok = await sendMessage(text);
    if (ok) setText('');
  };

  const handleSaveNickname = async () => {
    if (!friendId || !customNameInput.trim()) return;
    await saveCustomName(friendId, customNameInput.trim());
    setNicknameSavedNotice(true);
    setTimeout(() => {
      setNicknameSavedNotice(false);
      setShowFriendModal(false);
    }, 1200);
  };

  const handleSaveRandomToChats = async () => {
    if (!friendId) return;
    await saveRandomPeerToChats(friendId, customNameInput.trim());
    setShowFriendModal(false);
    setChatNotice('Added to your regular chat list!');
    setTimeout(() => setChatNotice(null), 2500);
  };

  const handleReport = async () => {
    if (!friendId) return;
    await reportUser(friendId, reportReason, reportDetails);
    setShowReportModal(false);
    setChatNotice('Report submitted for review. Thank you for keeping Vaanix safe.');
    setTimeout(() => setChatNotice(null), 3000);
  };

  if (!activeConversation) {
    return (
      <div className="w-full min-h-screen bg-[#0E0B16] text-[#F4F1FA] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="text-sm font-bold text-[#F4F1FA]">No active conversation selected</p>
        <p className="text-xs text-[#9A94AE]">Choose a chat from your inbox or start a new connection.</p>
        <button
          onClick={() => setCurrentScreen('home')}
          className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] text-xs font-bold text-[#F4F1FA] shadow-lg shadow-[#8B5CF6]/25"
        >
          Back to Chats
        </button>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-[#0E0B16] text-[#F4F1FA] flex flex-col justify-between">
      {/* Top Header: Multi-Select Mode vs Normal Mode */}
      {isSelectionMode ? (
        <div className="w-full px-4 sm:px-6 py-3.5 border-b border-[#1E1A2B] bg-[#1E1A2B]/95 backdrop-blur-md flex items-center justify-between gap-3 sticky top-0 z-30 animate-in fade-in duration-150">
          <div className="flex items-center space-x-2.5">
            <button
              onClick={() => {
                setIsSelectionMode(false);
                setSelectedMessageIds(new Set());
              }}
              className="p-1.5 text-[#9A94AE] hover:text-[#F4F1FA] rounded-xl transition"
              title="Cancel selection"
            >
              <X className="w-5 h-5" />
            </button>
            <div>
              <h3 className="font-extrabold text-sm text-[#F4F1FA]">
                {selectedMessageIds.size} Selected
              </h3>
              <p className="text-[10px] text-[#9A94AE]">Select messages to delete</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleSelectAllToggle}
              className="px-2.5 py-1 text-xs font-semibold text-[#8B5CF6] hover:text-[#34F5C5] transition rounded-lg hover:bg-[#0E0B16]"
            >
              {selectedMessageIds.size === messages.length ? 'Deselect All' : 'Select All'}
            </button>

            <button
              onClick={() => {
                if (selectedMessageIds.size > 0) {
                  setShowDeleteModal(true);
                }
              }}
              disabled={selectedMessageIds.size === 0}
              className="px-3 py-1.5 rounded-xl bg-[#EC4899]/15 hover:bg-[#EC4899]/25 text-[#EC4899] border border-[#EC4899]/40 text-xs font-bold flex items-center space-x-1.5 disabled:opacity-40 transition active:scale-95"
              title="Delete selected messages"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete ({selectedMessageIds.size})</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="w-full px-4 sm:px-6 py-3.5 border-b border-[#1E1A2B] bg-[#0E0B16]/95 backdrop-blur-md flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center space-x-3.5 flex-1 min-w-0">
            <button
              onClick={() => setCurrentScreen('home')}
              className="p-2 -ml-1.5 text-[#9A94AE] hover:text-[#F4F1FA] hover:bg-[#1E1A2B] rounded-xl transition shrink-0"
              title="Back to Chats"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div
              className="relative cursor-pointer shrink-0"
              onClick={() => setShowFriendModal(true)}
              title="Friend info"
            >
              <img
                src={peer?.avatar_url || 'https://api.dicebear.com/7.x/bottts/svg?seed=robot_girl_nova'}
                alt="avatar"
                className="w-10 h-10 rounded-2xl object-cover bg-[#1E1A2B] border border-[#8B5CF6]/40"
              />
              {peer?.is_online && (
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#34F5C5] rounded-full ring-2 ring-[#0E0B16]" />
              )}
            </div>
            {/* Increased width friend name (like skye chat in demo app) */}
            <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setShowFriendModal(true)}>
              <div className="flex items-center space-x-2">
                <h3 className="font-extrabold text-base text-[#F4F1FA] tracking-tight truncate leading-tight">
                  {activeChatDisplayName}
                </h3>
                {activeConversation?.is_favourite && (
                  <Heart className="w-3.5 h-3.5 fill-[#EC4899] text-[#EC4899] shrink-0" />
                )}
              </div>
              <p className="text-[11px] text-[#9A94AE] truncate mt-0.5">
                {peer?.is_online ? 'Active now' : peer?.show_last_seen ? 'Recently active' : 'Vibing'}
                {currentSavedName ? ` · @${peer?.username}` : peer?.username ? ` · @${peer.username}` : ''}
              </p>
            </div>
          </div>

          {/* Vertical Ellipsis button & Dropdown Menu (Clear Chat moved here, friend profile settings removed) */}
          <div className="relative shrink-0">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowEllipsisMenu((prev) => !prev);
              }}
              className={`p-2 rounded-xl transition ${
                showEllipsisMenu
                  ? 'bg-[#1E1A2B] text-[#34F5C5]'
                  : 'text-[#9A94AE] hover:text-[#F4F1FA] hover:bg-[#1E1A2B]'
              }`}
              title="Chat options"
            >
              <MoreVertical className="w-5 h-5" />
            </button>

            {showEllipsisMenu && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 top-full mt-2 w-52 bg-[#1E1A2B] border border-[#8B5CF6]/30 rounded-2xl shadow-2xl shadow-black/80 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150 divide-y divide-[#0E0B16]"
              >
                {/* Select Multiple Messages */}
                <button
                  onClick={() => {
                    setShowEllipsisMenu(false);
                    setIsSelectionMode(true);
                  }}
                  className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#F4F1FA] hover:bg-[#0E0B16] flex items-center space-x-2.5 transition"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#8B5CF6] shrink-0" />
                  <span>Select Messages</span>
                </button>

                {/* Clear Chat - moved to vertical ellipsis */}
                <button
                  onClick={() => {
                    setShowEllipsisMenu(false);
                    setShowClearModal(true);
                  }}
                  className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#EC4899] hover:bg-[#EC4899]/10 flex items-center space-x-2.5 transition"
                >
                  <Trash2 className="w-4 h-4 text-[#EC4899] shrink-0" />
                  <span>Clear Chat</span>
                </button>

              {/* If in Random chat: Save to Regular Chats */}
              {activeConversation?.type === 'random' && (
                <button
                  onClick={() => {
                    setShowEllipsisMenu(false);
                    handleSaveRandomToChats();
                  }}
                  className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#34F5C5] hover:bg-[#34F5C5]/10 flex items-center space-x-2.5 transition"
                >
                  <UserPlus className="w-4 h-4 text-[#34F5C5] shrink-0" />
                  <span>Save to Regular Chats</span>
                </button>
              )}

              {/* Report User */}
              <button
                onClick={() => {
                  setShowEllipsisMenu(false);
                  setShowReportModal(true);
                }}
                className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#F4F1FA] hover:bg-[#0E0B16] flex items-center space-x-2.5 transition"
              >
                <AlertOctagon className="w-4 h-4 text-yellow-400 shrink-0" />
                <span>Report User</span>
              </button>

              {/* Block User */}
              <button
                onClick={() => {
                  setShowEllipsisMenu(false);
                  setShowBlockModal(true);
                }}
                className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#EC4899] hover:bg-[#EC4899]/10 flex items-center space-x-2.5 transition"
              >
                <Shield className="w-4 h-4 text-[#EC4899] shrink-0" />
                <span>Block User</span>
              </button>
            </div>
          )}
        </div>
      </div>
    )}

      {/* Floating Quick Reaction Picker Overlay (Triggered by Long-Press) */}
      {reactingMessage && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop to dismiss on tap outside */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-[1px] transition-opacity duration-150"
            onClick={() => setReactingMessage(null)}
          />

          {/* Floating Reaction Bar anchored to message */}
          {(() => {
            const { top, bottom, left, right } = reactingMessage.bubbleRect;
            const pickerWidth = 320;
            const pickerHeight = 50;
            const isCloseToTop = top < 115;
            const pickerTop = isCloseToTop ? bottom + 8 : Math.max(16, top - pickerHeight - 8);
            let pickerLeft = reactingMessage.isMe ? right - pickerWidth : left;
            if (typeof window !== 'undefined') {
              pickerLeft = Math.max(12, Math.min(window.innerWidth - pickerWidth - 12, pickerLeft));
            }
            const currentReactions = messages.find((m) => m.id === reactingMessage.id)?.reactions || [];

            return (
              <div
                style={{
                  top: `${pickerTop}px`,
                  left: `${pickerLeft}px`,
                }}
                className="absolute z-10 flex items-center bg-[#1E1A2B]/95 border border-[#8B5CF6]/40 backdrop-blur-xl px-2.5 py-1.5 rounded-full shadow-2xl shadow-black/80 gap-1.5 animate-in zoom-in-95 fade-in duration-150 select-none"
                onClick={(e) => e.stopPropagation()}
              >
                {QUICK_EMOJIS.map((emoji) => {
                  const isSelected = currentReactions.some(
                    (r) => r.user_id === user?.id && r.emoji === emoji
                  );
                  return (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
                        toggleReaction(reactingMessage.id, emoji);
                        setReactingMessage(null);
                      }}
                      className={`w-9 h-9 flex items-center justify-center text-xl rounded-full transition-all duration-150 cursor-pointer active:scale-90 hover:scale-125 ${
                        isSelected
                          ? 'bg-[#8B5CF6]/30 ring-2 ring-[#34F5C5] scale-110 shadow-md shadow-[#8B5CF6]/40'
                          : 'hover:bg-[#0E0B16]/80'
                      }`}
                      title={`React with ${emoji} (tap again to remove)`}
                    >
                      <span className="leading-none select-none">{emoji}</span>
                    </button>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {/* Messages Stream */}
      <div className="flex-1 w-full px-4 sm:px-6 py-4 overflow-y-auto space-y-3">
        {messages.length === 0 ? (
          <div className="text-center py-24 text-[#9A94AE] text-xs space-y-2">
            <p className="font-medium text-[#F4F1FA]">No messages in this chat yet</p>
            <p className="text-[11px] text-[#9A94AE]">Say hello and start vibing! ✨</p>
            <p className="text-[10px] text-[#8B5CF6]/90 pt-1">💡 Tip: Hold any message for 2 seconds to select and delete multiple messages</p>
          </div>
        ) : (
          messages.map((m) => {
            const isMe = m.sender_id === user?.id;
            const isReacting = reactingMessage?.id === m.id;
            const isHolding = holdingMessageId === m.id;
            const isSelected = selectedMessageIds.has(m.id);

            // Group reactions by emoji
            const reactionMap = (m.reactions || []).reduce(
              (acc: Record<string, { count: number; hasReacted: boolean }>, r) => {
                if (!acc[r.emoji]) {
                  acc[r.emoji] = { count: 0, hasReacted: false };
                }
                acc[r.emoji].count += 1;
                if (r.user_id === user?.id) {
                  acc[r.emoji].hasReacted = true;
                }
                return acc;
              },
              {}
            );
            const reactionEntries = Object.entries(reactionMap);

            return (
              <div
                key={m.id}
                className={`flex flex-col group select-none transition-transform ${
                  isMe ? 'items-end' : 'items-start'
                }`}
              >
                {/* Bubble row with selection checkbox & hover react button */}
                <div className={`flex items-center space-x-2 max-w-[85%] sm:max-w-[75%] ${isMe ? 'flex-row-reverse space-x-reverse' : 'flex-row'}`}>
                  {/* Selection checkbox when in selection mode */}
                  {isSelectionMode && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSelectMessage(m.id);
                      }}
                      className="p-1 rounded-full text-[#34F5C5] transition active:scale-90 shrink-0 cursor-pointer"
                      title={isSelected ? 'Deselect message' : 'Select message'}
                    >
                      {isSelected ? (
                        <CheckCircle2 className="w-5 h-5 text-[#34F5C5] fill-[#34F5C5]/20 animate-in zoom-in-75 duration-100" />
                      ) : (
                        <Circle className="w-5 h-5 text-[#9A94AE]/40 hover:text-[#9A94AE]" />
                      )}
                    </button>
                  )}

                  <div
                    onTouchStart={(e) => {
                      const t = e.touches[0];
                      startLongPress(m, t.clientX, t.clientY);
                    }}
                    onTouchMove={(e) => {
                      const t = e.touches[0];
                      cancelLongPress(t.clientX, t.clientY);
                    }}
                    onTouchEnd={() => cancelLongPress()}
                    onTouchCancel={() => cancelLongPress()}
                    onMouseDown={(e) => {
                      if (e.button !== 0) return;
                      startLongPress(m, e.clientX, e.clientY);
                    }}
                    onMouseMove={(e) => cancelLongPress(e.clientX, e.clientY)}
                    onMouseUp={() => cancelLongPress()}
                    onMouseLeave={() => cancelLongPress()}
                    onContextMenu={(e) => e.preventDefault()}
                    onClick={(e) => {
                      if (isLongPressTriggeredRef.current) {
                        e.stopPropagation();
                        isLongPressTriggeredRef.current = false;
                        return;
                      }
                      if (isSelectionMode) {
                        e.stopPropagation();
                        toggleSelectMessage(m.id);
                      }
                    }}
                    className={`message-bubble relative px-4 py-2.5 rounded-3xl text-sm break-words cursor-pointer transition-all duration-200 select-none ${
                      isSelectionMode && isSelected
                        ? 'ring-2 ring-[#34F5C5] bg-[#34F5C5]/15 shadow-xl shadow-[#34F5C5]/20 scale-[1.01]'
                        : isHolding
                        ? 'scale-[0.98] ring-2 ring-[#8B5CF6]/60 opacity-90'
                        : isReacting
                        ? 'ring-2 ring-[#34F5C5] scale-[1.02] shadow-xl shadow-[#8B5CF6]/30'
                        : 'active:scale-[0.98]'
                    } ${
                      m.is_deleted_for_everyone
                        ? 'italic text-[#9A94AE] bg-[#1E1A2B]/70 border border-[#1E1A2B]'
                        : isMe
                        ? 'bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] text-[#F4F1FA] rounded-br-sm shadow-md shadow-[#8B5CF6]/25'
                        : 'bg-[#1E1A2B] text-[#F4F1FA] rounded-bl-sm border border-[#1E1A2B]'
                    }`}
                  >
                    {m.content}
                  </div>

                  {/* Desktop hover quick reaction icon (hidden in selection mode) */}
                  {!isSelectionMode && !m.is_deleted_for_everyone && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const bubbleEl = (e.currentTarget.parentElement?.querySelector('.message-bubble') as HTMLElement) || e.currentTarget;
                        const rect = bubbleEl.getBoundingClientRect();
                        setReactingMessage({
                          id: m.id,
                          bubbleRect: {
                            top: rect.top,
                            bottom: rect.bottom,
                            left: rect.left,
                            right: rect.right,
                          },
                          isMe,
                        });
                      }}
                      className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-full bg-[#1E1A2B] border border-[#1E1A2B] text-[#9A94AE] hover:text-[#34F5C5] hover:border-[#8B5CF6]/50 self-center shrink-0 shadow-sm"
                      title="React (or hold/long-press message)"
                    >
                      <Smile className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Reaction Badges Below Message Bubble */}
                {reactionEntries.length > 0 && (
                  <div className={`flex flex-wrap items-center gap-1 mt-1 px-1 z-10 ${isMe ? 'justify-end' : 'justify-start'}`}>
                    {reactionEntries.map(([emoji, data]) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleReaction(m.id, emoji);
                        }}
                        className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-xs font-medium transition-all active:scale-90 ${
                          data.hasReacted
                            ? 'bg-[#1E1A2B] border border-[#8B5CF6] text-[#34F5C5] ring-1 ring-[#34F5C5]/40 shadow-sm shadow-[#8B5CF6]/20'
                            : 'bg-[#1E1A2B] border border-[#1E1A2B] text-[#9A94AE] hover:border-[#8B5CF6]/40'
                        }`}
                        title={`${data.count} reaction${data.count > 1 ? 's' : ''}${data.hasReacted ? ' (Tap to remove)' : ' (Tap to react)'}`}
                      >
                        <span className="text-xs leading-none">{emoji}</span>
                        {data.count > 1 && <span className="text-[10px] font-bold text-[#F4F1FA]">{data.count}</span>}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const bubbleEl = (e.currentTarget.closest('.group')?.querySelector('.message-bubble') as HTMLElement) || e.currentTarget;
                        const rect = bubbleEl.getBoundingClientRect();
                        setReactingMessage({
                          id: m.id,
                          bubbleRect: {
                            top: rect.top,
                            bottom: rect.bottom,
                            left: rect.left,
                            right: rect.right,
                          },
                          isMe,
                        });
                      }}
                      className="p-1 rounded-full bg-[#1E1A2B] border border-[#1E1A2B] text-[#9A94AE] hover:text-[#34F5C5] hover:border-[#8B5CF6]/40 transition active:scale-90"
                      title="Add reaction"
                    >
                      <Plus className="w-2.5 h-2.5" />
                    </button>
                  </div>
                )}

                {/* Time & Read Indicators */}
                <div className="flex items-center space-x-1 text-[9px] text-[#9A94AE] mt-1 px-1">
                  <span>
                    {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  {isMe && !m.is_deleted_for_everyone && (
                    <span className="text-[#34F5C5]">
                      {m.read_at ? <CheckCheck className="w-3 h-3 text-[#34F5C5] inline" /> : <Check className="w-3 h-3 text-[#9A94AE] inline" />}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Bar: Selection Bar vs Input Form */}
      {isSelectionMode ? (
        <div className="w-full px-4 sm:px-6 py-3 border-t border-[#1E1A2B] bg-[#0E0B16]/95 backdrop-blur-md flex items-center justify-between sticky bottom-0 z-30">
          <div className="text-xs text-[#9A94AE] font-medium pl-1">
            <span className="text-[#34F5C5] font-black">{selectedMessageIds.size}</span> message{selectedMessageIds.size === 1 ? '' : 's'} selected
          </div>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => {
                setIsSelectionMode(false);
                setSelectedMessageIds(new Set());
              }}
              className="px-3.5 py-2 rounded-xl bg-[#1E1A2B] text-xs font-semibold text-[#9A94AE] hover:text-[#F4F1FA] transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (selectedMessageIds.size > 0) {
                  setShowDeleteModal(true);
                }
              }}
              disabled={selectedMessageIds.size === 0}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] text-xs font-bold text-[#F4F1FA] flex items-center space-x-1.5 shadow-md shadow-[#8B5CF6]/20 disabled:opacity-40 transition active:scale-95"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete ({selectedMessageIds.size})</span>
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSend} className="w-full px-4 sm:px-6 py-3 border-t border-[#1E1A2B] bg-[#0E0B16] flex items-center space-x-2.5 sticky bottom-0 z-30">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Message ${activeChatDisplayName}...`}
            className="flex-1 bg-[#1E1A2B] border border-[#1E1A2B] rounded-2xl py-3 px-4 text-xs text-[#F4F1FA] placeholder-[#9A94AE] focus:outline-none focus:border-[#8B5CF6] transition"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            className="p-3 rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] text-[#F4F1FA] shadow-lg shadow-[#8B5CF6]/30 disabled:opacity-40 active:scale-95 transition"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      )}

      {/* MULTIPLE MESSAGE DELETION MODAL */}
      {showDeleteModal && selectedMessageIds.size > 0 && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-[#1E1A2B] border border-[#8B5CF6]/30 rounded-3xl p-6 w-full max-w-sm space-y-4 shadow-2xl">
            <div className="flex items-center space-x-2 text-[#EC4899]">
              <Trash2 className="w-5 h-5" />
              <h3 className="text-lg font-black text-[#F4F1FA]">
                Delete {selectedMessageIds.size} Message{selectedMessageIds.size > 1 ? 's' : ''}
              </h3>
            </div>

            <p className="text-xs text-[#9A94AE]">
              Choose how you want to delete {selectedMessageIds.size > 1 ? `these ${selectedMessageIds.size} messages` : 'this message'}:
            </p>

            <div className="space-y-2.5 pt-1">
              {/* Option 1: Delete from me */}
              <button
                onClick={() => handleDeleteSelected('from_mine')}
                className="w-full py-3.5 px-4 rounded-2xl bg-[#0E0B16] hover:bg-[#0E0B16]/80 font-bold text-xs text-[#F4F1FA] text-left flex justify-between items-center transition border border-[#1E1A2B] hover:border-[#8B5CF6]/40 active:scale-98"
              >
                <div>
                  <div className="font-bold text-sm text-[#F4F1FA]">Delete from me</div>
                  <div className="text-[10px] text-[#9A94AE] font-normal">Hides only on your device</div>
                </div>
                <span className="text-[#34F5C5] text-xs font-bold px-2.5 py-1 rounded-lg bg-[#34F5C5]/10 border border-[#34F5C5]/30">For Me</span>
              </button>

              {/* Option 2: Delete from both */}
              <button
                onClick={() => handleDeleteSelected('from_both')}
                className="w-full py-3.5 px-4 rounded-2xl bg-[#EC4899]/15 hover:bg-[#EC4899]/25 border border-[#EC4899]/40 font-bold text-xs text-[#EC4899] text-left flex justify-between items-center transition active:scale-98"
              >
                <div>
                  <div className="font-bold text-sm text-[#EC4899]">Delete from both</div>
                  <div className="text-[10px] text-[#EC4899]/80 font-normal">Deletes message for both people in this chat</div>
                </div>
                <span className="text-[#EC4899] text-xs font-bold px-2.5 py-1 rounded-lg bg-[#EC4899]/20 border border-[#EC4899]/40">For Both</span>
              </button>

              <button
                onClick={() => setShowDeleteModal(false)}
                className="w-full py-2.5 text-center text-xs font-semibold text-[#9A94AE] hover:text-[#F4F1FA] pt-1 transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MANDATORY REQUIREMENT: CLEAR CHAT MODAL */}
      {showClearModal && activeConversation && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#1E1A2B] border border-[#8B5CF6]/30 rounded-3xl p-6 w-full max-w-sm space-y-4 shadow-2xl">
            <div className="flex items-center space-x-2.5 text-[#EC4899]">
              <Trash2 className="w-5 h-5" />
              <h3 className="text-lg font-black text-[#F4F1FA]">Clear Chat</h3>
            </div>
            <p className="text-xs text-[#9A94AE] leading-relaxed">
              This will clear your visible chat history for this conversation. The other person will still retain their message history.
            </p>
            <div className="flex space-x-2 pt-2">
              <button
                onClick={() => setShowClearModal(false)}
                className="flex-1 py-3 rounded-2xl bg-[#0E0B16] border border-[#1E1A2B] text-xs font-bold text-[#9A94AE] hover:text-[#F4F1FA] transition"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  await clearConversationChat(activeConversation.id);
                  setShowClearModal(false);
                }}
                className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] font-bold text-xs text-[#F4F1FA] hover:opacity-90 shadow-lg shadow-[#8B5CF6]/30 transition"
              >
                Clear for Me
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FRIEND PROFILE & CUSTOM NICKNAME MODAL */}
      {showFriendModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-[#1E1A2B] border border-[#8B5CF6]/30 rounded-3xl p-6 w-full max-w-sm space-y-4 shadow-2xl">
            <div className="text-center space-y-2">
              <img
                src={peer?.avatar_url || 'https://api.dicebear.com/7.x/bottts/svg?seed=vybe_friend'}
                alt="avatar"
                className="w-16 h-16 rounded-3xl mx-auto object-cover border-2 border-[#8B5CF6]/40 bg-[#0E0B16]"
              />
              <h3 className="font-bold text-lg text-[#F4F1FA]">{activeChatDisplayName}</h3>
              <p className="text-xs text-[#9A94AE]">@{peer?.username}</p>
              {peer?.bio && <p className="text-xs text-[#9A94AE] italic px-2">&ldquo;{peer?.bio}&rdquo;</p>}
            </div>

            <div className="space-y-2 pt-2 border-t border-[#1E1A2B]">
              <label className="text-xs font-bold text-[#F4F1FA]">Edit Friend Nickname (Private to you)</label>
              <input
                type="text"
                value={customNameInput}
                onChange={(e) => setCustomNameInput(e.target.value)}
                placeholder="e.g. My Bestie ⚡"
                maxLength={50}
                className="w-full bg-[#0E0B16] border border-[#1E1A2B] rounded-xl p-3 text-xs text-[#F4F1FA] placeholder-[#9A94AE] focus:outline-none focus:border-[#8B5CF6] transition"
              />
              <button
                onClick={handleSaveNickname}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] hover:opacity-95 font-bold text-xs text-[#F4F1FA] transition flex items-center justify-center space-x-1.5 shadow-md shadow-[#8B5CF6]/20"
              >
                {nicknameSavedNotice ? <Check className="w-4 h-4 text-[#34F5C5]" /> : null}
                <span>{nicknameSavedNotice ? 'Saved Nickname!' : 'Save Nickname'}</span>
              </button>
            </div>

            {/* If in Random chat: Save to Regular Chats */}
            {activeConversation?.type === 'random' && (
              <button
                onClick={handleSaveRandomToChats}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] font-bold text-xs text-[#F4F1FA] flex items-center justify-center space-x-1.5 hover:opacity-95 transition"
              >
                <UserPlus className="w-4 h-4" />
                <span>Save to My Regular Chats</span>
              </button>
            )}

            <div className="flex space-x-2 pt-2 border-t border-[#1E1A2B]">
              <button
                onClick={() => {
                  setShowFriendModal(false);
                  setShowReportModal(true);
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#0E0B16] hover:bg-[#0E0B16]/80 text-[11px] font-bold text-[#F4F1FA] flex items-center justify-center space-x-1 transition border border-[#1E1A2B]"
              >
                <Shield className="w-3.5 h-3.5 text-yellow-400" />
                <span>Report</span>
              </button>
              <button
                onClick={() => {
                  setShowFriendModal(false);
                  setShowBlockModal(true);
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#EC4899]/15 hover:bg-[#EC4899]/25 text-[11px] font-bold text-[#EC4899] border border-[#EC4899]/40 transition"
              >
                Block User
              </button>
            </div>

            <button
              onClick={() => setShowFriendModal(false)}
              className="w-full py-2 text-center text-xs text-[#9A94AE] hover:text-[#F4F1FA] transition"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* REPORT MODAL */}
      {showReportModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#1E1A2B] border border-[#8B5CF6]/30 rounded-3xl p-6 w-full max-w-sm space-y-4 shadow-2xl">
            <div className="flex items-center space-x-2 text-yellow-400">
              <AlertOctagon className="w-5 h-5" />
              <h3 className="font-bold text-base text-[#F4F1FA]">Report User</h3>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-[#9A94AE]">Reason</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full bg-[#0E0B16] border border-[#1E1A2B] rounded-xl p-2.5 text-xs text-[#F4F1FA] mt-1"
                >
                  <option value="spam">Spam / Advertising</option>
                  <option value="harassment">Harassment</option>
                  <option value="bullying">Bullying</option>
                  <option value="inappropriate_content">Inappropriate Content</option>
                  <option value="suspicious_account">Suspicious Account</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#9A94AE]">Details</label>
                <textarea
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Provide context..."
                  className="w-full bg-[#0E0B16] border border-[#1E1A2B] rounded-xl p-2.5 text-xs text-[#F4F1FA] placeholder-[#9A94AE] h-20 mt-1"
                />
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  onClick={() => setShowReportModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-[#0E0B16] border border-[#1E1A2B] text-xs font-bold text-[#9A94AE] hover:text-[#F4F1FA]"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReport}
                  className="flex-1 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-zinc-950 font-bold text-xs transition"
                >
                  Submit Report
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BLOCK CONFIRM MODAL */}
      {showBlockModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#1E1A2B] border border-[#EC4899]/40 rounded-3xl p-6 w-full max-w-sm space-y-4 shadow-2xl">
            <div className="flex items-center space-x-2 text-[#EC4899]">
              <Shield className="w-5 h-5" />
              <h3 className="font-bold text-base text-[#F4F1FA]">Block @{peer?.username || 'user'}?</h3>
            </div>
            <p className="text-xs text-[#9A94AE] leading-relaxed">
              They won&apos;t be able to message or match with you in Random Connect.
            </p>
            <div className="flex space-x-2 pt-2">
              <button
                onClick={() => setShowBlockModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-[#0E0B16] border border-[#1E1A2B] text-xs font-bold text-[#9A94AE] hover:text-[#F4F1FA]"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  setShowBlockModal(false);
                  await blockUser(friendId);
                  setCurrentScreen('home');
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#EC4899] font-bold text-xs text-white transition"
              >
                Block User
              </button>
            </div>
          </div>
        </div>
      )}

      {chatNotice && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-2xl bg-[#1E1A2B] border border-[#34F5C5]/40 text-xs font-semibold text-[#34F5C5] shadow-xl">
          {chatNotice}
        </div>
      )}
    </div>
  );
};
