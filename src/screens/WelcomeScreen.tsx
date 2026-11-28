import React, { useState } from 'react';
import { useVybe } from '../context/VybeContext';
import { Sparkles, ShieldCheck, Zap, ArrowRight, AlertCircle } from 'lucide-react';

export const WelcomeScreen: React.FC = () => {
  const { setCurrentScreen, signInWithGoogle } = useVybe();
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleQuickGoogleSignIn = async () => {
    setSigningIn(true);
    setErrorMsg('');
    const res = await signInWithGoogle();
    if (!res.success && res.error) {
      setErrorMsg(res.error);
    }
    setSigningIn(false);
  };

  return (
    <div className="min-h-screen flex flex-col justify-between p-6 bg-gradient-to-b from-[#1E1A2B] via-[#0E0B16] to-[#0E0B16] text-[#F4F1FA]">
      <div className="pt-12 text-center space-y-4">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-tr from-[#8B5CF6] via-[#EC4899] to-[#34F5C5] p-[2px] shadow-2xl shadow-[#8B5CF6]/30">
          <div className="w-full h-full bg-[#0E0B16] rounded-[22px] flex items-center justify-center">
            <Sparkles className="w-10 h-10 text-[#34F5C5] animate-pulse-subtle" />
          </div>
        </div>
        <h1 className="text-5xl font-black tracking-tight bg-gradient-to-r from-[#8B5CF6] via-[#EC4899] to-[#34F5C5] bg-clip-text text-transparent">
          VAANIX
        </h1>
        <p className="text-xs uppercase tracking-widest font-semibold text-[#9A94AE] max-w-xs mx-auto leading-relaxed">
          CONNECT WITHOUT NUMBERS. EXPRESS WITHOUT FEAR. STAY SAFE, STAY YOU.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 my-6">
        <div className="p-4 rounded-3xl bg-[#1E1A2B] border border-[#8B5CF6]/30 backdrop-blur-md shadow-lg shadow-black/20">
          <ShieldCheck className="w-6 h-6 text-[#34F5C5] mb-2" />
          <h4 className="text-sm font-bold text-[#F4F1FA]">Zero Numbers</h4>
          <p className="text-[11px] text-[#9A94AE] mt-1">Keep your private phone & identity 100% confidential.</p>
        </div>
        <div className="p-4 rounded-3xl bg-[#1E1A2B] border border-[#EC4899]/30 backdrop-blur-md shadow-lg shadow-black/20">
          <Zap className="w-6 h-6 text-[#EC4899] mb-2" />
          <h4 className="text-sm font-bold text-[#F4F1FA]">Find Your Vibe</h4>
          <p className="text-[11px] text-[#9A94AE] mt-1">Real-time match instantly with people across the app.</p>
        </div>
      </div>

      <div className="space-y-3 pb-8">
        {errorMsg && (
          <div className="flex items-center space-x-2 text-[#EC4899] text-xs bg-[#EC4899]/15 p-3 rounded-xl border border-[#EC4899]/30">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          onClick={handleQuickGoogleSignIn}
          disabled={signingIn}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] font-bold text-[#F4F1FA] shadow-lg shadow-[#8B5CF6]/30 hover:opacity-95 transition active:scale-[0.98] disabled:opacity-50 flex items-center justify-center space-x-2"
        >
          <span>{signingIn ? 'Connecting...' : 'Continue with Google'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <button
          onClick={() => setCurrentScreen('login')}
          className="w-full py-4 rounded-2xl bg-[#1E1A2B] border border-[#1E1A2B] font-semibold text-[#9A94AE] hover:text-[#F4F1FA] transition"
        >
          More Sign-In Details
        </button>
      </div>
    </div>
  );
};
