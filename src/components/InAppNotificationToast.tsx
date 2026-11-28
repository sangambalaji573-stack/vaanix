import React from 'react';
import { X, MessageSquare, ArrowRight } from 'lucide-react';

export interface ToastNotificationData {
  title: string;
  body: string;
  avatarUrl?: string;
  conversationId: string;
}

interface InAppNotificationToastProps {
  notification: ToastNotificationData | null;
  onDismiss: () => void;
  onOpen: (conversationId: string) => void;
}

export const InAppNotificationToast: React.FC<InAppNotificationToastProps> = ({
  notification,
  onDismiss,
  onOpen,
}) => {
  if (!notification) return null;

  return (
    <div className="fixed top-3 left-4 right-4 z-50 max-w-sm mx-auto animate-in fade-in slide-in-from-top-4 duration-300">
      <div
        onClick={() => onOpen(notification.conversationId)}
        className="bg-[#1E1A2B]/95 border border-[#8B5CF6]/40 backdrop-blur-xl p-3.5 rounded-2xl shadow-2xl shadow-black/60 flex items-center justify-between cursor-pointer hover:border-[#8B5CF6] transition group active:scale-[0.99]"
      >
        <div className="flex items-center space-x-3 min-w-0 pr-2">
          <div className="relative shrink-0">
            <img
              src={notification.avatarUrl || 'https://api.dicebear.com/7.x/bottts/svg?seed=vaanix_toast'}
              alt="sender"
              className="w-10 h-10 rounded-xl object-cover bg-[#0E0B16] border border-[#8B5CF6]/30"
            />
            <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] rounded-full flex items-center justify-center ring-2 ring-[#0E0B16]">
              <MessageSquare className="w-2 h-2 text-[#F4F1FA]" />
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex items-center space-x-1.5">
              <span className="font-bold text-xs text-[#F4F1FA] truncate">{notification.title}</span>
              <span className="text-[9px] font-bold text-[#0E0B16] bg-[#34F5C5] px-1.5 py-0.5 rounded-full shadow-sm">
                New
              </span>
            </div>
            <p className="text-[11px] text-[#9A94AE] truncate mt-0.5">{notification.body}</p>
          </div>
        </div>

        <div className="flex items-center space-x-1 shrink-0">
          <div className="p-1.5 rounded-lg bg-[#0E0B16] text-[#34F5C5] group-hover:bg-[#8B5CF6]/20 transition">
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDismiss();
            }}
            className="p-1.5 rounded-lg text-[#9A94AE] hover:text-[#F4F1FA] transition"
            title="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
