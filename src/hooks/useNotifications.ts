import { useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';

interface NotificationOptions {
  title: string;
  body: string;
  icon?: string;
  tag?: string;
  silent?: boolean;
  requireInteraction?: boolean;
}

export const useNotifications = () => {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize notification sound
  useEffect(() => {
    // Create audio element for notification sound
    audioRef.current = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhCT2OzfPWfzEGLITO8tmKOQcZab3s6KBODAx1u+/hn2sVDFWq5O+zZB0GGZXL7ddwJQUqeMj82oEMBEGm4/C0YhuBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhCT2OzfPWfzEGLITO8tmKOQcZab3s6KBODAx1u+/hn2sVDFWq5O+zZB0GGZXL7ddwJQUqeMj82oEqAoUXrTp66pVFApGn+DyvmwhCT2OzfPWfzEGLITO8tmKOQcZab3s6KBODAx1u+/hn2sVDFWq5O+zZB0GGZXL7ddwJQUqeMj82oEqEhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhCT2OzfPWfzEGLITO8tmKOQcZab3s6KBODAx1u+/hn2sVDFWq5O+zZB0GGZXL7ddwJQUqeMj82oE=');
    audioRef.current.volume = 0.7;
  }, []);

  const playNotificationSound = useCallback(() => {
    try {
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch((error) => {
          console.log('Could not play notification sound:', error);
        });
      }
    } catch (error) {
      console.log('Error playing notification sound:', error);
    }
  }, []);

  const requestPermission = useCallback(async (): Promise<NotificationPermission> => {
    if (!('Notification' in window)) {
      console.log('This browser does not support desktop notifications');
      return 'denied';
    }

    if (Notification.permission === 'granted') {
      return 'granted';
    }

    if (Notification.permission === 'denied') {
      return 'denied';
    }

    // Request permission
    const permission = await Notification.requestPermission();
    return permission;
  }, []);

  const showNotification = useCallback(async (options: NotificationOptions) => {
    const {
      title,
      body,
      icon = '/favicon.ico',
      tag = 'app-notification',
      silent = false,
      requireInteraction = false
    } = options;

    // Always show toast notification
    toast(title, {
      description: body,
      duration: 5000,
    });

    // Play sound if not silent
    if (!silent) {
      playNotificationSound();
    }

    // Check if we can show browser notification
    const permission = await requestPermission();
    
    if (permission === 'granted') {
      try {
        // Check if the page is visible
        const isPageVisible = document.visibilityState === 'visible';
        
        // Show browser notification if page is not visible or if requireInteraction is true
        if (!isPageVisible || requireInteraction) {
          const notification = new Notification(title, {
            body,
            icon,
            tag,
            silent: silent,
            requireInteraction: requireInteraction,
          });

          // Handle vibration for mobile devices
          if (!silent && 'vibrate' in navigator) {
            navigator.vibrate([200, 100, 200]);
          }

          // Auto-close notification after 8 seconds if not requiring interaction
          if (!requireInteraction) {
            setTimeout(() => {
              notification.close();
            }, 8000);
          }

          // Handle notification click
          notification.onclick = () => {
            window.focus();
            notification.close();
          };

          return notification;
        }
      } catch (error) {
        console.log('Error showing browser notification:', error);
      }
    }

    return null;
  }, [playNotificationSound, requestPermission]);

  const showChatNotification = useCallback(async (senderName: string, message: string, isSupport = false) => {
    const title = isSupport ? 'Nuevo mensaje de soporte' : 'Nuevo mensaje de chat';
    const body = `${senderName}: ${message}`;
    
    return showNotification({
      title,
      body,
      tag: isSupport ? 'support-chat' : 'chat-support',
      requireInteraction: true, // Important messages should require interaction
    });
  }, [showNotification]);

  // Initialize permission request on mount
  useEffect(() => {
    requestPermission();
  }, [requestPermission]);

  return {
    showNotification,
    showChatNotification,
    requestPermission,
    playNotificationSound,
    isSupported: 'Notification' in window,
  };
};