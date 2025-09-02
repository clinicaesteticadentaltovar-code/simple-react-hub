interface TenantUser {
  id: string;
  displayName: string;
  userPrincipalName: string;
  mail: string;
  givenName: string;
  surname: string;
  jobTitle: string;
  department: string;
  officeLocation: string;
  accountEnabled: boolean;
  assignedLicenses: Array<{
    skuId: string;
  }>;
}

interface GraphApiResponse {
  value: TenantUser[];
  '@odata.nextLink'?: string;
}

export class MicrosoftGraphService {
  private static instance: MicrosoftGraphService;
  private accessToken: string | null = null;

  private constructor() {}

  static getInstance(): MicrosoftGraphService {
    if (!MicrosoftGraphService.instance) {
      MicrosoftGraphService.instance = new MicrosoftGraphService();
    }
    return MicrosoftGraphService.instance;
  }

  setAccessToken(token: string) {
    this.accessToken = token;
  }

  private async makeGraphRequest(endpoint: string): Promise<any> {
    if (!this.accessToken) {
      throw new Error('No access token available');
    }

    const response = await fetch(`https://graph.microsoft.com/v1.0${endpoint}`, {
      headers: {
        'Authorization': `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Graph API Error:', response.status, errorText);
      throw new Error(`Graph API request failed: ${response.status} ${errorText}`);
    }

    return response.json();
  }

  async getTenantUsers(): Promise<TenantUser[]> {
    try {
      const allUsers: TenantUser[] = [];
      let nextLink: string | undefined = '/users?$select=id,displayName,userPrincipalName,mail,givenName,surname,jobTitle,department,officeLocation,accountEnabled,assignedLicenses&$top=999';

      while (nextLink) {
        const endpoint = nextLink.startsWith('/') ? nextLink : `/users?$skiptoken=${nextLink.split('$skiptoken=')[1]}`;
        const response: GraphApiResponse = await this.makeGraphRequest(endpoint);
        
        // Filter only users with licenses (excluding guest users)
        const licensedUsers = response.value.filter(user => 
          user.assignedLicenses && 
          user.assignedLicenses.length > 0 && 
          user.accountEnabled &&
          user.userPrincipalName &&
          !user.userPrincipalName.includes('#EXT#') // Exclude external/guest users
        );
        
        allUsers.push(...licensedUsers);
        nextLink = response['@odata.nextLink'];
      }

      return allUsers;
    } catch (error) {
      console.error('Error fetching tenant users:', error);
      throw error;
    }
  }

  async getUserDetails(userId: string): Promise<TenantUser> {
    try {
      return await this.makeGraphRequest(`/users/${userId}?$select=id,displayName,userPrincipalName,mail,givenName,surname,jobTitle,department,officeLocation,accountEnabled,assignedLicenses`);
    } catch (error) {
      console.error('Error fetching user details:', error);
      throw error;
    }
  }

  // Convert tenant user to local user format
  mapTenantUserToLocalUser(tenantUser: TenantUser, existingProfile?: any): any {
    const area = tenantUser.department || existingProfile?.area || 'No especificada';
    const role = this.determineUserRole(tenantUser, existingProfile);
    
    return {
      id: existingProfile?.id || crypto.randomUUID(),
      user_id: tenantUser.id,
      full_name: tenantUser.displayName || `${tenantUser.givenName || ''} ${tenantUser.surname || ''}`.trim(),
      email: tenantUser.mail || tenantUser.userPrincipalName,
      area: area,
      role: role,
      active: existingProfile?.active !== undefined ? existingProfile.active : tenantUser.accountEnabled,
      avatar_url: existingProfile?.avatar_url || null,
      last_login: existingProfile?.last_login || null,
      created_at: existingProfile?.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
      notifications_enabled: existingProfile?.notifications_enabled || true,
      job_title: tenantUser.jobTitle,
      office_location: tenantUser.officeLocation,
      licenses_count: tenantUser.assignedLicenses?.length || 0,
      is_from_tenant: true
    };
  }

  private determineUserRole(tenantUser: TenantUser, existingProfile?: any): 'usuario' | 'gerencia' | 'ti' {
    // If user already exists in database, keep their role
    if (existingProfile?.role) {
      return existingProfile.role;
    }

    // Determine role based on email or job title
    const email = (tenantUser.mail || tenantUser.userPrincipalName).toLowerCase();
    const jobTitle = (tenantUser.jobTitle || '').toLowerCase();
    const department = (tenantUser.department || '').toLowerCase();

    // TI roles
    if (email.includes('supervisorti') || 
        email.includes('it@') || 
        jobTitle.includes('ti') || 
        jobTitle.includes('sistemas') ||
        department.includes('sistemas') ||
        department.includes('tecnologia')) {
      return 'ti';
    }

    // Management roles
    if (email.includes('gerente') || 
        email.includes('director') ||
        email.includes('admin') ||
        jobTitle.includes('gerente') || 
        jobTitle.includes('director') ||
        jobTitle.includes('jefe') ||
        department.includes('gerencia') ||
        department.includes('directorio')) {
      return 'gerencia';
    }

    // Default to usuario
    return 'usuario';
  }
}

export const microsoftGraphService = MicrosoftGraphService.getInstance();
