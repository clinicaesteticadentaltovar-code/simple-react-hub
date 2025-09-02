
import { supabase } from "@/integrations/supabase/client";

export interface TenantUser {
  id: string;
  displayName: string;
  mail: string;
  userPrincipalName: string;
  jobTitle?: string;
  department?: string;
  officeLocation?: string;
  assignedLicenses: Array<{
    skuId: string;
    disabledPlans: string[];
  }>;
}

class MicrosoftGraphService {
  private async getAccessToken(): Promise<string | null> {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.provider_token) {
        throw new Error('No provider token available');
      }
      return session.provider_token;
    } catch (error) {
      console.error('Error getting access token:', error);
      return null;
    }
  }

  async getTenantUsers(): Promise<TenantUser[]> {
    const accessToken = await this.getAccessToken();
    if (!accessToken) {
      throw new Error('No access token available');
    }

    try {
      const response = await fetch('https://graph.microsoft.com/v1.0/users?$select=id,displayName,mail,userPrincipalName,jobTitle,department,officeLocation,assignedLicenses&$filter=assignedLicenses/$count ne 0&$count=true', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          'ConsistencyLevel': 'eventual'
        }
      });

      if (!response.ok) {
        throw new Error(`Graph API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data.value.filter((user: any) => 
        user.assignedLicenses && user.assignedLicenses.length > 0
      );
    } catch (error) {
      console.error('Error fetching tenant users:', error);
      throw error;
    }
  }

  async getUserLicenseDetails(userId: string): Promise<any> {
    const accessToken = await this.getAccessToken();
    if (!accessToken) {
      throw new Error('No access token available');
    }

    try {
      const response = await fetch(`https://graph.microsoft.com/v1.0/users/${userId}/licenseDetails`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Graph API error: ${response.status} ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching license details:', error);
      throw error;
    }
  }
}

export const microsoftGraphService = new MicrosoftGraphService();
