import React, { useState } from 'react';
import { useVybe } from '../context/VybeContext';
import { UserPlus, Copy, Check, UserCheck, Clock, Share2, Sparkles, AlertCircle } from 'lucide-react';

export const ConnectScreen: React.FC = () => {
  const {
    generateNewCode,
    redeemCode,
    connectionRequests,
    acceptRequest,
    rejectRequest,
  } = useVybe();

  const [activeCode, setActiveCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [inputCode, setInputCode] = useState('');
  const [loadingCode, setLoadingCode] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [countdown, setCountdown] = useState<number>(600); // 10 minutes

  React.useEffect(() => {
    if (!activeCode) return;
    const interval = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [activeCode]);

  const handleGenerate = async () => {
    setLoadingCode(true);
    setStatusMsg(null);
    const code = await generateNewCode();
    setActiveCode(code);
    setCountdown(600);
    setLoadingCode(false);
  };

  const handleCopy = () => {
    if (!activeCode) return;
    navigator.clipboard.writeText(activeCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = () => {
    if (!activeCode) return;
    if (navigator.share) {
      navigator.share({
        title: 'Connect on Vaanix',
        text: `Here is my one-time Vaanix code: ${activeCode} (Valid for 10 minutes)`,
      }).catch(() => {});
    } else {
      handleCopy();
    }
  };

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputCode.trim()) return;

    setStatusMsg(null);
    const result = await redeemCode(inputCode.trim());
    if (result.success) {
      setStatusMsg({ type: 'ok', text: 'Connection request sent successfully! Friend will receive it.' });
      setInputCode('');
    } else {
      setStatusMsg({ type: 'err', text: result.message || 'Failed to redeem code.' });
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="min-h-screen bg-[#0E0B16] text-[#F4F1FA] p-4 pb-24 space-y-6">
      <div className="mt-2">
        <h2 className="text-2xl font-black tracking-tight text-[#F4F1FA]">Connect With Friends</h2>
        <p className="text-xs text-[#9A94AE] mt-1 leading-relaxed">
          Add friends directly using single-use 6-character connection codes without sharing your phone number or email.
        </p>
      </div>

      {/* Generate Section */}
      <div className="p-5 rounded-3xl bg-[#1E1A2B] border border-[#8B5CF6]/30 backdrop-blur-md space-y-4 shadow-xl shadow-black/20">
        <div className="flex items-center space-x-2 text-[#34F5C5]">
          <UserPlus className="w-5 h-5" />
          <h3 className="font-bold text-sm text-[#F4F1FA]">Your One-Time Connection Code</h3>
        </div>

        {activeCode ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between bg-[#0E0B16] p-4 rounded-2xl border border-[#8B5CF6]/40">
              <span className="text-3xl font-mono font-black tracking-widest text-[#34F5C5]">
                {activeCode}
              </span>
              <div className="flex space-x-1.5">
                <button
                  onClick={handleCopy}
                  className="p-2.5 rounded-xl bg-[#1E1A2B] text-[#34F5C5] hover:bg-[#8B5CF6]/20 transition"
                  title="Copy Code"
                >
                  {copied ? <Check className="w-4 h-4 text-[#34F5C5]" /> : <Copy className="w-4 h-4" />}
                </button>
                <button
                  onClick={handleShare}
                  className="p-2.5 rounded-xl bg-[#1E1A2B] text-[#F4F1FA] hover:bg-[#8B5CF6]/20 transition"
                  title="Share Code"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#9A94AE] px-1">
              <div className="flex items-center space-x-1.5">
                <Clock className="w-3.5 h-3.5 text-[#EC4899]" />
                <span>Expires in <strong className="text-[#34F5C5]">{formatTime(countdown)}</strong></span>
              </div>
              <span className="text-[#9A94AE]">Single-use only</span>
            </div>

            <button
              onClick={handleGenerate}
              disabled={loadingCode}
              className="text-xs text-[#8B5CF6] hover:text-[#34F5C5] font-medium underline"
            >
              Generate another code
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-[#9A94AE]">
              Generate a secure 6-character code to share with a friend. Once used or after 10 minutes, the code self-destructs.
            </p>
            <button
              onClick={handleGenerate}
              disabled={loadingCode}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] font-bold text-sm text-[#F4F1FA] shadow-lg shadow-[#8B5CF6]/30 hover:opacity-95 active:scale-[0.99] transition"
            >
              {loadingCode ? 'Generating Secure Code...' : 'Generate 6-Character Code ✨'}
            </button>
          </div>
        )}
      </div>

      {/* Redeem Input */}
      <div className="p-5 rounded-3xl bg-[#1E1A2B] border border-[#1E1A2B] space-y-4 shadow-xl shadow-black/20">
        <h3 className="font-bold text-sm text-[#F4F1FA]">Enter Friend&apos;s Connection Code</h3>
        <p className="text-xs text-[#9A94AE]">
          Paste the 6-character code your friend generated for you:
        </p>

        <form onSubmit={handleRedeem} className="space-y-3">
          <input
            type="text"
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            placeholder="e.g. A7K2P9"
            maxLength={6}
            className="w-full bg-[#0E0B16] border border-[#1E1A2B] rounded-2xl p-3.5 font-mono text-center text-xl font-bold tracking-widest text-[#F4F1FA] placeholder-[#9A94AE] focus:outline-none focus:border-[#8B5CF6] transition"
          />

          {statusMsg && (
            <div
              className={`text-xs p-3 rounded-xl flex items-center space-x-2 ${
                statusMsg.type === 'ok'
                  ? 'bg-[#34F5C5]/15 text-[#34F5C5] border border-[#34F5C5]/30'
                  : 'bg-[#EC4899]/15 text-[#EC4899] border border-[#EC4899]/30'
              }`}
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{statusMsg.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={!inputCode.trim()}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] font-bold text-sm text-[#F4F1FA] disabled:opacity-40 transition active:scale-[0.99] shadow-md shadow-[#8B5CF6]/20"
          >
            Send Connection Request
          </button>
        </form>
      </div>

      {/* Incoming Requests List */}
      {connectionRequests.length > 0 && (
        <div className="p-5 rounded-3xl bg-[#1E1A2B] border border-[#8B5CF6]/30 space-y-3 shadow-xl shadow-black/20">
          <div className="flex items-center space-x-2 text-[#EC4899]">
            <UserCheck className="w-5 h-5" />
            <h3 className="font-bold text-sm text-[#F4F1FA]">Incoming Connection Requests ({connectionRequests.length})</h3>
          </div>
          <div className="divide-y divide-[#0E0B16]">
            {connectionRequests.map((req) => (
              <div key={req.id} className="py-3 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <img
                    src={req.sender_profile?.avatar_url || 'https://api.dicebear.com/7.x/bottts/svg?seed=robot_boy_kai'}
                    alt="avatar"
                    className="w-10 h-10 rounded-2xl bg-[#0E0B16] object-cover border border-[#8B5CF6]/30"
                  />
                  <div>
                    <h4 className="text-sm font-bold text-[#F4F1FA]">
                      {req.sender_profile?.display_name || 'New Friend'}
                    </h4>
                    <p className="text-xs text-[#9A94AE]">@{req.sender_profile?.username}</p>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => acceptRequest(req.id)}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] text-xs font-bold text-[#F4F1FA] hover:opacity-95 transition shadow-sm"
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => rejectRequest(req.id)}
                    className="px-3 py-1.5 rounded-xl bg-[#0E0B16] border border-[#1E1A2B] text-xs font-semibold text-[#9A94AE] hover:text-[#F4F1FA] transition"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
