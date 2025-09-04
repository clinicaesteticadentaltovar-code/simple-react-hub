import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { SupportMessage, SupportParticipant, SupportConversation } from '@/types/support';
import { loadMessages, getAdminProfile } from './useSupportUtils';
import { toast } from 'sonner';

export const useRegularUserSupport = (userId: string) => {
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [participants, setParticipants] = useState<SupportParticipant[]>([]);
  const [conversation, setConversation] = useState<SupportConversation | null>(null);

  const loadParticipants = useCallback(async (conversationId: string) => {
    try {
      const adminProfile = await getAdminProfile();
      
      if (!adminProfile) {
        console.warn('Admin profile not found');
        setParticipants([]);
        return;
      }

      // Check if admin is online by looking at support_participants
      const { data: adminParticipant } = await supabase
        .from('support_participants')
        .select('is_online, is_typing, last_seen')
        .eq('conversation_id', conversationId)
        .eq('user_id', adminProfile.user_id)
        .maybeSingle();

      const adminParticipantData = {
        id: `admin-${conversationId}`,
        conversation_id: conversationId,
        user_id: adminProfile.user_id,
        joined_at: new Date().toISOString(),
        last_seen: adminParticipant?.last_seen || new Date().toISOString(),
        is_online: adminProfile.status === 'En Línea',
        is_typing: adminParticipant?.is_typing || false,
        user: {
          full_name: adminProfile.full_name,
          email: adminProfile.email,
          role: adminProfile.role,
          area: adminProfile.area,
          status: adminProfile.status
        }
      };

      setParticipants([adminParticipantData]);
    } catch (error) {
      console.error('Error loading participants:', error);
      setParticipants([]);
    }
  }, []);

  const initializeConversation = useCallback(async () => {
    if (!userId) return;

    try {
      // Check if user already has an active conversation
      const { data: existingConversation, error: convError } = await supabase
        .from('support_conversations')
        .select('*')
        .eq('created_by', userId)
        .eq('status', 'active')
        .maybeSingle();

      if (convError) throw convError;

      if (existingConversation) {
        setConversation(existingConversation);
        // Load messages and participants
        const messagesData = await loadMessages(existingConversation.id);
        setMessages(messagesData);
        await loadParticipants(existingConversation.id);
        return existingConversation.id;
      }

      // Create new conversation
      const { data: newConversation, error: createError } = await supabase
        .from('support_conversations')
        .insert({
          title: 'Consulta de Soporte',
          created_by: userId,
          assigned_to: null,
        })
        .select()
        .single();

      if (createError) throw createError;

      // Add user as participant
      const { error: userParticipantError } = await supabase
        .from('support_participants')
        .insert({
          conversation_id: newConversation.id,
          user_id: userId,
          is_online: true,
        });

      if (userParticipantError) throw userParticipantError;

      // Add supervisor TI as participant
      const adminProfile = await getAdminProfile();
      if (adminProfile) {
        await supabase
          .from('support_participants')
          .insert({
            conversation_id: newConversation.id,
            user_id: adminProfile.user_id,
            is_online: false,
          });
      }

      setConversation(newConversation);
      setMessages([]);
      await loadParticipants(newConversation.id);
      return newConversation.id;
    } catch (error) {
      console.error('Error initializing conversation:', error);
      toast.error(`Error al inicializar la conversación: ${error.message}`);
    }
  }, [userId, loadParticipants]);

  const refreshMessages = useCallback(async () => {
    if (!conversation) return;
    
    try {
      const messagesData = await loadMessages(conversation.id);
      setMessages(messagesData);
    } catch (error) {
      console.error('Error refreshing messages:', error);
    }
  }, [conversation]);

  const refreshParticipants = useCallback(async () => {
    if (!conversation) return;
    
    await loadParticipants(conversation.id);
  }, [conversation, loadParticipants]);

  return {
    messages,
    participants,
    conversation,
    initializeConversation,
    refreshMessages,
    refreshParticipants,
  };
};