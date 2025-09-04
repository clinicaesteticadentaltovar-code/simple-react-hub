import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';
import { useRegularUserSupport } from './support/useRegularUserSupport';
import { useAdminSupport } from './support/useAdminSupport';
import { sendMessage as sendMessageUtil, sendFile as sendFileUtil, updatePresence as updatePresenceUtil } from './support/useSupportUtils';

export const useSupport = () => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [userRole, setUserRole] = useState<string>('');

  // Initialize appropriate hook based on user role
  const regularUserSupport = useRegularUserSupport(user?.id || '');
  const adminSupport = useAdminSupport(user?.id || '');

  // Determine which hook's data to use based on user role
  const isAdmin = userRole === 'ti';
  const currentHook = isAdmin ? adminSupport : regularUserSupport;

  // Send text message
  const sendMessage = useCallback(async (content: string) => {
    if (!user || !currentHook.conversation) return;

    setIsLoading(true);
    try {
      await sendMessageUtil(currentHook.conversation.id, user.id, content);
      toast.success('Mensaje enviado');
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Error al enviar mensaje');
    } finally {
      setIsLoading(false);
    }
  }, [user, currentHook.conversation]);

  // Upload and send file
  const sendFile = useCallback(async (file: File) => {
    if (!user || !currentHook.conversation) return;

    setIsLoading(true);
    try {
      await sendFileUtil(currentHook.conversation.id, user.id, file);
      toast.success('Archivo enviado');
    } catch (error) {
      console.error('Error sending file:', error);
      toast.error('Error al enviar archivo');
    } finally {
      setIsLoading(false);
    }
  }, [user, currentHook.conversation]);

  // Update user presence
  const updatePresence = useCallback(async (isOnline: boolean, isTyping: boolean = false) => {
    if (!user || !currentHook.conversation) return;

    await updatePresenceUtil(currentHook.conversation.id, user.id, isOnline, isTyping);
  }, [user, currentHook.conversation]);

  // Select user (admin only)
  const selectUser = useCallback(async (targetUser: any) => {
    if (!isAdmin || !adminSupport.initializeConversationWithUser) return;
    
    setIsLoading(true);
    try {
      await adminSupport.initializeConversationWithUser(targetUser);
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin, adminSupport]);

  // Set up real-time subscriptions
  useEffect(() => {
    if (!user) return;

    // Subscribe to messages
    const messagesChannel = supabase
      .channel('support-messages-global')
      .on('postgres_changes', 
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'support_messages'
        }, 
        async (payload) => {
          const newMessage = payload.new;
          
          // Always reload messages for the current conversation
          if (currentHook.conversation && currentHook.conversation.id === newMessage.conversation_id) {
            await currentHook.refreshMessages();
          }
          
          // Check if this message is relevant for notifications
          const { data: relevantConv } = await supabase
            .from('support_participants')
            .select('conversation_id')
            .eq('conversation_id', newMessage.conversation_id)
            .eq('user_id', user.id)
            .maybeSingle();

          if (relevantConv && newMessage.sender_id !== user.id) {
            // Get sender info for notification
            const { data: sender } = await supabase
              .from('profiles')
              .select('full_name')
              .eq('user_id', newMessage.sender_id)
              .maybeSingle();
            
            // Show notification
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification('Nuevo mensaje de soporte', {
                body: `${sender?.full_name || 'Usuario'}: ${newMessage.content || 'Archivo adjunto'}`,
                icon: '/favicon.ico',
                tag: 'support-chat',
              });
            }
            
            // Toast notification
            toast(`Nuevo mensaje de ${sender?.full_name || 'Usuario'}`, {
              description: newMessage.content || 'Archivo adjunto',
              duration: 4000,
            });
          }
        }
      )
      .subscribe();

    // Subscribe to participant updates
    const participantsChannel = supabase
      .channel('support-participants-global')
      .on('postgres_changes', 
        { 
          event: 'UPDATE', 
          schema: 'public', 
          table: 'support_participants'
        }, 
        async () => {
          await currentHook.refreshParticipants();
          if (isAdmin && adminSupport.loadAllUsers) {
            await adminSupport.loadAllUsers();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(messagesChannel);
      supabase.removeChannel(participantsChannel);
    };
  }, [user, currentHook, isAdmin, adminSupport]);

  // Load user role and initialize conversation
  useEffect(() => {
    if (!user) return;

    const init = async () => {
      try {
        // First load user role
        const { data: roleData } = await supabase
          .from('profiles')
          .select('role')
          .eq('user_id', user.id)
          .maybeSingle();
        
        const role = roleData?.role || '';
        setUserRole(role);

        // Initialize appropriate hook
        if (role === 'ti') {
          await adminSupport.loadAllUsers();
        } else {
          await regularUserSupport.initializeConversation();
        }
      } catch (error) {
        console.error('Error during initialization:', error);
      }
    };

    init();
  }, [user]);

  // Update presence when component mounts/unmounts
  useEffect(() => {
    const handleBeforeUnload = () => {
      updatePresence(false);
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    
    return () => {
      updatePresence(false);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [updatePresence]);

  return {
    messages: currentHook.messages || [],
    participants: currentHook.participants || [],
    allUsers: isAdmin ? adminSupport.allUsers : [],
    conversation: currentHook.conversation,
    isLoading,
    userRole,
    selectedUser: isAdmin ? adminSupport.selectedUser : null,
    sendMessage,
    sendFile,
    updatePresence,
    selectUser,
  };
};