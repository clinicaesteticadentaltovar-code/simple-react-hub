import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { SupportMessage, SupportParticipant, SupportConversation } from '@/types/support';
import { loadMessages } from './useSupportUtils';
import { toast } from 'sonner';

export const useAdminSupport = (userId: string) => {
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [participants, setParticipants] = useState<SupportParticipant[]>([]);
  const [allUsers, setAllUsers] = useState<SupportParticipant[]>([]);
  const [conversation, setConversation] = useState<SupportConversation | null>(null);
  const [selectedUser, setSelectedUser] = useState<SupportParticipant | null>(null);

  const loadAllUsers = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('active', true);

      if (error) throw error;

      // Transform profiles to match SupportParticipant structure
      const transformedUsers = (data || []).map(profile => ({
        id: profile.id,
        conversation_id: conversation?.id || '',
        user_id: profile.user_id,
        joined_at: profile.created_at,
        last_seen: profile.last_login || profile.created_at,
        is_online: profile.status === 'En Línea',
        is_typing: false,
        user: {
          full_name: profile.full_name,
          email: profile.email,
          role: profile.role,
          area: profile.area,
          status: profile.status
        }
      }));
      
      setAllUsers(transformedUsers);
    } catch (error) {
      console.error('Error loading all users:', error);
    }
  }, [conversation?.id]);

  const loadParticipants = useCallback(async (conversationId: string) => {
    try {
      const { data: participantsData, error: participantsError } = await supabase
        .from('support_participants')
        .select('*')
        .eq('conversation_id', conversationId);

      if (participantsError) throw participantsError;

      if (!participantsData || participantsData.length === 0) {
        setParticipants([]);
        return;
      }

      // Get unique user IDs
      const userIds = [...new Set(participantsData.map(p => p.user_id))];
      
      // Load user profiles
      const { data: userProfiles, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, full_name, email, role, area, status')
        .in('user_id', userIds);

      if (profilesError) throw profilesError;

      // Create a map of user profiles
      const profilesMap = (userProfiles || []).reduce((acc: any, profile: any) => {
        acc[profile.user_id] = profile;
        return acc;
      }, {});

      // Transform participants with user info
      const transformedParticipants = participantsData.map((participant: any) => ({
        ...participant,
        user: profilesMap[participant.user_id] || { 
          full_name: 'Usuario', 
          email: '', 
          role: 'usuario', 
          area: 'General' 
        }
      }));
      
      setParticipants(transformedParticipants);
    } catch (error) {
      console.error('Error loading participants:', error);
    }
  }, []);

  const initializeConversationWithUser = useCallback(async (targetUser: SupportParticipant) => {
    if (!userId) return;

    try {
      // Look for existing conversation where target user is the creator
      const { data: existingConversation, error: searchError } = await supabase
        .from('support_conversations')
        .select('*')
        .eq('created_by', targetUser.user_id)
        .eq('status', 'active')
        .maybeSingle();

      if (searchError) throw searchError;

      if (existingConversation) {
        // Update conversation to assign to current admin
        const { error: assignError } = await supabase
          .from('support_conversations')
          .update({ assigned_to: userId })
          .eq('id', existingConversation.id);

        if (assignError) throw assignError;

        setConversation(existingConversation);
        setSelectedUser(targetUser);
        
        const messagesData = await loadMessages(existingConversation.id);
        setMessages(messagesData);
        await loadParticipants(existingConversation.id);
        
        return existingConversation.id;
      }

      // If no existing conversation, create a new one initiated by the user
      const { data: newConversation, error: createError } = await supabase
        .from('support_conversations')
        .insert({
          title: `Soporte para ${targetUser.user.full_name}`,
          created_by: targetUser.user_id, // User is the creator
          assigned_to: userId, // Admin is assigned
        })
        .select()
        .single();

      if (createError) throw createError;

      // Add both users as participants
      const { error: participantsError } = await supabase
        .from('support_participants')
        .insert([
          {
            conversation_id: newConversation.id,
            user_id: userId,
            is_online: true,
          },
          {
            conversation_id: newConversation.id,
            user_id: targetUser.user_id,
            is_online: targetUser.user.status === 'En Línea',
          }
        ]);

      if (participantsError) throw participantsError;

      setConversation(newConversation);
      setSelectedUser(targetUser);
      setMessages([]);
      await loadParticipants(newConversation.id);
      
      return newConversation.id;
    } catch (error) {
      console.error('Error initializing conversation with user:', error);
      toast.error(`Error al iniciar conversación: ${error.message}`);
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
    allUsers,
    conversation,
    selectedUser,
    loadAllUsers,
    initializeConversationWithUser,
    refreshMessages,
    refreshParticipants,
  };
};