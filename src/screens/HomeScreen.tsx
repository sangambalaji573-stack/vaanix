import React, { useState } from 'react';
import { useVybe } from '../context/VybeContext';
import { Search, Heart, Sparkles, Settings, Compass, MessageSquare } from 'lucide-react';
import { Conversation } from '../types/database';

export const HomeScreen: React.FC = () => {
  const {
    profile,
    conversations,
    savedNames,
    setActiveConversation,
    setCurrentScreen,
    toggleFavourite,
  } = useVybe();

  const [searchQuery, setSearchQuery] = useState('');

  // Search logic across username, saved custom friend names, and display name
  const filteredConversations = conversations.filter((convo) => {
    const friendId = convo.peer_profile?.id || '';
    const customName = savedNames[friendId] || '';
    const username = convo.peer_profile?.username || '';
    const displayName = convo.peer_profile?.display_name || '';

    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;

    return (
      customName.toLowerCase().includes(query) ||
      username.toLowerCase().includes(query) ||
      displayName.toLowerCase().includes(query)
    );
  });

  const favourites = filteredConversations.filter((c) => c.is_favourite);
  const regularChats = filteredConversations.filter((c) => !c.is_favourite);

  const openChat = (convo: Conversation) => {
    setActiveConversation(convo);
    setCurrentScreen('chat');
  };

  return (
    <div className="min-h-screen bg-[#0E0B16] text-[#F4F1FA] pb-24">
      {/* Top Bar */}
      <div className="px-4 py-3 flex items-center justify-between border-b border-[#1E1A2B] bg-[#0E0B16]/95 backdrop-blur-md sticky top-0 z-30">
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setCurrentScreen('my_profile')}
            className="relative group transition-transform active:scale-95"
            title="Edit your profile"
          >
            <img
              src={profile?.avatar_url || 'https://api.dicebear.com/7.x/bottts/svg?seed=vybe_user'}
              alt="avatar"
              className="w-10 h-10 rounded-2xl border-2 border-[#8B5CF6]/40 object-cover bg-[#1E1A2B]"
            />
            {profile?.is_online && (
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-[#34F5C5] rounded-full ring-2 ring-[#0E0B16]" />
            )}
          </button>
          <div>
            <h1 className="text-lg font-black tracking-wider bg-gradient-to-r from-[#8B5CF6] via-[#EC4899] to-[#34F5C5] bg-clip-text text-transparent">
              VAANIX
            </h1>
            <p className="text-[11px] text-[#9A94AE]">@{profile?.username || 'vaanix'}</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setCurrentScreen('settings')}
            className="p-2.5 rounded-2xl bg-[#1E1A2B] border border-[#8B5CF6]/30 text-[#8B5CF6] hover:text-[#34F5C5] hover:bg-[#1E1A2B]/80 transition active:scale-95"
            title="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Search Header */}
      <div className="p-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-[#9A94AE]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search custom nicknames or @usernames..."
            className="w-full bg-[#1E1A2B] border border-[#1E1A2B] rounded-2xl py-2.5 pl-10 pr-4 text-xs text-[#F4F1FA] placeholder-[#9A94AE] focus:outline-none focus:border-[#8B5CF6] transition"
          />
        </div>
      </div>

      {/* Random Connect Banner Shortcut */}
      <div className="px-4 mb-4">
        <div
          onClick={() => setCurrentScreen('random_connect')}
          className="cursor-pointer p-4 rounded-3xl bg-[#1E1A2B] border border-[#8B5CF6]/30 flex items-center justify-between hover:border-[#8B5CF6]/60 transition group shadow-lg shadow-black/20"
        >
          <div className="flex items-center space-x-3">
            <div className="w-11 h-11 rounded-2xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 flex items-center justify-center shrink-0">
              <Compass className="w-6 h-6 text-[#34F5C5] animate-spin-slow group-hover:scale-110 transition" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#F4F1FA] flex items-center">
                Find My Vibe <Sparkles className="w-3.5 h-3.5 ml-1 text-[#EC4899]" />
              </h3>
              <p className="text-[11px] text-[#9A94AE]">Connect with someone new safely</p>
            </div>
          </div>
          <button className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] text-[#F4F1FA] text-xs font-bold hover:opacity-90 transition shadow-md shadow-[#8B5CF6]/20 shrink-0">
            Match
          </button>
        </div>
      </div>

      {/* Conversations List (General Chats - Favourites excluded) */}
      <div>
        <div className="px-4 py-1.5 text-xs font-bold text-[#9A94AE] uppercase tracking-wider flex items-center justify-between">
          <span>Recent Chats</span>
          <span className="text-[10px] text-[#9A94AE]/70">{regularChats.length} chats</span>
        </div>

        {regularChats.length === 0 ? (
          <div className="text-center py-16 px-6 space-y-3">
            <div className="w-14 h-14 rounded-3xl bg-[#1E1A2B] border border-[#1E1A2B] flex items-center justify-center mx-auto text-[#9A94AE]">
              <MessageSquare className="w-7 h-7" />
            </div>
            <p className="text-sm font-semibold text-[#F4F1FA]">No general chats</p>
            <p className="text-xs text-[#9A94AE] max-w-xs mx-auto">
              {favourites.length > 0
                ? 'Your pinned chats are kept organized in the Favourites tab.'
                : 'Share your 6-character connection code or match via Find My Vibe to begin chatting!'}
            </p>
            <button
              onClick={() => setCurrentScreen(favourites.length > 0 ? 'favourites' : 'connect')}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] text-xs font-bold text-[#F4F1FA] hover:opacity-90 transition shadow-md shadow-[#8B5CF6]/20"
            >
              {favourites.length > 0 ? 'Open Favourites' : 'Get Connection Code'}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#1E1A2B]">
            {regularChats.map((convo) => (
              <ConversationRow
                key={convo.id}
                convo={convo}
                savedNames={savedNames}
                onClick={() => openChat(convo)}
                onToggleFav={() => toggleFavourite(convo.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const ConversationRow: React.FC<{
  convo: Conversation;
  savedNames: Record<string, string>;
  onClick: () => void;
  onToggleFav: () => void;
}> = ({ convo, savedNames, onClick, onToggleFav }) => {
  const peer = convo.peer_profile;
  const friendId = peer?.id || '';
  const customNickname = savedNames[friendId];
  const primaryName = customNickname || peer?.display_name || peer?.username || 'Vaanix Friend';

  return (
    <div
      onClick={onClick}
      className="flex items-center justify-between gap-3 p-4 hover:bg-[#1E1A2B]/70 transition cursor-pointer active:bg-[#1E1A2B]"
    >
      <div className="flex items-center space-x-3 flex-1 min-w-0">
        <div className="relative shrink-0">
          <img
            src={peer?.avatar_url || 'https://api.dicebear.com/7.x/bottts/svg?seed=robot_girl_nova'}
            alt="peer"
            className="w-12 h-12 rounded-2xl object-cover bg-[#1E1A2B] border border-[#1E1A2B]"
          />
          {peer?.is_online && (
            <span className="absolute bottom-0 right-0 w-3 h-3 bg-[#34F5C5] rounded-full ring-2 ring-[#0E0B16]" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-1.5 min-w-0">
            <span className="font-bold text-sm text-[#F4F1FA] truncate">{primaryName}</span>
            {customNickname && (
              <span className="text-[10px] text-[#9A94AE] font-normal truncate shrink-0">@{peer?.username}</span>
            )}
            {convo.type === 'random' && (
              <span className="text-[9px] bg-[#1E1A2B] text-[#34F5C5] border border-[#34F5C5]/40 px-1.5 py-0.5 rounded-full shrink-0 font-medium">
                Random
              </span>
            )}
          </div>
          <p className="text-xs text-[#9A94AE] truncate mt-0.5">
            {convo.last_message?.is_deleted_for_everyone
              ? 'This message was deleted'
              : convo.last_message?.content || 'Tap to open conversation'}
          </p>
        </div>
      </div>

      <div className="flex items-center space-x-2 shrink-0">
        {convo.last_message && (
          <span className="text-[10px] text-[#9A94AE]">
            {new Date(convo.last_message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleFav();
          }}
          className="p-2 text-[#9A94AE] hover:text-[#EC4899] transition"
          title={convo.is_favourite ? 'Remove from favourites' : 'Add to favourites'}
        >
          <Heart className={`w-4 h-4 ${convo.is_favourite ? 'fill-[#EC4899] text-[#EC4899]' : ''}`} />
        </button>
      </div>
    </div>
  );
};
