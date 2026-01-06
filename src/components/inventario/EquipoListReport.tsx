import { useRef } from "react";
import { FileDown, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Equipo } from "@/hooks/useInventario";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

interface EquipoListReportProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  equipos: Equipo[];
  inventarioYear: number;
  inventarioFecha: string;
}

export function EquipoListReport({
  open,
  onOpenChange,
  equipos,
  inventarioYear,
  inventarioFecha,
}: EquipoListReportProps) {
  const reportRef = useRef<HTMLDivElement>(null);

  const handleDownloadPDF = async () => {
    if (!reportRef.current) return;

    try {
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
      const imgY = 5;

      pdf.addImage(imgData, "PNG", imgX, imgY, imgWidth * ratio, imgHeight * ratio);
      pdf.save(`Lista_Equipos_Computo_${inventarioYear}.pdf`);
    } catch (error) {
      console.error("Error generating PDF:", error);
    }
  };

  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow || !reportRef.current) return;

    const styles = `
      <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 20px; }
        table { width: 100%; border-collapse: collapse; font-size: 10px; }
        th, td { border: 1px solid #000; padding: 4px 6px; text-align: left; }
        th { background-color: #f0f0f0; font-weight: bold; }
        .header { text-align: center; margin-bottom: 20px; }
        .header h1 { font-size: 16px; margin: 5px 0; }
        .header h2 { font-size: 14px; margin: 5px 0; }
        .logo-container { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
        .operativo-si { color: green; font-weight: bold; }
        .operativo-no { color: red; font-weight: bold; }
        @media print {
          @page { size: landscape; margin: 10mm; }
        }
      </style>
    `;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Lista de Equipos de Cómputo ${inventarioYear}</title>
          ${styles}
        </head>
        <body>
          ${reportRef.current.innerHTML}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  // Group equipos by sede
  const equiposBySede = equipos.reduce((acc, equipo) => {
    if (!acc[equipo.sede]) {
      acc[equipo.sede] = [];
    }
    acc[equipo.sede].push(equipo);
    return acc;
  }, {} as Record<string, Equipo[]>);

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "-";
    try {
      return format(new Date(dateStr), "dd/MM/yyyy", { locale: es });
    } catch {
      return dateStr;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] max-h-[95vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center justify-between">
            <span>Formato Lista de Equipos de Cómputo - {inventarioYear}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handlePrint}>
                <Printer className="h-4 w-4 mr-2" />
                Imprimir
              </Button>
              <Button size="sm" onClick={handleDownloadPDF}>
                <FileDown className="h-4 w-4 mr-2" />
                Descargar PDF
              </Button>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-auto bg-white rounded-lg border">
          <div
            ref={reportRef}
            className="p-6 bg-white text-black min-w-[1000px]"
            style={{ fontFamily: "Arial, sans-serif" }}
          >
            {/* Header */}
            <div className="text-center mb-6">
              <div className="flex justify-between items-start mb-4">
                <div className="w-24">
                  <img 
                    src="/lovable-uploads/21c1f3ef-7100-42dc-86ff-61d6cae1c3af.png" 
                    alt="Logo" 
                    className="h-16 object-contain"
                  />
                </div>
                <div className="flex-1">
                  <h1 className="text-lg font-bold uppercase">
                    Lista de Equipos de Cómputo
                  </h1>
                  <h2 className="text-base font-semibold">
                    Inventario {inventarioYear}
                  </h2>
                  <p className="text-sm text-gray-600">
                    Fecha de Inventario: {formatDate(inventarioFecha)}
                  </p>
                </div>
                <div className="w-24 text-right text-xs text-gray-500">
                  <p>Código: INV-EQ-{inventarioYear}</p>
                  <p>Versión: 1.0</p>
                </div>
              </div>
            </div>

            {/* Content by Sede */}
            {Object.entries(equiposBySede).map(([sede, sedeEquipos]) => (
              <div key={sede} className="mb-8">
                <h3 className="text-sm font-bold mb-2 bg-gray-100 p-2 border border-gray-300">
                  SEDE: {sede.toUpperCase()} ({sedeEquipos.length} equipos)
                </h3>
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="border border-gray-400 p-2 text-left w-8">N°</th>
                      <th className="border border-gray-400 p-2 text-left">Código</th>
                      <th className="border border-gray-400 p-2 text-left">Nombre del Equipo</th>
                      <th className="border border-gray-400 p-2 text-left">Marca</th>
                      <th className="border border-gray-400 p-2 text-left">Modelo</th>
                      <th className="border border-gray-400 p-2 text-left">Nro. Serie</th>
                      <th className="border border-gray-400 p-2 text-left">Fecha Alta</th>
                      <th className="border border-gray-400 p-2 text-left">Fecha Baja</th>
                      <th className="border border-gray-400 p-2 text-center">Operativo</th>
                      <th className="border border-gray-400 p-2 text-left">Red/Línea</th>
                      <th className="border border-gray-400 p-2 text-left">Tarjeta SIM</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sedeEquipos.map((equipo, index) => (
                      <tr key={equipo.id} className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                        <td className="border border-gray-400 p-2 text-center">{index + 1}</td>
                        <td className="border border-gray-400 p-2 font-mono text-xs">{equipo.codigo}</td>
                        <td className="border border-gray-400 p-2">{equipo.nombre}</td>
                        <td className="border border-gray-400 p-2">{equipo.marca || "-"}</td>
                        <td className="border border-gray-400 p-2">{equipo.modelo || "-"}</td>
                        <td className="border border-gray-400 p-2">{equipo.nro_serie || "-"}</td>
                        <td className="border border-gray-400 p-2">{formatDate(equipo.fecha_alta)}</td>
                        <td className="border border-gray-400 p-2">{formatDate(equipo.fecha_baja)}</td>
                        <td className={`border border-gray-400 p-2 text-center font-bold ${equipo.operativo ? "text-green-600" : "text-red-600"}`}>
                          {equipo.operativo ? "SI" : "NO"}
                        </td>
                        <td className="border border-gray-400 p-2">{equipo.red_linea || "-"}</td>
                        <td className="border border-gray-400 p-2">{equipo.tarjeta_sim || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}

            {/* Summary */}
            <div className="mt-6 border-t border-gray-300 pt-4">
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div className="border border-gray-300 p-3">
                  <p className="font-bold">Total de Equipos</p>
                  <p className="text-2xl font-bold text-blue-600">{equipos.length}</p>
                </div>
                <div className="border border-gray-300 p-3">
                  <p className="font-bold">Equipos Operativos</p>
                  <p className="text-2xl font-bold text-green-600">
                    {equipos.filter(e => e.operativo).length}
                  </p>
                </div>
                <div className="border border-gray-300 p-3">
                  <p className="font-bold">Equipos No Operativos</p>
                  <p className="text-2xl font-bold text-red-600">
                    {equipos.filter(e => !e.operativo).length}
                  </p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-8 pt-4 border-t border-gray-300">
              <div className="grid grid-cols-3 gap-8 text-xs">
                <div className="text-center">
                  <div className="border-t border-gray-400 pt-2 mt-8">
                    <p className="font-bold">Elaborado por</p>
                    <p className="text-gray-600">Área de TI</p>
                  </div>
                </div>
                <div className="text-center">
                  <div className="border-t border-gray-400 pt-2 mt-8">
                    <p className="font-bold">Revisado por</p>
                    <p className="text-gray-600">Jefatura de TI</p>
                  </div>
                </div>
                <div className="text-center">
                  <div className="border-t border-gray-400 pt-2 mt-8">
                    <p className="font-bold">Aprobado por</p>
                    <p className="text-gray-600">Gerencia General</p>
                  </div>
                </div>
              </div>
              <p className="text-center text-xs text-gray-500 mt-4">
                Documento generado el {format(new Date(), "dd/MM/yyyy 'a las' HH:mm", { locale: es })}
              </p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
