import React from 'react';
import { useVybe } from './context/VybeContext';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { AuthScreen, OtpVerifyScreen } from './screens/AuthScreens';
import { HomeScreen } from './screens/HomeScreen';
import { ConnectScreen } from './screens/ConnectScreen';
import { RandomConnectScreen } from './screens/RandomConnectScreen';
import { ChatScreen } from './screens/ChatScreen';
import {
  MyProfileScreen,
  FavouritesScreen,
  SettingsScreen,
  PrivacyScreen,
  SafetyCenterScreen,
  BlockedUsersScreen,
} from './screens/ProfileAndSettingsScreens';
import { Navigation } from './components/Navigation';
import { InAppNotificationToast } from './components/InAppNotificationToast';

export const AppContent: React.FC = () => {
  const { currentScreen, loading, inAppToast, dismissToast, openConversationById } = useVybe();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0E0B16] flex flex-col items-center justify-center text-[#F4F1FA] space-y-3">
        <div className="w-10 h-10 rounded-full border-2 border-[#8B5CF6] border-t-transparent animate-spin" />
        <span className="text-xs font-semibold tracking-wider text-[#9A94AE] uppercase">
          Entering Vaanix...
        </span>
      </div>
    );
  }

  const renderScreen = () => {
    switch (currentScreen) {
      case 'welcome':
        return <WelcomeScreen />;
      case 'register':
        return <AuthScreen mode="register" />;
      case 'login':
        return <AuthScreen mode="login" />;
      case 'otp_verify':
        return <OtpVerifyScreen />;
      case 'home':
        return <HomeScreen />;
      case 'connect':
        return <ConnectScreen />;
      case 'random_connect':
        return <RandomConnectScreen />;
      case 'chat':
        return <ChatScreen />;
      case 'random_chat':
        return <ChatScreen isRandomMode={true} />;
      case 'favourites':
        return <FavouritesScreen />;
      case 'my_profile':
        return <MyProfileScreen />;
      case 'settings':
        return <SettingsScreen />;
      case 'privacy':
        return <PrivacyScreen />;
      case 'safety_center':
        return <SafetyCenterScreen />;
      case 'blocked_users':
        return <BlockedUsersScreen />;
      default:
        return <HomeScreen />;
    }
  };

  const isChatView = currentScreen === 'chat' || currentScreen === 'random_chat';

  return (
    <div className="bg-[#0E0B16] min-h-screen flex flex-col justify-start relative text-[#F4F1FA]">
      <InAppNotificationToast
        notification={inAppToast}
        onDismiss={dismissToast}
        onOpen={openConversationById}
      />
      <div
        className={`w-full ${
          isChatView ? 'max-w-3xl' : 'max-w-md'
        } mx-auto min-h-screen shadow-2xl relative font-sans text-[#F4F1FA] border-x border-[#1E1A2B] flex flex-col bg-[#0E0B16] transition-all duration-200`}
      >
        <div className="flex-1 flex flex-col w-full">
          {renderScreen()}
        </div>
        <Navigation />
      </div>
    </div>
  );
};

export default function App() {
  return <AppContent />;
}
