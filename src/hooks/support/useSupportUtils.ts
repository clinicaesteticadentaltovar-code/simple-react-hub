import { supabase } from '@/integrations/supabase/client';
import { SupportMessage, SupportParticipant } from '@/types/support';

export const loadMessages = async (conversationId: string): Promise<SupportMessage[]> => {
  try {
    const { data: messagesData, error: messagesError } = await supabase
      .from('support_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (messagesError) throw messagesError;

    if (!messagesData || messagesData.length === 0) {
      return [];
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
    return messagesData.map((msg: any) => ({
      ...msg,
      sender: profilesMap[msg.sender_id] || { full_name: 'Usuario', email: '' }
    }));
  } catch (error) {
    console.error('Error loading messages:', error);
    throw error;
  }
};

export const getAdminProfile = async () => {
  const { data: adminProfile, error: adminError } = await supabase
    .from('profiles')
    .select('user_id, full_name, email, role, area, status')
    .eq('email', 'supervisorti@livigui.com')
    .maybeSingle();

  if (adminError) {
    console.error('Error loading admin profile:', adminError);
    throw adminError;
  }

  return adminProfile;
};

export const sendMessage = async (conversationId: string, userId: string, content: string) => {
  const { error } = await supabase
    .from('support_messages')
    .insert({
      conversation_id: conversationId,
      sender_id: userId,
      content,
      message_type: 'text',
    });

  if (error) throw error;
};

export const sendFile = async (
  conversationId: string, 
  userId: string, 
  file: File
) => {
  const fileExt = file.name.split('.').pop();
  const fileName = `${userId}/${Date.now()}.${fileExt}`;
  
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
      conversation_id: conversationId,
      sender_id: userId,
      content: messageType === 'image' ? 'Imagen compartida' : `Archivo: ${file.name}`,
      message_type: messageType,
      file_url: publicUrl,
      file_name: file.name,
      file_size: file.size,
      file_type: file.type,
    });

  if (messageError) throw messageError;
};

export const updatePresence = async (
  conversationId: string, 
  userId: string, 
  isOnline: boolean, 
  isTyping: boolean = false
) => {
  try {
    await supabase
      .from('support_participants')
      .update({
        is_online: isOnline,
        is_typing: isTyping,
        last_seen: new Date().toISOString(),
      })
      .eq('conversation_id', conversationId)
      .eq('user_id', userId);
  } catch (error) {
    console.error('Error updating presence:', error);
  }
};