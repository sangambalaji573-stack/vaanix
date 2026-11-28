import React from 'react';
import { useVybe } from '../context/VybeContext';
import { Compass, ShieldAlert, ArrowLeft, Radio } from 'lucide-react';

export const RandomConnectScreen: React.FC = () => {
  const { profile, isConnectingRandom, startRandomConnect, leaveRandomConnect, setCurrentScreen } = useVybe();
  const isRandomDisabled = profile?.allow_random_connect === false;

  const handleStartMatch = async () => {
    if (isRandomDisabled) return;
    await startRandomConnect();
  };

  const handleCancel = async () => {
    await leaveRandomConnect();
  };

  return (
    <div className="w-full min-h-screen bg-[#0E0B16] text-[#F4F1FA] p-6 flex flex-col justify-between pb-24">
      <div>
        <button
          onClick={() => {
            handleCancel();
            setCurrentScreen('home');
          }}
          className="p-2 -ml-2 text-[#9A94AE] hover:text-[#F4F1FA] rounded-xl transition"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <div className="mt-4 text-center space-y-3">
          <div className="inline-flex p-4 rounded-3xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] shadow-xl shadow-[#8B5CF6]/30">
            <Compass className="w-10 h-10 text-[#F4F1FA] animate-spin-slow" />
          </div>
          <h2 className="text-3xl font-black tracking-tight text-[#F4F1FA]">Find My Vibe</h2>
          <p className="text-xs text-[#9A94AE] max-w-xs mx-auto leading-relaxed">
            Discover and chat in real time with another online Vaanix user looking to match right now.
          </p>
        </div>
      </div>

      <div className="my-auto text-center py-8">
        {isRandomDisabled ? (
          <div className="p-5 rounded-3xl bg-[#1E1A2B] border border-[#EC4899]/30 space-y-3">
            <p className="text-sm font-bold text-[#F4F1FA]">Random Matching is Paused</p>
            <p className="text-xs text-[#9A94AE] leading-relaxed">
              You disabled &ldquo;Allow Random Matching&rdquo; in Privacy Controls. Enable it to connect with new people.
            </p>
            <button
              onClick={() => setCurrentScreen('privacy')}
              className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] text-xs font-bold text-[#F4F1FA] shadow-md shadow-[#8B5CF6]/20"
            >
              Open Privacy Controls
            </button>
          </div>
        ) : isConnectingRandom ? (
          <div className="space-y-6">
            <div className="relative w-40 h-40 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border border-[#8B5CF6]/30 animate-radar-ping" />
              <div className="absolute inset-4 rounded-full border border-[#EC4899]/40 animate-pulse" />
              <div className="absolute inset-8 rounded-full border-2 border-dashed border-[#34F5C5]/60 animate-spin-slow" />
              <div className="w-16 h-16 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] flex items-center justify-center shadow-lg shadow-[#8B5CF6]/40">
                <Radio className="w-8 h-8 text-[#F4F1FA] animate-pulse" />
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-sm font-bold text-[#34F5C5]">Waiting for another Vaanix user...</p>
              <p className="text-[11px] text-[#9A94AE]">You&apos;ll connect automatically as soon as someone joins</p>
            </div>

            <button
              onClick={handleCancel}
              className="px-6 py-2.5 rounded-full bg-[#1E1A2B] border border-[#1E1A2B] text-xs font-bold text-[#9A94AE] hover:text-[#F4F1FA] transition"
            >
              Cancel Match
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <button
              onClick={handleStartMatch}
              className="w-full py-5 rounded-3xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] font-extrabold text-base text-[#F4F1FA] shadow-2xl shadow-[#8B5CF6]/30 hover:opacity-95 active:scale-95 transition"
            >
              Find My Vibe ✨
            </button>
            <p className="text-[11px] text-[#9A94AE]">Real-time matchmaking queue with instant direct connection</p>
          </div>
        )}
      </div>

      <div className="p-4 rounded-2xl bg-[#1E1A2B] border border-[#1E1A2B] text-[11px] text-[#9A94AE] flex items-start space-x-2.5 shadow-md">
        <ShieldAlert className="w-4 h-4 text-[#34F5C5] shrink-0 mt-0.5" />
        <span>Vaanix safeguards apply: Block or report any user immediately if safety guidelines are breached.</span>
      </div>
    </div>
  );
};
