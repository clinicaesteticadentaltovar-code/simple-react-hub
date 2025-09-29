import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface TestReportRequest {
  configId: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { configId }: TestReportRequest = await req.json();

    if (!configId) {
      throw new Error("Config ID is required");
    }

    // Initialize Supabase client
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Get the configuration
    const { data: config, error: configError } = await supabaseClient
      .from('automatic_report_configs')
      .select('*')
      .eq('id', configId)
      .single();

    if (configError || !config) {
      throw new Error(`Configuration not found: ${configError?.message}`);
    }

    console.log("Sending test report for config:", config.name);

    // Get sample data for demonstration
    const sampleTicketsData = [
      {
        code: "TLA-GEN-0001",
        title: "Ejemplo de ticket pendiente",
        status: "pending",
        priority: "high",
        created_at: new Date().toISOString()
      }
    ];

    const sampleTiTasksData = [
      {
        code: "TSK-0001", 
        title: "Ejemplo de tarea TI en progreso",
        status: "in_progress",
        priority: "medium",
        created_at: new Date().toISOString()
      }
    ];

    // Create HTML content for test report
    const reportHtml = `
      <html>
        <body style="font-family: Arial, sans-serif; margin: 0; padding: 20px; background-color: #f5f5f5;">
          <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; padding: 30px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #2563eb; margin: 0; font-size: 24px;">📧 REPORTE DE PRUEBA</h1>
              <p style="color: #666; margin: 10px 0 0 0;">Configuración: ${config.name}</p>
            </div>
            
            <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin-bottom: 20px; border-radius: 4px;">
              <p style="margin: 0; color: #92400e; font-weight: bold;">⚠️ Este es un reporte de prueba</p>
              <p style="margin: 5px 0 0 0; color: #92400e; font-size: 14px;">Los datos mostrados son ejemplos para verificar el funcionamiento del sistema.</p>
            </div>

            ${config.report_type === 'tickets' || config.report_type === 'both' ? `
              <div style="margin-bottom: 30px;">
                <h2 style="color: #1f2937; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px;">🎫 Tickets</h2>
                <div style="background: #f9fafb; padding: 15px; border-radius: 6px; border: 1px solid #e5e7eb;">
                  <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid #e5e7eb;">
                    <div>
                      <strong style="color: #1f2937;">${sampleTicketsData[0].code}</strong>
                      <p style="margin: 5px 0; color: #374151;">${sampleTicketsData[0].title}</p>
                    </div>
                    <div style="text-align: right;">
                      <span style="background: #fef2f2; color: #dc2626; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold;">
                        ${sampleTicketsData[0].status.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <p style="margin: 10px 0 0 0; color: #6b7280; font-size: 14px;">📊 Total de tickets de ejemplo: 1</p>
                </div>
              </div>
            ` : ''}

            ${config.report_type === 'ti_tasks' || config.report_type === 'both' ? `
              <div style="margin-bottom: 30px;">
                <h2 style="color: #1f2937; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px;">⚙️ Tareas TI</h2>
                <div style="background: #f9fafb; padding: 15px; border-radius: 6px; border: 1px solid #e5e7eb;">
                  <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid #e5e7eb;">
                    <div>
                      <strong style="color: #1f2937;">${sampleTiTasksData[0].code}</strong>
                      <p style="margin: 5px 0; color: #374151;">${sampleTiTasksData[0].title}</p>
                    </div>
                    <div style="text-align: right;">
                      <span style="background: #fef3c7; color: #f59e0b; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold;">
                        ${sampleTiTasksData[0].status.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <p style="margin: 10px 0 0 0; color: #6b7280; font-size: 14px;">📊 Total de tareas TI de ejemplo: 1</p>
                </div>
              </div>
            ` : ''}

            <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; margin-top: 30px;">
              <p style="margin: 0; color: #6b7280; font-size: 14px; text-align: center;">
                Sistema de Gestión - Livigui<br>
                <em>Reporte generado automáticamente el ${new Date().toLocaleString('es-ES')}</em>
              </p>
            </div>
          </div>
        </body>
      </html>
    `;

    // Send test email to all recipients
    const emailPromises = config.recipient_emails.map(async (email: string) => {
      return resend.emails.send({
        from: "Soporte Livigui <soporte@livigui.com>",
        to: [email],
        subject: `🧪 PRUEBA - ${config.name} - ${new Date().toLocaleDateString('es-ES')}`,
        html: reportHtml,
      });
    });

    const emailResults = await Promise.allSettled(emailPromises);
    
    // Check if all emails were sent successfully
    const successfulEmails = emailResults.filter(result => result.status === 'fulfilled').length;
    const failedEmails = emailResults.filter(result => result.status === 'rejected');

    if (failedEmails.length > 0) {
      console.error("Some test emails failed:", failedEmails);
    }

    console.log(`Test emails sent: ${successfulEmails}/${config.recipient_emails.length}`);

    return new Response(JSON.stringify({ 
      success: true,
      message: `Reporte de prueba enviado a ${successfulEmails} destinatario(s)`,
      recipients: config.recipient_emails,
      successfulEmails,
      totalEmails: config.recipient_emails.length
    }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });

  } catch (error: any) {
    console.error("Error in test-automatic-report function:", error);
    return new Response(
      JSON.stringify({ 
        error: error.message,
        success: false 
      }),
      {
        status: 500,
        headers: { 
          "Content-Type": "application/json", 
          ...corsHeaders 
        },
      }
    );
  }
};

serve(handler);