import { useState, useEffect } from "react";
import { Users as UsersIcon, Grid, Table, Search, UserPlus, Filter, RefreshCw, RotateCcw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { UserTable } from "@/components/UserTable";
import { UserCards } from "@/components/UserCards";
import { EditUserModal } from "@/components/EditUserModal";
import { Skeleton } from "@/components/ui/skeleton";
import { microsoftGraphService } from "@/services/microsoftGraphService";

export interface User {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  area: string;
  role: "usuario" | "gerencia" | "ti";
  active: boolean;
  avatar_url: string | null;
  last_login: string | null;
  created_at: string;
  updated_at: string;
  notifications_enabled?: boolean;
  job_title?: string;
  office_location?: string;
  licenses_count?: number;
  is_from_tenant?: boolean;
}

const Users = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"cards" | "table">("table");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const { toast } = useToast();
  const { session } = useAuth();

  const fetchUsers = async () => {
    try {
      setLoading(true);
      
      // Get local profiles
      const { data: localProfiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (profilesError) {
        throw profilesError;
      }

      // Try to get tenant users if we have Microsoft authentication
      let allUsers = localProfiles || [];
      
      if (session?.access_token && session?.user?.app_metadata?.provider === 'azure') {
        try {
          microsoftGraphService.setAccessToken(session.access_token);
          const tenantUsers = await microsoftGraphService.getTenantUsers();
          
          // Create a map of existing profiles by user_id
          const profilesMap = new Map(localProfiles?.map(p => [p.user_id, p]) || []);
          
          // Merge tenant users with local profiles
          const mergedUsers = tenantUsers.map(tenantUser => {
            const existingProfile = profilesMap.get(tenantUser.id);
            return microsoftGraphService.mapTenantUserToLocalUser(tenantUser, existingProfile);
          });
          
          // Add any local profiles that aren't in the tenant (legacy users)
          const tenantUserIds = new Set(tenantUsers.map(u => u.id));
          const localOnlyUsers = localProfiles?.filter(p => !tenantUserIds.has(p.user_id)) || [];
          
          allUsers = [...mergedUsers, ...localOnlyUsers];
        } catch (graphError) {
          console.warn('Could not fetch tenant users, using local profiles only:', graphError);
          // Continue with local profiles only
        }
      }

      setUsers(allUsers);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudieron cargar los usuarios",
      });
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const syncTenantUsers = async () => {
    if (!session?.access_token || session?.user?.app_metadata?.provider !== 'azure') {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Necesitas estar autenticado con Microsoft para sincronizar usuarios del tenant",
      });
      return;
    }

    try {
      setSyncing(true);
      microsoftGraphService.setAccessToken(session.access_token);
      const tenantUsers = await microsoftGraphService.getTenantUsers();
      
      // Get existing profiles
      const { data: existingProfiles } = await supabase
        .from('profiles')
        .select('*');
      
      const profilesMap = new Map(existingProfiles?.map(p => [p.user_id, p]) || []);
      
      // Sync each tenant user to the database
      for (const tenantUser of tenantUsers) {
        const existingProfile = profilesMap.get(tenantUser.id);
        const userData = microsoftGraphService.mapTenantUserToLocalUser(tenantUser, existingProfile);
        
        if (existingProfile) {
          // Update existing profile
          await supabase
            .from('profiles')
            .update({
              full_name: userData.full_name,
              email: userData.email,
              area: userData.area,
              updated_at: userData.updated_at
            })
            .eq('user_id', tenantUser.id);
        } else {
          // Insert new profile
          await supabase
            .from('profiles')
            .insert({
              user_id: tenantUser.id,
              full_name: userData.full_name,
              email: userData.email,
              area: userData.area,
              role: userData.role,
              active: true,
              notifications_enabled: true,
              created_at: userData.created_at,
              updated_at: userData.updated_at
            });
        }
      }
      
      toast({
        title: "Sincronización completa",
        description: `Se sincronizaron ${tenantUsers.length} usuarios del tenant`,
      });
      
      // Refresh the users list
      await fetchUsers();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error de sincronización",
        description: "No se pudo sincronizar con el tenant de Microsoft",
      });
      console.error('Error syncing tenant users:', error);
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleUserStatus = async (userId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ active: !currentStatus })
        .eq('user_id', userId);

      if (error) throw error;

      // Update local state
      setUsers(users.map(user => 
        user.user_id === userId 
          ? { ...user, active: !currentStatus }
          : user
      ));

      toast({
        title: "Usuario actualizado",
        description: `Usuario ${!currentStatus ? 'activado' : 'suspendido'} correctamente`,
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo actualizar el estado del usuario",
      });
      console.error('Error toggling user status:', error);
    }
  };

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setIsEditModalOpen(true);
  };

  const handleUpdateUser = async (updatedUser: Partial<User>) => {
    if (!selectedUser) return;

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: updatedUser.full_name,
          area: updatedUser.area,
          role: updatedUser.role,
        })
        .eq('user_id', selectedUser.user_id);

      if (error) throw error;

      // Update local state
      setUsers(users.map(user =>
        user.user_id === selectedUser.user_id
          ? { ...user, ...updatedUser }
          : user
      ));

      toast({
        title: "Usuario actualizado",
        description: "Los datos del usuario se actualizaron correctamente",
      });

      setIsEditModalOpen(false);
      setSelectedUser(null);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo actualizar el usuario",
      });
      console.error('Error updating user:', error);
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.area.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRole = roleFilter === "all" || user.role === roleFilter;
    const matchesStatus = statusFilter === "all" || 
                         (statusFilter === "active" && user.active) ||
                         (statusFilter === "inactive" && !user.active);

    return matchesSearch && matchesRole && matchesStatus;
  });

  const getRoleStats = () => {
    return {
      total: users.length,
      active: users.filter(u => u.active).length,
      ti: users.filter(u => u.role === 'ti').length,
      gerencia: users.filter(u => u.role === 'gerencia').length,
      usuario: users.filter(u => u.role === 'usuario').length,
    };
  };

  const stats = getRoleStats();

  if (loading) {
    return (
      <div className="p-6">
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-6">
            <Skeleton className="w-10 h-10 rounded-lg" />
            <div>
              <Skeleton className="h-8 w-48 mb-2" />
              <Skeleton className="h-4 w-64" />
            </div>
          </div>
        </div>
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center space-x-3">
          <div className="flex items-center justify-center w-10 h-10 bg-gradient-primary rounded-lg">
            <UsersIcon className="h-6 w-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Gestión de Usuarios</h1>
            <p className="text-sm text-muted-foreground">Administra todos los usuarios del sistema</p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Usuarios</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{stats.total}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Usuarios Activos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.active}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Administradores TI</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.ti}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Gerencia</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{stats.gerencia}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Usuarios</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.usuario}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Controls */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Buscar usuarios..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>
              
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Rol" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="ti">TI</SelectItem>
                  <SelectItem value="gerencia">Gerencia</SelectItem>
                  <SelectItem value="usuario">Usuario</SelectItem>
                </SelectContent>
              </Select>

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Estado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="active">Activos</SelectItem>
                  <SelectItem value="inactive">Suspendidos</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={syncTenantUsers}
                disabled={syncing || !session?.access_token}
              >
                {syncing ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <RotateCcw className="h-4 w-4" />
                )}
                Sincronizar Tenant
              </Button>
              <Button
                variant={viewMode === "table" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("table")}
              >
                <Table className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "cards" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("cards")}
              >
                <Grid className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Results Count */}
      <div className="mb-4">
        <p className="text-sm text-muted-foreground">
          Mostrando {filteredUsers.length} de {users.length} usuarios
        </p>
      </div>

      {/* Users List */}
      {viewMode === "table" ? (
        <UserTable
          users={filteredUsers}
          onEditUser={handleEditUser}
          onToggleStatus={handleToggleUserStatus}
        />
      ) : (
        <UserCards
          users={filteredUsers}
          onEditUser={handleEditUser}
          onToggleStatus={handleToggleUserStatus}
        />
      )}

      {/* Edit User Modal */}
      <EditUserModal
        user={selectedUser}
        open={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedUser(null);
        }}
        onUpdateUser={handleUpdateUser}
      />
    </div>
  );
};

export default Users;