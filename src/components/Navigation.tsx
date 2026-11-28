import React from 'react';
import { useVybe } from '../context/VybeContext';
import { MessageSquare, Compass, UserPlus, Star } from 'lucide-react';

export const Navigation: React.FC = () => {
  const { currentScreen, setCurrentScreen, connectionRequests } = useVybe();

  const navItems = [
    { id: 'home', label: 'Chats', icon: MessageSquare },
    { id: 'favourites', label: 'Favourites', icon: Star },
    { id: 'random_connect', label: 'Find Vibe', icon: Compass },
    { id: 'connect', label: 'Connect', icon: UserPlus, badge: connectionRequests.length },
  ];

  // Hidden on full screen messaging / onboarding
  if (['welcome', 'register', 'login', 'otp_verify', 'chat', 'random_chat'].includes(currentScreen)) {
    return null;
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[#0E0B16]/95 backdrop-blur-xl border-t border-[#1E1A2B] max-w-md mx-auto transition-all">
      <div className="flex justify-around items-center h-16 px-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentScreen === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentScreen(item.id)}
              className={`relative flex flex-col items-center justify-center min-w-[56px] min-h-[48px] py-1 transition-all duration-200 ${
                isActive ? 'text-[#34F5C5] scale-105' : 'text-[#9A94AE] hover:text-[#F4F1FA]'
              }`}
            >
              <Icon className="w-5 h-5 mb-1" />
              <span className="text-[10px] tracking-wide font-medium">{item.label}</span>
              {!!item.badge && item.badge > 0 && (
                <span className="absolute top-1 right-2 bg-[#34F5C5] text-[#0E0B16] text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center shadow-[0_0_8px_#34F5C5]">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
