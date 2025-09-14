import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.56.1';
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface NotificationRequest {
  type: 'ticket_created' | 'ticket_updated' | 'activity_added' | 'activity_updated' | 'activity_completed' | 'all_activities_completed' | 'message_added' | 'status_changed';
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
  messageContent?: string;
  progress?: number;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const notificationData: NotificationRequest = await req.json();
    const { 
      type,
      ticketId, 
      ticketCode, 
      subject, 
      requester, 
      requesterEmail, 
      assignee, 
      priority, 
      category,
      oldStatus,
      newStatus,
      activityDescription,
      messageContent,
      progress
    } = notificationData;

    console.log(`Sending ${type} notification for ticket:`, ticketId);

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

    // Always include supervisor email and any TI users found
    const emailRecipients = ['supervisorti@livigui.com'];
    
    if (tiUsers && tiUsers.length > 0) {
      tiUsers.forEach(user => {
        if (user.email && !emailRecipients.includes(user.email)) {
          emailRecipients.push(user.email);
        }
      });
    }

    // For testing with Resend, use the allowed email
    const testEmail = 'ticketdesk.livigui@gmail.com';
    const useTestMode = true; // Change to false when domain is verified

    const finalRecipients = useTestMode ? [testEmail] : emailRecipients;
    const requesterFinalEmail = useTestMode ? testEmail : requesterEmail;

    // Generate email content based on notification type
    const { requesterContent, tiContent } = generateEmailContent(type, {
      ticketId,
      ticketCode,
      subject,
      requester,
      requesterEmail,
      assignee,
      priority,
      category,
      oldStatus,
      newStatus,
      activityDescription,
      messageContent,
      progress
    });

    // Send email to requester
    const requesterEmailResponse = await resend.emails.send({
      from: "Livi.gui Support <onboarding@resend.dev>",
      to: [requesterFinalEmail],
      subject: requesterContent.subject,
      html: requesterContent.html,
    });

    console.log("Requester email sent:", requesterEmailResponse);

    // Send notification to TI team
    const tiEmailResponse = await resend.emails.send({
      from: "Livi.gui Support <onboarding@resend.dev>", 
      to: finalRecipients,
      subject: tiContent.subject,
      html: tiContent.html,
    });

    console.log("TI team email sent:", tiEmailResponse);

    return new Response(
      JSON.stringify({ 
        success: true, 
        type,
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
    console.error(`Error in ${notificationData.type || 'unknown'} notification:`, error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

function generateEmailContent(type: string, data: any): { requesterContent: any, tiContent: any } {
  const baseStyle = "font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;";
  const footerHtml = `
    <hr style="margin: 30px 0; border: none; border-top: 1px solid #e2e8f0;">
    <p style="font-size: 12px; color: #64748b;">
      Sistema de Tickets - Livi.gui<br>
      Este es un email automático, por favor no responder directamente.
    </p>
  `;

  switch (type) {
    case 'ticket_created':
      return {
        requesterContent: {
          subject: `Ticket Creado: ${data.ticketCode} - ${data.subject}`,
          html: `
            <div style="${baseStyle}">
              <h2 style="color: #1e40af;">Ticket Creado Exitosamente</h2>
              <p>Hola <strong>${data.requester}</strong>,</p>
              <p>Tu ticket ha sido creado exitosamente y será procesado por nuestro equipo de TI.</p>
              
              <div style="background: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <h3 style="margin: 0 0 10px 0; color: #1e40af;">Detalles del Ticket</h3>
                <p><strong>Código:</strong> ${data.ticketCode}</p>
                <p><strong>Asunto:</strong> ${data.subject}</p>
                <p><strong>Prioridad:</strong> ${data.priority}</p>
                <p><strong>Categoría:</strong> ${data.category}</p>
                ${data.assignee ? `<p><strong>Asignado a:</strong> ${data.assignee}</p>` : ''}
              </div>
              
              <p>Recibirás actualizaciones sobre el progreso de tu ticket por email.</p>
              <p>Gracias por contactar a <strong>Livi.gui</strong> - soluciones rápidas y duraderas.</p>
              ${footerHtml}
            </div>
          `
        },
        tiContent: {
          subject: `Nuevo Ticket: ${data.ticketCode} - ${data.subject}`,
          html: `
            <div style="${baseStyle}">
              <h2 style="color: #dc2626;">Nuevo Ticket Creado</h2>
              <p>Se ha creado un nuevo ticket que requiere atención.</p>
              
              <div style="background: #fef2f2; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
                <h3 style="margin: 0 0 10px 0; color: #dc2626;">Detalles del Ticket</h3>
                <p><strong>Código:</strong> ${data.ticketCode}</p>
                <p><strong>Asunto:</strong> ${data.subject}</p>
                <p><strong>Solicitante:</strong> ${data.requester} (${data.requesterEmail})</p>
                <p><strong>Prioridad:</strong> ${data.priority}</p>
                <p><strong>Categoría:</strong> ${data.category}</p>
                ${data.assignee ? `<p><strong>Asignado a:</strong> ${data.assignee}</p>` : ''}
              </div>
              
              <p>Por favor, revisa y asigna este ticket lo antes posible.</p>
              ${footerHtml}
            </div>
          `
        }
      };
      
    case 'ticket_updated':
      return {
        requesterContent: {
          subject: `Ticket Actualizado: ${data.ticketCode}`,
          html: `
            <div style="${baseStyle}">
              <h2 style="color: #059669;">Ticket Actualizado</h2>
              <p>Hola <strong>${data.requester}</strong>,</p>
              <p>Tu ticket <strong>${data.ticketCode}</strong> ha sido actualizado.</p>
              
              <div style="background: #f0fdf4; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <h3 style="margin: 0 0 10px 0; color: #059669;">Información del Ticket</h3>
                <p><strong>Asunto:</strong> ${data.subject}</p>
                ${data.assignee ? `<p><strong>Asignado a:</strong> ${data.assignee}</p>` : ''}
              </div>
              
              <p>Te mantendremos informado de cualquier cambio adicional.</p>
              ${footerHtml}
            </div>
          `
        },
        tiContent: {
          subject: `Ticket Actualizado: ${data.ticketCode}`,
          html: `
            <div style="${baseStyle}">
              <h2 style="color: #059669;">Ticket Actualizado</h2>
              <p>El ticket <strong>${data.ticketCode}</strong> ha sido actualizado.</p>
              
              <div style="background: #f0fdf4; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p><strong>Solicitante:</strong> ${data.requester} (${data.requesterEmail})</p>
                <p><strong>Asunto:</strong> ${data.subject}</p>
                ${data.assignee ? `<p><strong>Asignado a:</strong> ${data.assignee}</p>` : ''}
              </div>
              ${footerHtml}
            </div>
          `
        }
      };

    case 'status_changed':
      return {
        requesterContent: {
          subject: `Cambio de Estado - Ticket: ${data.ticketCode}`,
          html: `
            <div style="${baseStyle}">
              <h2 style="color: #7c3aed;">Estado del Ticket Actualizado</h2>
              <p>Hola <strong>${data.requester}</strong>,</p>
              <p>El estado de tu ticket <strong>${data.ticketCode}</strong> ha cambiado.</p>
              
              <div style="background: #faf5ff; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <h3 style="margin: 0 0 10px 0; color: #7c3aed;">Cambio de Estado</h3>
                <p><strong>De:</strong> ${data.oldStatus}</p>
                <p><strong>A:</strong> ${data.newStatus}</p>
                <p><strong>Asunto:</strong> ${data.subject}</p>
              </div>
              ${footerHtml}
            </div>
          `
        },
        tiContent: {
          subject: `Estado Cambiado - Ticket: ${data.ticketCode}`,
          html: `
            <div style="${baseStyle}">
              <h2 style="color: #7c3aed;">Estado del Ticket Actualizado</h2>
              <p>El estado del ticket <strong>${data.ticketCode}</strong> ha cambiado de <strong>${data.oldStatus}</strong> a <strong>${data.newStatus}</strong>.</p>
              
              <div style="background: #faf5ff; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p><strong>Solicitante:</strong> ${data.requester} (${data.requesterEmail})</p>
                <p><strong>Asunto:</strong> ${data.subject}</p>
              </div>
              ${footerHtml}
            </div>
          `
        }
      };

    case 'activity_added':
      return {
        requesterContent: {
          subject: `Nueva Actividad - Ticket: ${data.ticketCode}`,
          html: `
            <div style="${baseStyle}">
              <h2 style="color: #0891b2;">Nueva Actividad Agregada</h2>
              <p>Hola <strong>${data.requester}</strong>,</p>
              <p>Se ha agregado una nueva actividad a tu ticket <strong>${data.ticketCode}</strong>.</p>
              
              <div style="background: #f0f9ff; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <h3 style="margin: 0 0 10px 0; color: #0891b2;">Nueva Actividad</h3>
                <p><strong>Descripción:</strong> ${data.activityDescription}</p>
              </div>
              ${footerHtml}
            </div>
          `
        },
        tiContent: {
          subject: `Actividad Agregada - Ticket: ${data.ticketCode}`,
          html: `
            <div style="${baseStyle}">
              <h2 style="color: #0891b2;">Nueva Actividad Agregada</h2>
              <p>Se ha agregado una nueva actividad al ticket <strong>${data.ticketCode}</strong>.</p>
              
              <div style="background: #f0f9ff; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p><strong>Solicitante:</strong> ${data.requester} (${data.requesterEmail})</p>
                <p><strong>Actividad:</strong> ${data.activityDescription}</p>
              </div>
              ${footerHtml}
            </div>
          `
        }
      };

    case 'activity_updated':
      return {
        requesterContent: {
          subject: `Progreso Actualizado - Ticket: ${data.ticketCode}`,
          html: `
            <div style="${baseStyle}">
              <h2 style="color: #ea580c;">Progreso de Actividad Actualizado</h2>
              <p>Hola <strong>${data.requester}</strong>,</p>
              <p>El progreso de una actividad en tu ticket <strong>${data.ticketCode}</strong> ha sido actualizado.</p>
              
              <div style="background: #fff7ed; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <h3 style="margin: 0 0 10px 0; color: #ea580c;">Progreso Actualizado</h3>
                <p><strong>Actividad:</strong> ${data.activityDescription}</p>
                <p><strong>Progreso:</strong> ${data.progress}%</p>
              </div>
              ${footerHtml}
            </div>
          `
        },
        tiContent: {
          subject: `Progreso Actualizado - Ticket: ${data.ticketCode}`,
          html: `
            <div style="${baseStyle}">
              <h2 style="color: #ea580c;">Progreso de Actividad Actualizado</h2>
              <p>El progreso de una actividad del ticket <strong>${data.ticketCode}</strong> ha sido actualizado.</p>
              
              <div style="background: #fff7ed; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p><strong>Solicitante:</strong> ${data.requester} (${data.requesterEmail})</p>
                <p><strong>Actividad:</strong> ${data.activityDescription}</p>
                <p><strong>Progreso:</strong> ${data.progress}%</p>
              </div>
              ${footerHtml}
            </div>
          `
        }
      };

    case 'activity_completed':
      return {
        requesterContent: {
          subject: `Actividad Completada - Ticket: ${data.ticketCode}`,
          html: `
            <div style="${baseStyle}">
              <h2 style="color: #16a34a;">Actividad Completada</h2>
              <p>Hola <strong>${data.requester}</strong>,</p>
              <p>¡Excelente noticia! Una actividad de tu ticket <strong>${data.ticketCode}</strong> ha sido completada.</p>
              
              <div style="background: #f0fdf4; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <h3 style="margin: 0 0 10px 0; color: #16a34a;">Actividad Completada</h3>
                <p><strong>Descripción:</strong> ${data.activityDescription}</p>
              </div>
              ${footerHtml}
            </div>
          `
        },
        tiContent: {
          subject: `Actividad Completada - Ticket: ${data.ticketCode}`,
          html: `
            <div style="${baseStyle}">
              <h2 style="color: #16a34a;">Actividad Completada</h2>
              <p>Una actividad del ticket <strong>${data.ticketCode}</strong> ha sido completada.</p>
              
              <div style="background: #f0fdf4; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p><strong>Solicitante:</strong> ${data.requester} (${data.requesterEmail})</p>
                <p><strong>Actividad:</strong> ${data.activityDescription}</p>
              </div>
              ${footerHtml}
            </div>
          `
        }
      };

    case 'all_activities_completed':
      return {
        requesterContent: {
          subject: `Todas las Actividades Completadas - Ticket: ${data.ticketCode}`,
          html: `
            <div style="${baseStyle}">
              <h2 style="color: #16a34a;">¡Todas las Actividades Completadas!</h2>
              <p>Hola <strong>${data.requester}</strong>,</p>
              <p>¡Excelente noticia! Todas las actividades de tu ticket <strong>${data.ticketCode}</strong> han sido completadas.</p>
              
              <div style="background: #f0fdf4; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <h3 style="margin: 0 0 10px 0; color: #16a34a;">Ticket Completado</h3>
                <p><strong>Asunto:</strong> ${data.subject}</p>
                <p>Tu ticket será revisado y cerrado pronto.</p>
              </div>
              ${footerHtml}
            </div>
          `
        },
        tiContent: {
          subject: `Todas las Actividades Completadas - Ticket: ${data.ticketCode}`,
          html: `
            <div style="${baseStyle}">
              <h2 style="color: #16a34a;">Todas las Actividades Completadas</h2>
              <p>Todas las actividades del ticket <strong>${data.ticketCode}</strong> han sido completadas.</p>
              
              <div style="background: #f0fdf4; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p><strong>Solicitante:</strong> ${data.requester} (${data.requesterEmail})</p>
                <p><strong>Asunto:</strong> ${data.subject}</p>
                <p>El ticket puede ser revisado para cierre.</p>
              </div>
              ${footerHtml}
            </div>
          `
        }
      };

    case 'message_added':
      return {
        requesterContent: {
          subject: `Nuevo Mensaje - Ticket: ${data.ticketCode}`,
          html: `
            <div style="${baseStyle}">
              <h2 style="color: #6366f1;">Nuevo Mensaje en tu Ticket</h2>
              <p>Hola <strong>${data.requester}</strong>,</p>
              <p>Se ha agregado un nuevo mensaje a tu ticket <strong>${data.ticketCode}</strong>.</p>
              
              <div style="background: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <h3 style="margin: 0 0 10px 0; color: #6366f1;">Nuevo Mensaje</h3>
                <p>${data.messageContent}</p>
              </div>
              ${footerHtml}
            </div>
          `
        },
        tiContent: {
          subject: `Nuevo Mensaje - Ticket: ${data.ticketCode}`,
          html: `
            <div style="${baseStyle}">
              <h2 style="color: #6366f1;">Nuevo Mensaje Agregado</h2>
              <p>Se ha agregado un nuevo mensaje al ticket <strong>${data.ticketCode}</strong>.</p>
              
              <div style="background: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p><strong>Solicitante:</strong> ${data.requester} (${data.requesterEmail})</p>
                <p><strong>Mensaje:</strong> ${data.messageContent}</p>
              </div>
              ${footerHtml}
            </div>
          `
        }
      };

    default:
      return {
        requesterContent: {
          subject: `Notificación - Ticket: ${data.ticketCode}`,
          html: `
            <div style="${baseStyle}">
              <h2>Notificación del Sistema</h2>
              <p>Hola <strong>${data.requester}</strong>,</p>
              <p>Tu ticket <strong>${data.ticketCode}</strong> ha sido actualizado.</p>
              ${footerHtml}
            </div>
          `
        },
        tiContent: {
          subject: `Notificación - Ticket: ${data.ticketCode}`,
          html: `
            <div style="${baseStyle}">
              <h2>Notificación del Sistema</h2>
              <p>El ticket <strong>${data.ticketCode}</strong> ha sido actualizado.</p>
              ${footerHtml}
            </div>
          `
        }
      };
  }
}

serve(handler);