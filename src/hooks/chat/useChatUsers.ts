import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { ChatUser } from './types';

export const useChatUsers = () => {
  const [users, setUsers] = useState<ChatUser[]>([]);

  const loadUsers = useCallback(async (currentUserId: string) => {
    if (!currentUserId) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('active', true)
        .neq('user_id', currentUserId)
        .order('full_name', { ascending: true });

      if (error) throw error;

      const transformedUsers = (data || []).map(profile => ({
        id: profile.id,
        user_id: profile.user_id,
        full_name: profile.full_name,
        email: profile.email,
        role: profile.role,
        area: profile.area,
        status: profile.status,
        last_seen: profile.last_login || profile.created_at,
        is_online: profile.status === 'En Línea',
        avatar_url: profile.avatar_url
      })) as ChatUser[];

      setUsers(transformedUsers);
    } catch (error) {
      console.error('Error loading users:', error);
      setUsers([]);
    }
  }, []);

  const updateUserOnlineStatus = useCallback((userId: string, isOnline: boolean) => {
    setUsers(prevUsers => 
      prevUsers.map(user => 
        user.user_id === userId 
          ? { ...user, is_online: isOnline, status: isOnline ? 'En Línea' : 'No disponible' }
          : user
      )
    );
  }, []);

  return {
    users,
    loadUsers,
    updateUserOnlineStatus,
  };
};