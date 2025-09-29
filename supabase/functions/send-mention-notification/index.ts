import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.56.1';
import { Resend } from "https://esm.sh/resend@4.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface MentionNotificationRequest {
  task_id: string;
  task_type: 'ti_task' | 'ticket';
  task_code: string;
  task_subject: string;
  mentioned_users: string[];
  action: 'task_updated' | 'activity_completed' | 'task_completed';
  action_description?: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { 
      task_id, 
      task_type, 
      task_code, 
      task_subject, 
      mentioned_users, 
      action, 
      action_description 
    }: MentionNotificationRequest = await req.json();

    console.log('Sending mention notifications for:', { task_id, task_type, mentioned_users, action });

    if (!mentioned_users || mentioned_users.length === 0) {
      return new Response(
        JSON.stringify({ message: "No users to notify" }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Get user profiles for mentioned users
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('user_id, full_name, email')
      .in('user_id', mentioned_users);

    if (profilesError) {
      console.error('Error fetching user profiles:', profilesError);
      throw new Error('Failed to fetch user profiles');
    }

    console.log('Found profiles:', profiles);

    // Send email to each mentioned user
    const emailPromises = profiles.map(async (profile) => {
      const actionText = getActionText(action);
      const taskTypeText = task_type === 'ti_task' ? 'Tarea de TI' : 'Ticket';
      
      let subject = `${taskTypeText} ${task_code}: ${actionText}`;
      let htmlContent = `
        <h2>Has sido mencionado en una ${taskTypeText.toLowerCase()}</h2>
        <p>Hola ${profile.full_name},</p>
        <p>Has sido mencionado en la siguiente ${taskTypeText.toLowerCase()}:</p>
        <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <h3>${task_code}: ${task_subject}</h3>
          <p><strong>Acción:</strong> ${actionText}</p>
          ${action_description ? `<p><strong>Detalles:</strong> ${action_description}</p>` : ''}
        </div>
        <p>Por favor, revisa los detalles en el sistema para mantenerte al día con los cambios.</p>
        <p>Saludos,<br>Equipo de TI</p>
      `;

      return resend.emails.send({
        from: "Sistema TI <onboarding@resend.dev>",
        to: [profile.email],
        subject: subject,
        html: htmlContent,
      });
    });

    const emailResults = await Promise.allSettled(emailPromises);
    
    // Log results
    emailResults.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        console.log(`Email sent successfully to ${profiles[index].email}:`, result.value);
      } else {
        console.error(`Failed to send email to ${profiles[index].email}:`, result.reason);
      }
    });

    const successCount = emailResults.filter(r => r.status === 'fulfilled').length;
    const failureCount = emailResults.filter(r => r.status === 'rejected').length;

    return new Response(
      JSON.stringify({ 
        message: `Notifications sent: ${successCount} success, ${failureCount} failed`,
        results: emailResults 
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );

  } catch (error: any) {
    console.error("Error in send-mention-notification function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

function getActionText(action: string): string {
  switch (action) {
    case 'task_updated':
      return 'Tarea actualizada';
    case 'activity_completed':
      return 'Actividad completada';
    case 'task_completed':
      return 'Tarea finalizada';
    default:
      return 'Cambio realizado';
  }
}

serve(handler);