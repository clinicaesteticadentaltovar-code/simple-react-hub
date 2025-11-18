import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.56.1';
import { Resend } from "https://esm.sh/resend@4.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotificationRequest {
  type: 'ticket_created' | 'ticket_updated' | 'activity_added' | 'activity_completed' | 'status_changed';
  ticketId: string;
  ticketCode?: string;
  subject?: string;
  requester: string;
  requesterEmail: string;
  assignee?: string;
  priority?: string;
  category?: string;
  oldStatus?: string;
  newStatus?: string;
  activityDescription?: string;
  progress?: number;
}

const NOTIFICATION_TYPE_MAP: Record<string, string> = {
  'ticket_created': 'email_notifications_ticket_created',
  'ticket_updated': 'email_notifications_ticket_updated', 
  'activity_added': 'email_notifications_activity_added',
  'activity_completed': 'email_notifications_activity_completed',
  'status_changed': 'email_notifications_ticket_status_changed',
};

async function checkNotificationEnabled(supabase: any, type: string): Promise<boolean> {
  const key = NOTIFICATION_TYPE_MAP[type];
  if (!key) return false;
  
  const { data } = await supabase.from('app_settings').select('value').eq('key', key).single();
  return data?.value === true;
}

async function getEmailRecipients(supabase: any): Promise<string[]> {
  const recipients: string[] = [];
  
  const { data: tiUsers } = await supabase.from('profiles').select('email').eq('role', 'ti').eq('active', true);
  if (tiUsers) recipients.push(...tiUsers.map((u: any) => u.email).filter(Boolean));
  
  const { data: notifRecipients } = await supabase.from('notification_recipients').select('email').eq('active', true);
  if (notifRecipients) recipients.push(...notifRecipients.map((r: any) => r.email).filter(Boolean));
  
  return [...new Set(recipients)];
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const data: NotificationRequest = await req.json();
    const supabase = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_ANON_KEY') ?? '');

    if (!await checkNotificationEnabled(supabase, data.type)) {
      return new Response(JSON.stringify({ success: false, skipped: true }), {
        status: 200, headers: { "Content-Type": "application/json", ...corsHeaders }
      });
    }

    const recipients = await getEmailRecipients(supabase);
    if (recipients.length === 0) {
      return new Response(JSON.stringify({ success: false, message: 'No recipients' }), {
        status: 200, headers: { "Content-Type": "application/json", ...corsHeaders }
      });
    }

    await resend.emails.send({
      from: "Soporte Livigui <support@livigui.com>",
      to: recipients,
      subject: `Ticket ${data.ticketCode} - ${data.type}`,
      html: `<p>Notificación de ticket ${data.ticketCode}</p>`
    });

    return new Response(JSON.stringify({ success: true, recipientCount: recipients.length }), {
      status: 200, headers: { "Content-Type": "application/json", ...corsHeaders }
    });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500, headers: { "Content-Type": "application/json", ...corsHeaders }
    });
  }
};

serve(handler);
