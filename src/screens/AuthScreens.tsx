import React, { useState } from 'react';
import { useVybe } from '../context/VybeContext';
import { ArrowLeft, AlertCircle, ShieldCheck, Sparkles } from 'lucide-react';

export const AuthScreen: React.FC<{ mode: 'login' | 'register' }> = ({ mode }) => {
  const { setCurrentScreen, signInWithGoogle } = useVybe();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrorMessage('');
    const res = await signInWithGoogle();
    setLoading(false);
    if (!res.success && res.error) {
      setErrorMessage(res.error);
    }
  };

  return (
    <div className="min-h-screen p-6 bg-[#0E0B16] text-[#F4F1FA] flex flex-col justify-between">
      <div>
        <button
          onClick={() => setCurrentScreen('welcome')}
          className="p-2 -ml-2 text-[#9A94AE] hover:text-[#F4F1FA] rounded-xl transition"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <div className="mt-8 space-y-2">
          <h2 className="text-3xl font-extrabold text-[#F4F1FA]">
            {mode === 'register' ? 'Create Account' : 'Welcome Back'}
          </h2>
          <p className="text-sm text-[#9A94AE]">
            Sign in securely with Google. No phone number required and your email stays strictly private.
          </p>
        </div>

        <div className="mt-8 space-y-4">
          <div className="p-4 rounded-2xl bg-[#1E1A2B] border border-[#8B5CF6]/30 flex items-start space-x-3">
            <ShieldCheck className="w-5 h-5 text-[#34F5C5] shrink-0 mt-0.5" />
            <div className="text-xs text-[#9A94AE] leading-relaxed">
              Your Google account is only used for private authentication. Friends only see your chosen <strong className="text-[#F4F1FA]">@username</strong> and robot avatar.
            </div>
          </div>

          {errorMessage && (
            <div className="flex items-center space-x-2 text-[#EC4899] text-xs bg-[#EC4899]/15 p-3 rounded-xl border border-[#EC4899]/30">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] font-bold text-sm text-[#F4F1FA] shadow-lg shadow-[#8B5CF6]/30 disabled:opacity-50 active:scale-[0.99] transition flex items-center justify-center space-x-2"
          >
            <Sparkles className="w-4 h-4 text-[#34F5C5]" />
            <span>{loading ? 'Signing in...' : 'Continue with Google'}</span>
          </button>
        </div>
      </div>

      <div className="text-center text-xs text-[#9A94AE] pb-4">
        Protected by Firebase Authentication & Cloud Firestore Security Rules.
      </div>
    </div>
  );
};

export const OtpVerifyScreen: React.FC = () => {
  return <AuthScreen mode="login" />;
};
