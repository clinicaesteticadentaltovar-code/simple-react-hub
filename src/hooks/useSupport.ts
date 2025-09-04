import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

interface SupportMessage {
  id: string;
  content: string | null;
  sender_id: string;
  message_type: string;
  file_url: string | null;
  file_name: string | null;
  file_size: number | null;
  file_type: string | null;
  created_at: string;
  sender: {
    full_name: string;
    email: string;
  };
}

interface SupportParticipant {
  id: string;
  conversation_id: string;
  user_id: string;
  joined_at: string;
  last_seen: string;
  is_online: boolean;
  is_typing: boolean;
  user: {
    full_name: string;
    email: string;
    role: string;
    area: string;
    status?: string;
  };
}

interface SupportConversation {
  id: string;
  title: string | null;
  status: string;
  created_by: string;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
  last_message_at: string | null;
}

export const useSupport = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [participants, setParticipants] = useState<SupportParticipant[]>([]);
  const [allUsers, setAllUsers] = useState<SupportParticipant[]>([]);
  const [conversation, setConversation] = useState<SupportConversation | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [userRole, setUserRole] = useState<string>('');
  const [selectedUser, setSelectedUser] = useState<SupportParticipant | null>(null);

  // Load messages for conversation
  const loadMessages = useCallback(async (conversationId: string) => {
    try {
      const { data: messagesData, error: messagesError } = await supabase
        .from('support_messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (messagesError) throw messagesError;

      if (!messagesData || messagesData.length === 0) {
        setMessages([]);
        return;
      }

      // Get unique sender IDs
      const senderIds = [...new Set(messagesData.map(msg => msg.sender_id))];
      
      // Load sender profiles
      const { data: senderProfiles, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, full_name, email')
        .in('user_id', senderIds);

      if (profilesError) throw profilesError;

      // Create a map of sender profiles
      const profilesMap = (senderProfiles || []).reduce((acc: any, profile: any) => {
        acc[profile.user_id] = profile;
        return acc;
      }, {});

      // Transform messages with sender info
      const transformedMessages = messagesData.map((msg: any) => ({
        ...msg,
        sender: profilesMap[msg.sender_id] || { full_name: 'Usuario', email: '' }
      }));
      
      setMessages(transformedMessages);
    } catch (error) {
      console.error('Error loading messages:', error);
      toast.error('Error al cargar mensajes');
    }
  }, []);

  // Load participants for conversation - for regular users, load admin info
  const loadParticipants = useCallback(async (conversationId: string) => {
    try {
      if (userRole !== 'ti') {
        // For regular users, only show admin/supervisor
        const { data: adminProfile, error: adminError } = await supabase
          .from('profiles')
          .select('user_id, full_name, email, role, area, status')
          .eq('email', 'supervisorti@livigui.com')
          .maybeSingle();

        if (adminError) {
          console.error('Error loading admin profile:', adminError);
          return;
        }

        if (adminProfile) {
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
            is_online: adminProfile.status === 'En Línea', // Use database status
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
        } else {
          console.warn('Admin profile not found');
          setParticipants([]);
        }
        return;
      }

      // For admin users, load all participants as before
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
        .select('user_id, full_name, email, role, area')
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
  }, [userRole]);

  // Load all users for admin view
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
        is_online: profile.status === 'En Línea', // Use database status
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

  // Initialize or get/create conversation with specific user (for admins)
  const initializeConversationWithUser = useCallback(async (targetUser: SupportParticipant) => {
    if (!user || userRole !== 'ti') return;

    setIsLoading(true);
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
          .update({ assigned_to: user.id })
          .eq('id', existingConversation.id);

        if (assignError) throw assignError;

        setConversation(existingConversation);
        setSelectedUser(targetUser);
        await Promise.all([
          loadMessages(existingConversation.id),
          loadParticipants(existingConversation.id)
        ]);
        return existingConversation.id;
      }

      // If no existing conversation, create a new one initiated by the user
      const { data: newConversation, error: createError } = await supabase
        .from('support_conversations')
        .insert({
          title: `Soporte para ${targetUser.user.full_name}`,
          created_by: targetUser.user_id, // User is the creator
          assigned_to: user.id, // Admin is assigned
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
            user_id: user.id,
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
      await Promise.all([
        loadMessages(newConversation.id),
        loadParticipants(newConversation.id)
      ]);
      return newConversation.id;
    } catch (error) {
      console.error('Error initializing conversation with user:', error);
      toast.error(`Error al iniciar conversación: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  }, [user, userRole, loadMessages, loadParticipants]);

  // Initialize or get existing conversation (for regular users)
  const initializeConversation = useCallback(async () => {
    if (!user) return;

    // If admin, don't auto-initialize - they should select a user
    if (userRole === 'ti') return;

    try {
      // Check if user already has an active conversation
      const { data: existingConversation, error: convError } = await supabase
        .from('support_conversations')
        .select('*')
        .eq('created_by', user.id)
        .eq('status', 'active')
        .maybeSingle();

      if (convError) throw convError;

      if (existingConversation) {
        setConversation(existingConversation);
        // For regular users, auto-load messages and participants
        await Promise.all([
          loadMessages(existingConversation.id),
          loadParticipants(existingConversation.id)
        ]);
        return existingConversation.id;
      }

      // Create new conversation
      const { data: newConversation, error: createError } = await supabase
        .from('support_conversations')
        .insert({
          title: 'Consulta de Soporte',
          created_by: user.id,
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
          user_id: user.id,
          is_online: true,
        });

      if (userParticipantError) throw userParticipantError;

      // Add supervisor TI as participant
      const { data: supervisor, error: supervisorError } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('email', 'supervisorti@livigui.com')
        .maybeSingle();

      if (supervisorError) throw supervisorError;

      if (supervisor) {
        await supabase
          .from('support_participants')
          .insert({
            conversation_id: newConversation.id,
            user_id: supervisor.user_id,
            is_online: false,
          });
      }

      setConversation(newConversation);
      // For regular users, auto-load messages and participants
      await Promise.all([
        loadMessages(newConversation.id),
        loadParticipants(newConversation.id)
      ]);
      return newConversation.id;
    } catch (error) {
      console.error('Error initializing conversation:', error);
      toast.error(`Error al inicializar la conversación: ${error.message}`);
    }
  }, [user, userRole, loadMessages, loadParticipants]);


  // Send text message
  const sendMessage = useCallback(async (content: string) => {
    if (!user || !conversation) return;

    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('support_messages')
        .insert({
          conversation_id: conversation.id,
          sender_id: user.id,
          content,
          message_type: 'text',
        });

      if (error) throw error;
      toast.success('Mensaje enviado');
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Error al enviar mensaje');
    } finally {
      setIsLoading(false);
    }
  }, [user, conversation]);

  // Upload and send file
  const sendFile = useCallback(async (file: File) => {
    if (!user || !conversation) return;

    setIsLoading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      
      // Upload file to storage
      const { error: uploadError } = await supabase.storage
        .from('support-files')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('support-files')
        .getPublicUrl(fileName);

      // Save message with file info
      const messageType = file.type.startsWith('image/') ? 'image' : 'file';
      
      const { error: messageError } = await supabase
        .from('support_messages')
        .insert({
          conversation_id: conversation.id,
          sender_id: user.id,
          content: messageType === 'image' ? 'Imagen compartida' : `Archivo: ${file.name}`,
          message_type: messageType,
          file_url: publicUrl,
          file_name: file.name,
          file_size: file.size,
          file_type: file.type,
        });

      if (messageError) throw messageError;
      toast.success('Archivo enviado');
    } catch (error) {
      console.error('Error sending file:', error);
      toast.error('Error al enviar archivo');
    } finally {
      setIsLoading(false);
    }
  }, [user, conversation]);

  // Update user presence
  const updatePresence = useCallback(async (isOnline: boolean, isTyping: boolean = false) => {
    if (!user || !conversation) return;

    try {
      await supabase
        .from('support_participants')
        .update({
          is_online: isOnline,
          is_typing: isTyping,
          last_seen: new Date().toISOString(),
        })
        .eq('conversation_id', conversation.id)
        .eq('user_id', user.id);
    } catch (error) {
      console.error('Error updating presence:', error);
    }
  }, [user, conversation]);

  // Set up real-time subscriptions
  useEffect(() => {
    if (!user) return;

    // Subscribe to all messages for this user (either as sender or participant)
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
          if (conversation && conversation.id === newMessage.conversation_id) {
            loadMessages(conversation.id);
          }
          
          // Check if this message is relevant for notifications
          const { data: relevantConv } = await supabase
            .from('support_participants')
            .select('conversation_id')
            .eq('conversation_id', newMessage.conversation_id)
            .eq('user_id', user.id)
            .maybeSingle();

          if (relevantConv) {
            // Show notification if message is from another user
            if (newMessage.sender_id !== user.id) {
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
        () => {
          if (conversation) {
            loadParticipants(conversation.id);
          }
          if (userRole === 'ti') {
            loadAllUsers();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(messagesChannel);
      supabase.removeChannel(participantsChannel);
    };
  }, [user, conversation?.id, userRole, loadMessages, loadParticipants, loadAllUsers]);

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

        // For non-admin users, initialize their conversation
        if (role !== 'ti') {
          const conversationId = await initializeConversation();
          if (conversationId) {
            await Promise.all([
              loadMessages(conversationId),
              loadParticipants(conversationId)
            ]);
          }
        } else {
          // For admin users, just load all users
          await loadAllUsers();
        }
      } catch (error) {
        console.error('Error during initialization:', error);
      }
    };

    init();
  }, [user, initializeConversation, loadMessages, loadParticipants, loadAllUsers]);

  // Update presence when component mounts/unmounts
  useEffect(() => {
    updatePresence(true);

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
    messages,
    participants,
    allUsers,
    conversation,
    isLoading,
    userRole,
    selectedUser,
    sendMessage,
    sendFile,
    updatePresence,
    selectUser: initializeConversationWithUser,
  };
};