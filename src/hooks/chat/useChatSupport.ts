import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '../useAuth';
import { useChatUsers } from './useChatUsers';
import { useChatMessages } from './useChatMessages';
import { useChatConversations } from './useChatConversations';
import { useChatRealtime } from './useChatRealtime';
import { ChatUser } from './types';

export const useChatSupport = () => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [userRole, setUserRole] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<any>(null);

  const { users, loadUsers, updateUserOnlineStatus } = useChatUsers();
  const { messages, setMessages, loadMessages, addNewMessage, sendMessage: sendMessageBase, sendFile: sendFileBase, copyMessage } = useChatMessages();
  const { conversation, findOrCreateConversation, updateParticipantPresence } = useChatConversations();

  // Set up real-time subscriptions
  useChatRealtime({
    user,
    conversation,
    loadMessages,
    addNewMessage,
    loadUsers: (userId: string) => loadUsers(userId),
    updateUserOnlineStatus,
  });

  // Wrapper functions to include required parameters
  const sendMessage = useCallback(async (content: string) => {
    if (!user || !conversation) return;
    setIsLoading(true);
    try {
      await sendMessageBase(conversation.id, user.id, content);
    } finally {
      setIsLoading(false);
    }
  }, [user, conversation, sendMessageBase]);

  const sendFile = useCallback(async (file: File) => {
    if (!user || !conversation) return;
    setIsLoading(true);
    try {
      await sendFileBase(conversation.id, user.id, file);
    } finally {
      setIsLoading(false);
    }
  }, [user, conversation, sendFileBase]);

  // Load conversation history with a specific user
  const loadConversationHistory = useCallback(async (targetUserId: string) => {
    if (!user) return;

    setIsLoading(true);
    try {
      // Find target user info
      const targetUser = users.find(u => u.user_id === targetUserId);
      if (!targetUser) return;

      // Find or create conversation
      const conversationId = await findOrCreateConversation(
        user.id, 
        targetUserId, 
        targetUser.full_name
      );
      
      if (conversationId) {
        // Clear current messages first to avoid mixing conversations
        setMessages([]);
        await loadMessages(conversationId);
        // Update presence when joining conversation
        await updateParticipantPresence(conversationId, user.id, true);
      }
    } finally {
      setIsLoading(false);
    }
  }, [user, users, findOrCreateConversation, loadMessages, updateParticipantPresence]);

  // Initialize on mount
  useEffect(() => {
    if (!user) return;

    const init = async () => {
      try {
        // Load user role and profile info
        const { data: profileData } = await supabase
          .from('profiles')
          .select('role, full_name, email, area')
          .eq('user_id', user.id)
          .maybeSingle();
        
        const role = profileData?.role || 'usuario';
        setUserRole(role);
        setCurrentUser({
          id: user.id,
          email: user.email,
          full_name: profileData?.full_name || '',
          role: role,
          area: profileData?.area || ''
        });

        // Load all available users
        console.log('Loading users for chat, current user:', user.id);
        await loadUsers(user.id);
      } catch (error) {
        console.error('Error during chat initialization:', error);
      }
    };

    init();
  }, [user, loadUsers]);

  // Handle presence on mount/unmount
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (conversation && user) {
        updateParticipantPresence(conversation.id, user.id, false);
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    
    return () => {
      if (conversation && user) {
        updateParticipantPresence(conversation.id, user.id, false);
      }
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [updateParticipantPresence, conversation, user]);

  return {
    users,
    messages,
    conversation,
    currentUser,
    userRole,
    isLoading,
    sendMessage,
    sendFile,
    copyMessage,
    loadConversationHistory,
    updatePresence: (isOnline: boolean) => {
      if (conversation && user) {
        updateParticipantPresence(conversation.id, user.id, isOnline);
      }
    },
  };
};

// Export types for convenience
export type { ChatUser, ChatMessage, ChatConversation, MessageContextMenuAction } from './types';