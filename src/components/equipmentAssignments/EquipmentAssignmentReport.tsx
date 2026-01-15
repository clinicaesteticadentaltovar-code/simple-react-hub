import { useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Printer, Download } from "lucide-react";
import { useAssignmentItems, EquipmentAssignment } from "@/hooks/useEquipmentAssignments";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import logoImg from "@/assets/logo_horiz.jpg";

interface EquipmentAssignmentReportProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assignment: EquipmentAssignment;
}

export function EquipmentAssignmentReport({ open, onOpenChange, assignment }: EquipmentAssignmentReportProps) {
  const reportRef = useRef<HTMLDivElement>(null);
  const { items } = useAssignmentItems(assignment.id);

  const handleDownloadPDF = async () => {
    if (!reportRef.current) return;

    const canvas = await html2canvas(reportRef.current, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff",
    });

    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = canvas.width;
    const imgHeight = canvas.height;
    const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight);
    const imgX = (pdfWidth - imgWidth * ratio) / 2;
    const imgY = 0;

    pdf.addImage(imgData, "PNG", imgX, imgY, imgWidth * ratio, imgHeight * ratio);
    pdf.save(`Asignacion_Equipos_${assignment.worker_name.replace(/\s+/g, "_")}_${format(new Date(), "yyyyMMdd")}.pdf`);
  };

  const handlePrint = () => {
    const printContent = reportRef.current;
    if (!printContent) return;

    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Asignación de Equipos - ${assignment.worker_name}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: Arial, sans-serif; font-size: 11px; }
            @media print {
              @page { size: landscape; margin: 10mm; }
            }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.onload = () => {
      printWindow.print();
      printWindow.close();
    };
  };

  const formatDate = (dateStr: string) => {
    try {
      return format(new Date(dateStr), "dd/MM/yyyy", { locale: es });
    } catch {
      return dateStr;
    }
  };

  // Fill empty rows to match the format (at least 10 rows)
  const tableRows = [...items];
  while (tableRows.length < 10) {
    tableRows.push(null as any);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] max-h-[95vh] overflow-auto">
        <DialogHeader className="flex flex-row items-center justify-between">
          <DialogTitle>Formato de Asignación y Devolución de Equipos</DialogTitle>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-2" />
              Imprimir
            </Button>
            <Button variant="outline" size="sm" onClick={handleDownloadPDF}>
              <Download className="h-4 w-4 mr-2" />
              Descargar PDF
            </Button>
          </div>
        </DialogHeader>

        <div className="overflow-auto">
          <div
            ref={reportRef}
            style={{
              backgroundColor: "white",
              padding: "20px",
              minWidth: "1100px",
              fontFamily: "Arial, sans-serif",
              fontSize: "11px",
              color: "#000",
            }}
          >
            {/* Header */}
            <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: "10px" }}>
              <tbody>
                <tr>
                  <td style={{ width: "120px", border: "1px solid #000", padding: "5px", verticalAlign: "middle" }}>
                    <img src={logoImg} alt="Logo" style={{ width: "100px", height: "auto" }} />
                  </td>
                  <td style={{ border: "1px solid #000", padding: "10px", textAlign: "center", fontWeight: "bold", fontSize: "16px" }}>
                    ASIGNACIÓN Y DEVOLUCIÓN DE EQUIPOS
                  </td>
                  <td style={{ width: "150px", border: "1px solid #000", padding: "5px", fontSize: "10px" }}>
                    <div>Código : L-TI-FOR-001</div>
                    <div>Versión: 1.3</div>
                    <div>Fecha : {formatDate(assignment.assignment_date)}</div>
                  </td>
                </tr>
              </tbody>
            </table>

            {/* 1. INFORMACIÓN GENERAL */}
            <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: "10px" }}>
              <tbody>
                <tr>
                  <td colSpan={4} style={{ border: "1px solid #000", padding: "5px", fontWeight: "bold", backgroundColor: "#f0f0f0" }}>
                    1. INFORMACIÓN GENERAL
                  </td>
                </tr>
                <tr>
                  <td style={{ border: "1px solid #000", padding: "5px", fontWeight: "bold", width: "200px" }}>
                    Nombre y Apellido del Trabajador:
                  </td>
                  <td colSpan={3} style={{ border: "1px solid #000", padding: "5px" }}>
                    {assignment.worker_name}
                  </td>
                </tr>
                <tr>
                  <td style={{ border: "1px solid #000", padding: "5px", fontWeight: "bold" }}>
                    Puesto del Trabajador:
                  </td>
                  <td style={{ border: "1px solid #000", padding: "5px" }}>
                    {assignment.worker_position || ""}
                  </td>
                  <td style={{ border: "1px solid #000", padding: "5px", fontWeight: "bold", width: "100px" }}>
                    DNI/CE N°:
                  </td>
                  <td style={{ border: "1px solid #000", padding: "5px" }}>
                    {assignment.worker_dni || ""}
                  </td>
                </tr>
                <tr>
                  <td style={{ border: "1px solid #000", padding: "5px", fontWeight: "bold" }}>
                    Nombre del que Asigna:
                  </td>
                  <td style={{ border: "1px solid #000", padding: "5px" }}>
                    {assignment.assigner_name}
                  </td>
                  <td style={{ border: "1px solid #000", padding: "5px", fontWeight: "bold" }}>
                    Puesto de trabajo:
                  </td>
                  <td style={{ border: "1px solid #000", padding: "5px" }}>
                    {assignment.assigner_position || ""}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* 2. ASIGNACIÓN Y DEVOLUCIÓN DE EQUIPOS */}
            <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: "10px" }}>
              <tbody>
                <tr>
                  <td colSpan={11} style={{ border: "1px solid #000", padding: "5px", fontWeight: "bold", backgroundColor: "#f0f0f0" }}>
                    2. ASIGNACIÓN Y DEVOLUCIÓN DE EQUIPOS
                  </td>
                </tr>
                <tr>
                  <td colSpan={6} style={{ border: "1px solid #000", padding: "5px", fontWeight: "bold", textAlign: "center", backgroundColor: "#e8e8e8" }}>
                    ASIGNACIÓN DE EQUIPOS
                  </td>
                  <td colSpan={4} style={{ border: "1px solid #000", padding: "5px", fontWeight: "bold", textAlign: "center", backgroundColor: "#e8e8e8" }}>
                    DEVOLUCIÓN DE EQUIPOS
                  </td>
                  <td rowSpan={2} style={{ border: "1px solid #000", padding: "5px", fontWeight: "bold", textAlign: "center", backgroundColor: "#e8e8e8", width: "100px" }}>
                    OBSERVACIONES
                  </td>
                </tr>
                <tr style={{ fontSize: "10px", fontWeight: "bold", textAlign: "center" }}>
                  <td style={{ border: "1px solid #000", padding: "4px", width: "90px" }}>Motivo de Asignación</td>
                  <td style={{ border: "1px solid #000", padding: "4px", width: "70px" }}>Código</td>
                  <td style={{ border: "1px solid #000", padding: "4px" }}>Nombre del equipo asigando</td>
                  <td style={{ border: "1px solid #000", padding: "4px", width: "70px" }}>Estado (Nuevo/Usado)</td>
                  <td style={{ border: "1px solid #000", padding: "4px", width: "70px" }}>Fecha de Entrega</td>
                  <td style={{ border: "1px solid #000", padding: "4px", width: "70px" }}>Firma del que recibe</td>
                  <td style={{ border: "1px solid #000", padding: "4px", width: "70px" }}>Huella</td>
                  <td style={{ border: "1px solid #000", padding: "4px", width: "80px" }}>Motivo de Devolución</td>
                  <td style={{ border: "1px solid #000", padding: "4px", width: "70px" }}>Fecha de Devolución</td>
                  <td style={{ border: "1px solid #000", padding: "4px", width: "70px" }}>Firma del que entrega</td>
                  <td style={{ border: "1px solid #000", padding: "4px", width: "50px" }}>Huella</td>
                </tr>
                {tableRows.map((item, index) => (
                  <tr key={index} style={{ height: "35px" }}>
                    <td style={{ border: "1px solid #000", padding: "4px", fontSize: "10px" }}>
                      {item?.assignment_reason || ""}
                    </td>
                    <td style={{ border: "1px solid #000", padding: "4px", fontSize: "9px", fontFamily: "monospace" }}>
                      {item?.equipo_codigo || ""}
                    </td>
                    <td style={{ border: "1px solid #000", padding: "4px", fontSize: "10px" }}>
                      {item ? (
                        <div>
                          <div>{item.equipo_nombre}</div>
                          {(item.equipo_marca || item.equipo_modelo || item.equipo_serie) && (
                            <div style={{ fontSize: "8px", color: "#666" }}>
                              {[item.equipo_marca, item.equipo_modelo, item.equipo_serie].filter(Boolean).join(" • ")}
                            </div>
                          )}
                        </div>
                      ) : ""}
                    </td>
                    <td style={{ border: "1px solid #000", padding: "4px", fontSize: "10px", textAlign: "center" }}>
                      {item?.equipment_condition || ""}
                    </td>
                    <td style={{ border: "1px solid #000", padding: "4px", fontSize: "10px", textAlign: "center" }}>
                      {item?.delivery_date ? formatDate(item.delivery_date) : ""}
                    </td>
                    <td style={{ border: "1px solid #000", padding: "4px" }}></td>
                    <td style={{ border: "1px solid #000", padding: "4px" }}></td>
                    <td style={{ border: "1px solid #000", padding: "4px", fontSize: "10px" }}>
                      {item?.return_reason || ""}
                    </td>
                    <td style={{ border: "1px solid #000", padding: "4px", fontSize: "10px", textAlign: "center" }}>
                      {item?.return_date ? formatDate(item.return_date) : ""}
                    </td>
                    <td style={{ border: "1px solid #000", padding: "4px" }}></td>
                    <td style={{ border: "1px solid #000", padding: "4px" }}></td>
                    <td style={{ border: "1px solid #000", padding: "4px" }}></td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Footer - Legal Text */}
            <div style={{ marginTop: "15px", padding: "10px", border: "1px solid #000", fontSize: "10px" }}>
              <p style={{ fontWeight: "bold", marginBottom: "5px" }}>Por lo tanto:</p>
              <p style={{ textAlign: "justify", lineHeight: "1.4" }}>
                Soy consciente que los bienes y equipos recibidos en el presente documento son de propiedad de LIVIGUI PERÚ S.A.C. y será de mi entera responsabilidad su cuidado. En caso de deterioro, robos o pérdidas que pudiera ocurrir por un mal cuidado de los bienes y equipos que me fueron entregados, acepto el descuento correspondiente de mis haberes u otros.
              </p>
            </div>

            {/* Observations */}
            {assignment.observations && (
              <div style={{ marginTop: "10px", padding: "10px", border: "1px solid #000" }}>
                <p style={{ fontWeight: "bold", marginBottom: "5px" }}>Observaciones adicionales:</p>
                <p>{assignment.observations}</p>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
