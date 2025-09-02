
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { microsoftGraphService, TenantUser } from '@/services/microsoftGraphService';
import { Users, RefreshCw, Building, Mail } from 'lucide-react';

export function TenantUsersSection() {
  const [users, setUsers] = useState<TenantUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchTenantUsers = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const tenantUsers = await microsoftGraphService.getTenantUsers();
      setUsers(tenantUsers);
      toast({
        title: "Usuarios cargados",
        description: `Se encontraron ${tenantUsers.length} usuarios con licencias activas`,
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error desconocido';
      setError(errorMessage);
      toast({
        variant: "destructive",
        title: "Error al cargar usuarios",
        description: errorMessage,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTenantUsers();
  }, []);

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Users className="h-5 w-5" />
            <CardTitle>Usuarios del Tenant</CardTitle>
            <Badge variant="secondary">{users.length}</Badge>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchTenantUsers}
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading && (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center space-x-4">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-[200px]" />
                  <Skeleton className="h-3 w-[150px]" />
                </div>
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="text-center py-8">
            <p className="text-destructive mb-4">{error}</p>
            <Button onClick={fetchTenantUsers} variant="outline">
              Reintentar
            </Button>
          </div>
        )}

        {!loading && !error && users.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No se encontraron usuarios con licencias activas</p>
          </div>
        )}

        {!loading && !error && users.length > 0 && (
          <div className="space-y-4">
            {users.map((user) => (
              <div
                key={user.id}
                className="flex items-center space-x-4 p-4 rounded-lg border hover:bg-muted/50 transition-colors"
              >
                <Avatar>
                  <AvatarFallback className="bg-primary/10 text-primary">
                    {getInitials(user.displayName)}
                  </AvatarFallback>
                </Avatar>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2">
                    <h3 className="font-medium truncate">{user.displayName}</h3>
                    <Badge variant="outline" className="text-xs">
                      {user.assignedLicenses.length} licencia{user.assignedLicenses.length !== 1 ? 's' : ''}
                    </Badge>
                  </div>
                  
                  <div className="flex items-center space-x-4 mt-1 text-sm text-muted-foreground">
                    <div className="flex items-center space-x-1">
                      <Mail className="h-3 w-3" />
                      <span className="truncate">{user.mail || user.userPrincipalName}</span>
                    </div>
                    
                    {user.jobTitle && (
                      <div className="flex items-center space-x-1">
                        <Building className="h-3 w-3" />
                        <span className="truncate">{user.jobTitle}</span>
                      </div>
                    )}
                  </div>
                  
                  {user.department && (
                    <div className="text-xs text-muted-foreground mt-1">
                      Departamento: {user.department}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
