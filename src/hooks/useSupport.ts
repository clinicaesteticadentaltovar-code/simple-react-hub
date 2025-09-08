import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export interface SupportMessage {
  id: string;
  content: string | null;
  sender_id: string;
  message_type: string;
  file_url: string | null;
  file_name: string | null;
  file_size: number | null;
  file_type: string | null;
  created_at: string;
  conversation_id: string;
  sender: {
    full_name: string;
    email: string;
  };
}

export interface SupportParticipant {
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

export interface SupportConversation {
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
  const [selectedUser, setSelectedUser] = useState<SupportParticipant | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [userRole, setUserRole] = useState<string>('');

  const isAdmin = userRole === 'ti';

  // Load messages for a conversation
  const loadMessages = useCallback(async (conversationId: string) => {
    try {
      const { data: messagesData, error } = await supabase
        .from('support_messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (error) throw error;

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
      setMessages([]);
    }
  }, []);

  // Load participants for a conversation
  const loadParticipants = useCallback(async (conversationId: string) => {
    try {
      if (isAdmin) {
        // For admin, show the target user they're chatting with
        if (selectedUser) {
          setParticipants([selectedUser]);
        }
        return;
      }

      // For regular users, show admin/TI user as the recipient
      const { data: adminProfile, error: adminError } = await supabase
        .from('profiles')
        .select('user_id, full_name, email, role, area, status')
        .eq('email', 'supervisorti@livigui.com')
        .maybeSingle();

      if (adminError) {
        console.error('Error loading admin profile:', adminError);
        setParticipants([]);
        return;
      }

      if (!adminProfile) {
        console.warn('Admin profile not found');
        setParticipants([]);
        return;
      }

      // Check if admin is online from both profile status and participant status
      const { data: adminParticipant } = await supabase
        .from('support_participants')
        .select('is_online, is_typing, last_seen')
        .eq('conversation_id', conversationId)
        .eq('user_id', adminProfile.user_id)
        .maybeSingle();

      // Admin is considered online if either profile status is "En Línea" OR participant is_online is true
      const isAdminOnline = adminProfile.status === 'En Línea' || (adminParticipant?.is_online === true);

      const adminParticipantData: SupportParticipant = {
        id: `admin-${conversationId}`,
        conversation_id: conversationId,
        user_id: adminProfile.user_id,
        joined_at: new Date().toISOString(),
        last_seen: adminParticipant?.last_seen || new Date().toISOString(),
        is_online: isAdminOnline,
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
  }, [isAdmin, selectedUser]);

  // Load all users (available for all authenticated users)
  const loadAllUsers = useCallback(async () => {
    if (!user) return;

    try {
      let query = supabase
        .from('profiles')
        .select('*')
        .eq('active', true)
        .neq('user_id', user.id); // Exclude current user from the list

      // For regular users, include TI users and exclude themselves
      // For TI users, exclude other TI users but include regular users
      if (isAdmin) {
        query = query.neq('role', 'ti');
      }

      const { data, error } = await query;

      if (error) throw error;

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
      })) as SupportParticipant[];
      
      setAllUsers(transformedUsers);
    } catch (error) {
      console.error('Error loading all users:', error);
      setAllUsers([]);
    }
  }, [user, isAdmin, conversation?.id]);

  // Initialize conversation for regular users
  const initializeRegularUserConversation = useCallback(async () => {
    if (!user || isAdmin) return;

    try {
      // First, get admin profile
      const { data: adminProfile } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('email', 'supervisorti@livigui.com')
        .maybeSingle();

      if (!adminProfile) {
        throw new Error('Administrador no encontrado');
      }

      // Check if user already has an active conversation
      const { data: existingConversation, error: convError } = await supabase
        .from('support_conversations')
        .select('*')
        .eq('created_by', user.id)
        .eq('status', 'active')
        .maybeSingle();

      if (convError) throw convError;

      if (existingConversation) {
        // Make sure the conversation is assigned to admin
        if (existingConversation.assigned_to !== adminProfile.user_id) {
          await supabase
            .from('support_conversations')
            .update({ assigned_to: adminProfile.user_id })
            .eq('id', existingConversation.id);
          existingConversation.assigned_to = adminProfile.user_id;
        }

        setConversation(existingConversation);
        await loadMessages(existingConversation.id);
        await loadParticipants(existingConversation.id);
        return existingConversation.id;
      }

      // Create new conversation with admin as recipient
      const { data: newConversation, error: createError } = await supabase
        .from('support_conversations')
        .insert({
          title: 'Consulta de Soporte',
          created_by: user.id,
          assigned_to: adminProfile.user_id, // Assign conversation to the admin as recipient
        })
        .select()
        .maybeSingle();

      if (createError || !newConversation) {
        throw createError || new Error('Failed to create conversation');
      }

      // Add user as participant (sender)
      const { error: userParticipantError } = await supabase
        .from('support_participants')
        .insert({
          conversation_id: newConversation.id,
          user_id: user.id,
          is_online: true,
        });

      if (userParticipantError) throw userParticipantError;

      // Add admin as participant (recipient)
      await supabase
        .from('support_participants')
        .insert({
          conversation_id: newConversation.id,
          user_id: adminProfile.user_id,
          is_online: false,
        });

      setConversation(newConversation);
      setMessages([]);
      await loadParticipants(newConversation.id);
      return newConversation.id;
    } catch (error) {
      console.error('Error initializing conversation:', error);
      toast.error(`Error al inicializar la conversación: ${error.message}`);
    }
  }, [user, isAdmin, loadMessages, loadParticipants]);

  // Initialize conversation with user (available for all authenticated users)
  const initializeConversationWithUser = useCallback(async (targetUser: SupportParticipant) => {
    if (!user) return;

    try {
      setSelectedUser(targetUser);

      // Look for existing conversation between current user and target user
      let searchQuery;
      
      if (isAdmin) {
        // For admins, look for conversations where target user is creator or assigned
        searchQuery = supabase
          .from('support_conversations')
          .select('*')
          .or(`created_by.eq.${targetUser.user_id},assigned_to.eq.${targetUser.user_id}`)
          .eq('status', 'active')
          .order('created_at', { ascending: false });
      } else {
        // For regular users, look for conversations between them and the target user
        searchQuery = supabase
          .from('support_conversations')
          .select('*')
          .or(`and(created_by.eq.${user.id},assigned_to.eq.${targetUser.user_id}),and(created_by.eq.${targetUser.user_id},assigned_to.eq.${user.id})`)
          .eq('status', 'active')
          .order('created_at', { ascending: false });
      }

      const { data: existingConversations, error: searchError } = await searchQuery;

      if (searchError) throw searchError;

      let conversation = null;
      if (existingConversations && existingConversations.length > 0) {
        conversation = existingConversations[0];
        
        // Update conversation assignment based on user role
        let shouldUpdateAssignment = false;
        let newAssignedTo = null;

        if (isAdmin && (!conversation.assigned_to || conversation.assigned_to !== user.id)) {
          shouldUpdateAssignment = true;
          newAssignedTo = user.id;
        } else if (!isAdmin && conversation.assigned_to !== targetUser.user_id) {
          shouldUpdateAssignment = true;
          newAssignedTo = targetUser.user_id;
        }

        if (shouldUpdateAssignment) {
          const { error: assignError } = await supabase
            .from('support_conversations')
            .update({ assigned_to: newAssignedTo })
            .eq('id', conversation.id);

          if (assignError) throw assignError;
          conversation.assigned_to = newAssignedTo;
        }

        setConversation(conversation);
        await loadMessages(conversation.id);
        await loadParticipants(conversation.id);
        return conversation.id;
      }

      // Create new conversation
      const conversationTitle = isAdmin 
        ? `Soporte para ${targetUser.user.full_name}`
        : `Conversación con ${targetUser.user.full_name}`;

      const { data: newConversation, error: createError } = await supabase
        .from('support_conversations')
        .insert({
          title: conversationTitle,
          created_by: user.id,
          assigned_to: targetUser.user_id,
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
      setMessages([]);
      await loadParticipants(newConversation.id);
      return newConversation.id;
    } catch (error) {
      console.error('Error initializing conversation with user:', error);
      toast.error(`Error al iniciar conversación: ${error.message}`);
    }
  }, [user, isAdmin, loadMessages, loadParticipants]);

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

  // Send file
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

  // Update presence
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

  // Select user (available for all authenticated users)
  const selectUser = useCallback(async (targetUser: SupportParticipant) => {
    setIsLoading(true);
    try {
      await initializeConversationWithUser(targetUser);
    } finally {
      setIsLoading(false);
    }
  }, [initializeConversationWithUser]);

  // Set up real-time subscriptions
  useEffect(() => {
    if (!user) return;

    // Subscribe to new messages
    const messagesChannel = supabase
      .channel('support-messages')
      .on('postgres_changes', 
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'support_messages'
        }, 
        async (payload) => {
          const newMessage = payload.new;
          
          // Reload messages if it's for current conversation
          if (conversation && conversation.id === newMessage.conversation_id) {
            await loadMessages(conversation.id);
          }
          
          // Show notification if message is not from current user
          if (newMessage.sender_id !== user.id && conversation && conversation.id === newMessage.conversation_id) {
            // Get sender info
            const { data: sender } = await supabase
              .from('profiles')
              .select('full_name')
              .eq('user_id', newMessage.sender_id)
              .maybeSingle();
            
            // Show browser notification
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification('Nuevo mensaje de soporte', {
                body: `${sender?.full_name || 'Usuario'}: ${newMessage.content || 'Archivo adjunto'}`,
                icon: '/favicon.ico',
                tag: 'support-chat',
              });
            }
            
            // Show toast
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
      .channel('support-participants')
      .on('postgres_changes', 
        { 
          event: 'UPDATE', 
          schema: 'public', 
          table: 'support_participants'
        }, 
        async () => {
          if (conversation) {
            await loadParticipants(conversation.id);
          }
          if (isAdmin) {
            await loadAllUsers();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(messagesChannel);
      supabase.removeChannel(participantsChannel);
    };
  }, [user, conversation, loadMessages, loadParticipants, loadAllUsers, isAdmin]);

  // Initialize on mount
  useEffect(() => {
    if (!user) return;

    const init = async () => {
      try {
        // Load user role
        const { data: roleData } = await supabase
          .from('profiles')
          .select('role')
          .eq('user_id', user.id)
          .maybeSingle();
        
        const role = roleData?.role || '';
        setUserRole(role);

        // Initialize based on role
        if (role === 'ti') {
          // For TI users, load all users and don't initialize default conversation
          await loadAllUsers();
        } else {
          // For regular users, load all users and initialize default admin conversation
          await loadAllUsers();
          await initializeRegularUserConversation();
        }
      } catch (error) {
        console.error('Error during initialization:', error);
      }
    };

    init();
  }, [user, loadAllUsers, initializeRegularUserConversation]);

  // Handle presence on mount/unmount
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
    messages,
    participants,
    allUsers,
    conversation,
    selectedUser,
    isLoading,
    userRole,
    sendMessage,
    sendFile,
    updatePresence,
    selectUser,
  };
};