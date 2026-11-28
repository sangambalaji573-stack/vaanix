import React, { useState, useEffect } from 'react';
import { useVybe } from '../context/VybeContext';
import { User, Shield, Trash2, LogOut, Heart, ArrowLeft, Check, Lock, UserX, Download, Laptop, X, ExternalLink, AlertCircle } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

const ROBOT_BOY_PRESETS = [
  { label: 'Kai', url: 'https://api.dicebear.com/7.x/bottts/svg?seed=robot_boy_kai' },
  { label: 'Neo', url: 'https://api.dicebear.com/7.x/bottts/svg?seed=robot_boy_neo' },
  { label: 'Milo', url: 'https://api.dicebear.com/7.x/bottts/svg?seed=robot_boy_milo' },
  { label: 'Spark', url: 'https://api.dicebear.com/7.x/bottts/svg?seed=robot_boy_spark' },
  { label: 'Cyber', url: 'https://api.dicebear.com/7.x/bottts/svg?seed=robot_boy_cyborg' },
];

const ROBOT_GIRL_PRESETS = [
  { label: 'Nova', url: 'https://api.dicebear.com/7.x/bottts/svg?seed=robot_girl_nova' },
  { label: 'Skye', url: 'https://api.dicebear.com/7.x/bottts/svg?seed=robot_girl_skye' },
  { label: 'Zara', url: 'https://api.dicebear.com/7.x/bottts/svg?seed=robot_girl_zara' },
  { label: 'Luna', url: 'https://api.dicebear.com/7.x/bottts/svg?seed=robot_girl_luna' },
  { label: 'Ruby', url: 'https://api.dicebear.com/7.x/bottts/svg?seed=robot_girl_ruby' },
];

export const MyProfileScreen: React.FC = () => {
  const { profile, updateProfile, setCurrentScreen } = useVybe();
  const [username, setUsername] = useState(profile?.username || '');
  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || 'https://api.dicebear.com/7.x/bottts/svg?seed=robot_boy_kai');
  const [avatarTab, setAvatarTab] = useState<'boy' | 'girl'>(
    profile?.avatar_url?.toLowerCase().includes('girl') ? 'girl' : 'boy'
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (profile) {
      setUsername(profile.username);
      setDisplayName(profile.display_name);
      setBio(profile.bio);
      setAvatarUrl(profile.avatar_url);
      setAvatarTab(profile.avatar_url?.toLowerCase().includes('girl') ? 'girl' : 'boy');
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setErrorMsg('');

    if (username.length < 3) {
      setErrorMsg('Username must be at least 3 characters.');
      return;
    }

    setSaving(true);
    try {
      const res = await updateProfile({
        username: username.trim(),
        display_name: displayName.trim(),
        bio: bio.trim(),
        avatar_url: avatarUrl.trim(),
      });

      if (res.success) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      } else {
        setErrorMsg(res.message || 'Could not update profile.');
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const currentPresets = avatarTab === 'boy' ? ROBOT_BOY_PRESETS : ROBOT_GIRL_PRESETS;

  return (
    <div className="w-full min-h-screen bg-[#0E0B16] text-[#F4F1FA] p-4 pb-24 space-y-6">
      <div className="flex items-center space-x-2">
        <button
          onClick={() => setCurrentScreen('home')}
          className="p-2 -ml-2 text-[#9A94AE] hover:text-[#F4F1FA] rounded-xl transition"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h2 className="text-xl font-black text-[#F4F1FA]">Edit My Profile</h2>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div className="flex flex-col items-center space-y-3 py-2">
          <div className="relative group">
            <img
              src={avatarUrl || 'https://api.dicebear.com/7.x/bottts/svg?seed=robot_boy_kai'}
              alt="avatar"
              className="w-24 h-24 rounded-3xl object-cover border-2 border-[#8B5CF6]/50 bg-[#1E1A2B] shadow-xl shadow-[#8B5CF6]/20"
            />
            <div className="absolute -bottom-1 -right-1 p-1 bg-[#1E1A2B] rounded-full border border-[#8B5CF6]/40 text-xs">
              {avatarTab === 'boy' ? '🤖' : '🎀'}
            </div>
          </div>

          <div className="flex items-center p-1 rounded-2xl bg-[#1E1A2B] border border-[#8B5CF6]/30">
            <button
              type="button"
              onClick={() => {
                setAvatarTab('boy');
                setAvatarUrl(ROBOT_BOY_PRESETS[0].url);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 ${
                avatarTab === 'boy'
                  ? 'bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] text-[#F4F1FA] shadow-md'
                  : 'text-[#9A94AE] hover:text-[#F4F1FA]'
              }`}
            >
              <span>🤖</span>
              <span>Robot Boy</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAvatarTab('girl');
                setAvatarUrl(ROBOT_GIRL_PRESETS[0].url);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 ${
                avatarTab === 'girl'
                  ? 'bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] text-[#F4F1FA] shadow-md'
                  : 'text-[#9A94AE] hover:text-[#F4F1FA]'
              }`}
            >
              <span>🎀</span>
              <span>Robot Girl</span>
            </button>
          </div>

          <div className="flex items-center space-x-2 pt-1 overflow-x-auto max-w-full pb-1">
            {currentPresets.map((preset) => {
              const isSelected = avatarUrl === preset.url;
              return (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setAvatarUrl(preset.url)}
                  className={`relative p-1 rounded-2xl transition transform active:scale-95 ${
                    isSelected
                      ? 'border-2 border-[#34F5C5] shadow-[0_0_12px_rgba(52,245,197,0.4)] bg-[#1E1A2B]'
                      : 'border border-transparent hover:border-[#8B5CF6]/40 bg-[#1E1A2B]/60'
                  }`}
                  title={preset.label}
                >
                  <img src={preset.url} alt={preset.label} className="w-11 h-11 rounded-xl object-cover" />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              const randId = Math.random().toString(36).substring(7);
              const seedPrefix = avatarTab === 'boy' ? 'robot_boy_' : 'robot_girl_';
              setAvatarUrl(`https://api.dicebear.com/7.x/bottts/svg?seed=${seedPrefix}${randId}`);
            }}
            className="text-xs text-[#34F5C5] hover:opacity-80 font-bold px-3.5 py-1.5 rounded-full bg-[#1E1A2B] border border-[#8B5CF6]/30 transition active:scale-95"
          >
            🎲 Randomize {avatarTab === 'boy' ? 'Robot Boy' : 'Robot Girl'}
          </button>
        </div>

        <div>
          <label className="text-xs font-semibold text-[#9A94AE]">Username (@)</label>
          <input
            type="text"
            value={username}
            maxLength={24}
            onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
            className="w-full bg-[#1E1A2B] border border-[#1E1A2B] rounded-xl p-3 text-xs text-[#F4F1FA] placeholder-[#9A94AE] focus:outline-none focus:border-[#8B5CF6] mt-1 font-mono"
            placeholder="username"
          />
          <span className="text-[10px] text-[#9A94AE]">Only letters, numbers, and underscores (3-24 chars)</span>
        </div>

        <div>
          <label className="text-xs font-semibold text-[#9A94AE]">Display Name</label>
          <input
            type="text"
            value={displayName}
            maxLength={50}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full bg-[#1E1A2B] border border-[#1E1A2B] rounded-xl p-3 text-xs text-[#F4F1FA] placeholder-[#9A94AE] focus:outline-none focus:border-[#8B5CF6] mt-1"
            placeholder="Your Name"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-[#9A94AE]">Bio</label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={140}
            className="w-full bg-[#1E1A2B] border border-[#1E1A2B] rounded-xl p-3 text-xs text-[#F4F1FA] placeholder-[#9A94AE] focus:outline-none focus:border-[#8B5CF6] mt-1 h-20"
            placeholder="Share your vibe..."
          />
          <div className="text-right text-[10px] text-[#9A94AE]">{bio.length}/140</div>
        </div>

        {errorMsg && (
          <div className="flex items-center space-x-2 text-[#EC4899] text-xs bg-[#EC4899]/15 p-3 rounded-xl border border-[#EC4899]/30">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] font-bold text-xs text-[#F4F1FA] flex items-center justify-center space-x-2 shadow-lg shadow-[#8B5CF6]/30 hover:opacity-95 active:scale-[0.99] transition"
        >
          {saved ? <Check className="w-4 h-4 text-[#34F5C5]" /> : null}
          <span>{saving ? 'Saving Changes...' : saved ? 'Saved Successfully!' : 'Save Profile'}</span>
        </button>
      </form>
    </div>
  );
};

export const FavouritesScreen: React.FC = () => {
  const { conversations, savedNames, setActiveConversation, setCurrentScreen, toggleFavourite } = useVybe();
  const favourites = conversations.filter((c) => c.is_favourite);

  return (
    <div className="w-full min-h-screen bg-[#0E0B16] text-[#F4F1FA] p-4 pb-24">
      <div className="mt-2 mb-6">
        <h2 className="text-2xl font-black flex items-center space-x-2 text-[#F4F1FA]">
          <span>Favourite Chats</span>
          <Heart className="w-5 h-5 fill-[#EC4899] text-[#EC4899]" />
        </h2>
        <p className="text-xs text-[#9A94AE] mt-1 leading-relaxed">
          Your pinned chats for instant access. Favourites are strictly personal to your account.
        </p>
      </div>

      {favourites.length === 0 ? (
        <div className="text-center py-20 text-[#9A94AE] text-sm space-y-2">
          <Heart className="w-8 h-8 text-[#9A94AE]/40 mx-auto" />
          <p>No favourite chats yet.</p>
          <p className="text-xs text-[#9A94AE]">Click the heart icon on any chat to pin it here.</p>
        </div>
      ) : (
        <div className="divide-y divide-[#1E1A2B]">
          {favourites.map((convo) => {
            const peer = convo.peer_profile;
            const friendId = peer?.id || '';
            const customNickname = savedNames[friendId];
            const primaryName = customNickname || peer?.display_name || peer?.username || 'Vaanix Friend';

            return (
              <div
                key={convo.id}
                onClick={() => {
                  setActiveConversation(convo);
                  setCurrentScreen('chat');
                }}
                className="py-4 flex items-center justify-between hover:bg-[#1E1A2B]/60 rounded-2xl px-2 cursor-pointer transition"
              >
                <div className="flex items-center space-x-3">
                  <img
                    src={peer?.avatar_url || 'https://api.dicebear.com/7.x/bottts/svg?seed=robot_girl_nova'}
                    alt="avatar"
                    className="w-12 h-12 rounded-2xl object-cover bg-[#1E1A2B] border border-[#1E1A2B]"
                  />
                  <div>
                    <h3 className="font-bold text-sm text-[#F4F1FA]">{primaryName}</h3>
                    <p className="text-xs text-[#9A94AE]">@{peer?.username}</p>
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavourite(convo.id);
                  }}
                  className="p-2 text-[#EC4899] hover:opacity-80 transition"
                  title="Unpin from favourites"
                >
                  <Heart className="w-4 h-4 fill-[#EC4899]" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const SettingsScreen: React.FC = () => {
  const { signOut, deleteAccount, setCurrentScreen } = useVybe();
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.origin);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <div className="w-full min-h-screen bg-[#0E0B16] text-[#F4F1FA] p-4 pb-24 space-y-6">
      <div className="mt-2">
        <h2 className="text-2xl font-black text-[#F4F1FA]">Settings</h2>
        <p className="text-xs text-[#9A94AE] mt-1">Manage security, privacy, and account settings.</p>
      </div>

      <div className="p-4 rounded-3xl bg-[#1E1A2B] border border-[#1E1A2B] divide-y divide-[#0E0B16] shadow-xl shadow-black/20">
        <button
          onClick={async () => {
            if (isInstallable) {
              const res = await install();
              if (!res) setShowInstallModal(true);
            } else {
              setShowInstallModal(true);
            }
          }}
          className="w-full py-3.5 flex items-center justify-between text-left text-sm font-semibold hover:text-[#34F5C5] transition group"
        >
          <div className="flex items-center space-x-3">
            <Download className="w-4 h-4 text-[#34F5C5]" />
            <div>
              <div className="font-bold text-sm text-[#F4F1FA] group-hover:text-[#34F5C5] transition-colors">
                Install App
              </div>
              <div className="text-[10px] text-[#9A94AE]">
                {isInstalled ? 'Installed as standalone app' : 'Install on PC, Mac, Android, or iOS'}
              </div>
            </div>
          </div>
          {isInstalled ? (
            <span className="text-[10px] text-[#34F5C5] bg-[#34F5C5]/10 px-2 py-0.5 rounded-full border border-[#34F5C5]/30">
              Active
            </span>
          ) : (
            <span className="text-xs text-[#34F5C5] font-bold">Install ›</span>
          )}
        </button>

        <button
          onClick={() => setCurrentScreen('my_profile')}
          className="w-full py-3.5 flex items-center justify-between text-left text-sm font-semibold hover:text-[#34F5C5] transition"
        >
          <div className="flex items-center space-x-3">
            <User className="w-4 h-4 text-[#8B5CF6]" />
            <span>Edit Profile</span>
          </div>
          <span className="text-[#9A94AE] text-xs">›</span>
        </button>

        <button
          onClick={() => setCurrentScreen('privacy')}
          className="w-full py-3.5 flex items-center justify-between text-left text-sm font-semibold hover:text-[#34F5C5] transition"
        >
          <div className="flex items-center space-x-3">
            <Lock className="w-4 h-4 text-[#34F5C5]" />
            <span>Privacy Controls</span>
          </div>
          <span className="text-[#9A94AE] text-xs">›</span>
        </button>

        <button
          onClick={() => setCurrentScreen('safety_center')}
          className="w-full py-3.5 flex items-center justify-between text-left text-sm font-semibold hover:text-[#34F5C5] transition"
        >
          <div className="flex items-center space-x-3">
            <Shield className="w-4 h-4 text-[#34F5C5]" />
            <span>Safety Centre & Guidelines</span>
          </div>
          <span className="text-[#9A94AE] text-xs">›</span>
        </button>

        <button
          onClick={() => setCurrentScreen('blocked_users')}
          className="w-full py-3.5 flex items-center justify-between text-left text-sm font-semibold hover:text-[#34F5C5] transition"
        >
          <div className="flex items-center space-x-3">
            <UserX className="w-4 h-4 text-[#EC4899]" />
            <span>Blocked Users</span>
          </div>
          <span className="text-[#9A94AE] text-xs">›</span>
        </button>
      </div>

      <div className="p-4 rounded-3xl bg-[#1E1A2B] border border-[#1E1A2B] space-y-3 shadow-xl shadow-black/20">
        <button
          onClick={() => signOut()}
          className="w-full py-3 rounded-2xl bg-[#0E0B16] border border-[#1E1A2B] font-bold text-xs text-[#9A94AE] hover:text-[#F4F1FA] flex items-center justify-center space-x-2 transition"
        >
          <LogOut className="w-4 h-4" />
          <span>Log Out</span>
        </button>

        <button
          onClick={() => setShowDeleteConfirm(true)}
          className="w-full py-3 rounded-2xl bg-[#EC4899]/15 border border-[#EC4899]/40 font-bold text-xs text-[#EC4899] hover:bg-[#EC4899]/25 flex items-center justify-center space-x-2 transition"
        >
          <Trash2 className="w-4 h-4" />
          <span>Delete Account</span>
        </button>
      </div>

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-[#1E1A2B] border border-[#EC4899]/40 rounded-3xl p-6 w-full max-w-sm space-y-4 shadow-2xl">
            <h3 className="text-lg font-black text-[#F4F1FA]">Delete Account?</h3>
            <p className="text-xs text-[#9A94AE] leading-relaxed">
              This will permanently remove your profile and username from Vaanix. This action cannot be undone.
            </p>
            <div className="flex space-x-2 pt-2">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-3 rounded-2xl bg-[#0E0B16] border border-[#1E1A2B] text-xs font-bold text-[#9A94AE]"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  setShowDeleteConfirm(false);
                  await deleteAccount();
                }}
                className="flex-1 py-3 rounded-2xl bg-[#EC4899] font-bold text-xs text-white"
              >
                Delete Forever
              </button>
            </div>
          </div>
        </div>
      )}

      {showInstallModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-[#1E1A2B] border border-[#8B5CF6]/40 rounded-3xl p-6 w-full max-w-sm space-y-4 shadow-2xl relative text-[#F4F1FA]">
            <button
              onClick={() => setShowInstallModal(false)}
              className="absolute top-4 right-4 p-2 text-[#9A94AE] hover:text-[#F4F1FA] rounded-full hover:bg-[#0E0B16]/50 transition"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#8B5CF6] to-[#EC4899] flex items-center justify-center shadow-lg shadow-[#8B5CF6]/30 shrink-0">
                <Laptop className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-base font-black text-[#F4F1FA]">Install Vaanix</h3>
                <p className="text-xs text-[#9A94AE]">PC, Mac, Android, or iOS</p>
              </div>
            </div>

            {isInstallable && (
              <button
                onClick={async () => {
                  const success = await install();
                  if (success) setShowInstallModal(false);
                }}
                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-[#34F5C5] font-black text-xs text-[#0E0B16] flex items-center justify-center space-x-2 shadow-lg shadow-[#8B5CF6]/30 active:scale-95 transition"
              >
                <Download className="w-4 h-4 text-[#0E0B16]" />
                <span>Tap to Install App</span>
              </button>
            )}

            <div className="space-y-2.5 bg-[#0E0B16]/80 border border-[#8B5CF6]/20 p-3.5 rounded-2xl text-xs text-[#9A94AE] leading-relaxed">
              <p className="font-bold text-[#34F5C5] flex items-center gap-1.5">
                <Laptop className="w-3.5 h-3.5" />
                <span>On PC (Chrome / Edge / Brave):</span>
              </p>
              <p className="text-[11px] text-[#F4F1FA]">
                Look at the right side of the browser URL address bar for the <strong className="text-[#34F5C5]">Install icon ⊕</strong> and click Install.
              </p>

              <p className="font-bold text-[#EC4899] flex items-center gap-1.5 pt-1 border-t border-[#1E1A2B]">
                <span>On iPhone / iPad (Safari):</span>
              </p>
              <p className="text-[11px] text-[#F4F1FA]">
                Tap the <strong className="text-[#F4F1FA]">Share</strong> icon in the toolbar, then tap <strong className="text-[#34F5C5]">Add to Home Screen</strong>.
              </p>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={handleCopyLink}
                className="flex-1 py-2.5 px-3 rounded-xl bg-[#0E0B16] hover:bg-[#0E0B16]/80 border border-[#1E1A2B] text-xs font-semibold text-[#9A94AE] hover:text-[#F4F1FA] transition flex items-center justify-center space-x-1.5"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-[#34F5C5]" /> : <ExternalLink className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? 'Link Copied!' : 'Copy Link'}</span>
              </button>
              <button
                onClick={() => setShowInstallModal(false)}
                className="py-2.5 px-5 rounded-xl bg-[#1E1A2B] hover:bg-[#1E1A2B]/80 text-xs font-bold text-[#F4F1FA] transition"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const PrivacyScreen: React.FC = () => {
  const { profile, updatePrivacy, setCurrentScreen } = useVybe();
  const [showLastSeen, setShowLastSeen] = useState(profile?.show_last_seen ?? true);
  const [allowRandom, setAllowRandom] = useState(profile?.allow_random_connect ?? true);

  return (
    <div className="w-full min-h-screen bg-[#0E0B16] text-[#F4F1FA] p-4 pb-24 space-y-6">
      <div className="flex items-center space-x-2">
        <button
          onClick={() => setCurrentScreen('settings')}
          className="p-2 -ml-2 text-[#9A94AE] hover:text-[#F4F1FA] rounded-xl transition"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h2 className="text-xl font-black text-[#F4F1FA]">Privacy Controls</h2>
      </div>

      <div className="p-5 rounded-3xl bg-[#1E1A2B] border border-[#1E1A2B] space-y-4 shadow-xl shadow-black/20">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-sm font-bold text-[#F4F1FA]">Show Online / Last Seen</h4>
            <p className="text-[11px] text-[#9A94AE]">Allow friends to view when you are active</p>
          </div>
          <input
            type="checkbox"
            checked={showLastSeen}
            onChange={(e) => {
              setShowLastSeen(e.target.checked);
              updatePrivacy({ show_last_seen: e.target.checked });
            }}
            className="w-5 h-5 accent-[#8B5CF6] rounded cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-[#0E0B16]">
          <div>
            <h4 className="text-sm font-bold text-[#F4F1FA]">Allow Random Matching</h4>
            <p className="text-[11px] text-[#9A94AE]">Opt into &ldquo;Find My Vibe&rdquo; random matchmaking</p>
          </div>
          <input
            type="checkbox"
            checked={allowRandom}
            onChange={(e) => {
              setAllowRandom(e.target.checked);
              updatePrivacy({ allow_random_connect: e.target.checked });
            }}
            className="w-5 h-5 accent-[#8B5CF6] rounded cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
};

export const SafetyCenterScreen: React.FC = () => {
  const { setCurrentScreen } = useVybe();

  return (
    <div className="w-full min-h-screen bg-[#0E0B16] text-[#F4F1FA] p-4 pb-24 space-y-6">
      <div className="flex items-center space-x-2">
        <button
          onClick={() => setCurrentScreen('settings')}
          className="p-2 -ml-2 text-[#9A94AE] hover:text-[#F4F1FA] rounded-xl transition"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h2 className="text-xl font-black text-[#F4F1FA]">Safety Centre</h2>
      </div>

      <div className="space-y-4">
        <div className="p-5 rounded-3xl bg-[#1E1A2B] border border-[#8B5CF6]/30 space-y-2 shadow-xl shadow-black/20">
          <h3 className="font-bold text-sm text-[#34F5C5]">1. No Phone Numbers Required</h3>
          <p className="text-xs text-[#9A94AE] leading-relaxed">
            Never share your telephone number. Vaanix is engineered exclusively to work with single-use connection codes and Google sign-in.
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-[#1E1A2B] border border-[#EC4899]/30 space-y-2 shadow-xl shadow-black/20">
          <h3 className="font-bold text-sm text-[#EC4899]">2. Instant Block & Report</h3>
          <p className="text-xs text-[#9A94AE] leading-relaxed">
            You are always in control. Block users to stop incoming messages immediately and permanently prevent rematching in Random Connect.
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-[#1E1A2B] border border-[#8B5CF6]/30 space-y-2 shadow-xl shadow-black/20">
          <h3 className="font-bold text-sm text-[#8B5CF6]">3. Zero-Exposure Policy</h3>
          <p className="text-xs text-[#9A94AE] leading-relaxed">
            Your email is strictly isolated in private owner-only records. Other members will only ever see your handle and chosen display name.
          </p>
        </div>
      </div>
    </div>
  );
};

export const BlockedUsersScreen: React.FC = () => {
  const { blockedUserIds, blockedProfiles, unblockUser, setCurrentScreen } = useVybe();

  return (
    <div className="w-full min-h-screen bg-[#0E0B16] text-[#F4F1FA] p-4 pb-24 space-y-6">
      <div className="flex items-center space-x-2">
        <button
          onClick={() => setCurrentScreen('settings')}
          className="p-2 -ml-2 text-[#9A94AE] hover:text-[#F4F1FA] rounded-xl transition"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h2 className="text-xl font-black text-[#F4F1FA]">Blocked Users</h2>
      </div>

      {blockedUserIds.length === 0 ? (
        <div className="text-center py-20 text-[#9A94AE] text-sm">
          You haven&apos;t blocked any users.
        </div>
      ) : (
        <div className="p-4 rounded-3xl bg-[#1E1A2B] border border-[#1E1A2B] divide-y divide-[#0E0B16] shadow-xl shadow-black/20">
          {blockedUserIds.map((id) => {
            const prof = blockedProfiles[id];
            return (
              <div key={id} className="py-3 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <img
                    src={prof?.avatar_url || 'https://api.dicebear.com/7.x/bottts/svg?seed=blocked'}
                    alt="avatar"
                    className="w-10 h-10 rounded-2xl bg-[#0E0B16] object-cover"
                  />
                  <div>
                    <p className="text-sm font-bold text-[#F4F1FA]">
                      {prof?.display_name || 'Blocked User'}
                    </p>
                    <p className="text-xs text-[#9A94AE] font-mono">
                      {prof?.username ? `@${prof.username}` : id}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => unblockUser(id)}
                  className="px-3 py-1.5 rounded-xl bg-[#0E0B16] border border-[#1E1A2B] hover:bg-[#8B5CF6]/20 text-xs font-semibold text-[#34F5C5] transition"
                >
                  Unblock
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
