import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.56.1';
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface TicketNotificationRequest {
  ticketId: string;
  ticketCode: string;
  subject: string;
  requester: string;
  requesterEmail: string;
  assignee?: string;
  priority: string;
  category: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { 
      ticketId, 
      ticketCode, 
      subject, 
      requester, 
      requesterEmail, 
      assignee, 
      priority, 
      category 
    }: TicketNotificationRequest = await req.json();

    console.log('Sending ticket notification for:', ticketCode);

    // Create Supabase client
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    );

    // Get TI users to send notifications
    const { data: tiUsers, error: tiError } = await supabase
      .from('profiles')
      .select('email, full_name')
      .eq('role', 'ti')
      .eq('active', true);

    if (tiError) {
      console.error('Error fetching TI users:', tiError);
    }

    const emailRecipients = [];
    
    // Add TI users
    if (tiUsers && tiUsers.length > 0) {
      emailRecipients.push(...tiUsers.map(user => user.email));
    }

    // Add default supervisor if no TI users found
    if (emailRecipients.length === 0) {
      emailRecipients.push('supervisorti@livigui.com');
    }

    // Send email to requester (confirmation)
    const requesterEmailResponse = await resend.emails.send({
      from: "Livi.gui Support <onboarding@resend.dev>",
      to: [requesterEmail],
      subject: `Ticket Creado: ${ticketCode} - ${subject}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #1e40af;">Ticket Creado Exitosamente</h2>
          <p>Hola <strong>${requester}</strong>,</p>
          <p>Tu ticket ha sido creado exitosamente y será procesado por nuestro equipo de TI.</p>
          
          <div style="background: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin: 0 0 10px 0; color: #1e40af;">Detalles del Ticket</h3>
            <p><strong>Código:</strong> ${ticketCode}</p>
            <p><strong>Asunto:</strong> ${subject}</p>
            <p><strong>Prioridad:</strong> ${priority}</p>
            <p><strong>Categoría:</strong> ${category}</p>
            ${assignee ? `<p><strong>Asignado a:</strong> ${assignee}</p>` : ''}
          </div>
          
          <p>Recibirás actualizaciones sobre el progreso de tu ticket por email.</p>
          <p>Gracias por contactar a <strong>Livi.gui</strong> - soluciones rápidas y duraderas.</p>
          
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #e2e8f0;">
          <p style="font-size: 12px; color: #64748b;">
            Este es un email automático, por favor no responder directamente.
          </p>
        </div>
      `,
    });

    console.log("Requester email sent:", requesterEmailResponse);

    // Send notification to TI team
    const tiEmailResponse = await resend.emails.send({
      from: "Livi.gui Support <onboarding@resend.dev>",
      to: emailRecipients,
      subject: `Nuevo Ticket: ${ticketCode} - ${subject}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #dc2626;">Nuevo Ticket Creado</h2>
          <p>Se ha creado un nuevo ticket que requiere atención.</p>
          
          <div style="background: #fef2f2; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
            <h3 style="margin: 0 0 10px 0; color: #dc2626;">Detalles del Ticket</h3>
            <p><strong>Código:</strong> ${ticketCode}</p>
            <p><strong>Asunto:</strong> ${subject}</p>
            <p><strong>Solicitante:</strong> ${requester} (${requesterEmail})</p>
            <p><strong>Prioridad:</strong> ${priority}</p>
            <p><strong>Categoría:</strong> ${category}</p>
            ${assignee ? `<p><strong>Asignado a:</strong> ${assignee}</p>` : ''}
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="https://knulustsdmfhnwykhbqk.supabase.co" 
               style="background: #1e40af; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
              Ver Ticket en el Sistema
            </a>
          </div>
          
          <p>Por favor, revisa y asigna este ticket lo antes posible.</p>
          
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #e2e8f0;">
          <p style="font-size: 12px; color: #64748b;">
            Sistema de Tickets - Livi.gui
          </p>
        </div>
      `,
    });

    console.log("TI team email sent:", tiEmailResponse);

    return new Response(
      JSON.stringify({ 
        success: true, 
        requesterEmailId: requesterEmailResponse.data?.id,
        tiEmailId: tiEmailResponse.data?.id 
      }), 
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders,
        },
      }
    );
  } catch (error: any) {
    console.error("Error in send-ticket-notification function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);