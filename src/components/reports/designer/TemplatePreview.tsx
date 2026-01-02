import { ReportTemplateConfig } from "@/types/reportDesigner";

interface TemplatePreviewProps {
  template: ReportTemplateConfig;
}

export function TemplatePreview({ template }: TemplatePreviewProps) {
  const { header, sections, photoPanel, signature } = template;

  // Agrupar fotos según columnas
  const photosPerRow = photoPanel.columns;
  const photoRows: typeof photoPanel.photos[] = [];
  for (let i = 0; i < photoPanel.photos.length; i += photosPerRow) {
    photoRows.push(photoPanel.photos.slice(i, i + photosPerRow));
  }

  return (
    <div className="bg-white text-black p-8 min-h-full" style={{ fontFamily: "Arial, sans-serif" }}>
      {/* Encabezado */}
      <table className="w-full border-collapse border border-black mb-4">
        <tbody>
          <tr>
            <td
              rowSpan={3}
              className="border border-black p-2 text-center align-middle"
              style={{ width: `${100 - header.titleWidth - 15}%` }}
            >
              {header.logoUrl && (
                <img
                  src={header.logoUrl}
                  alt="Logo"
                  style={{
                    width: header.logoWidth,
                    height: header.logoHeight,
                    objectFit: 'contain',
                  }}
                  className="mx-auto"
                />
              )}
            </td>
            <td
              rowSpan={3}
              className="border border-black p-2 text-center align-middle"
              style={{
                fontFamily: header.titleFontFamily,
                fontSize: header.titleFontSize,
                fontWeight: header.titleFontWeight,
                width: `${header.titleWidth}%`,
              }}
            >
              {header.title.split('\n').map((line, i) => (
                <span key={i}>
                  {line}
                  {i < header.title.split('\n').length - 1 && <br />}
                </span>
              ))}
            </td>
            <td
              className="border border-black p-1"
              style={{
                fontFamily: header.metaFontFamily,
                fontSize: header.metaFontSize,
              }}
            >
              <span className="font-semibold">Código:</span> {header.code}
            </td>
          </tr>
          <tr>
            <td
              className="border border-black p-1"
              style={{
                fontFamily: header.metaFontFamily,
                fontSize: header.metaFontSize,
              }}
            >
              <span className="font-semibold">Versión:</span> {header.version}
            </td>
          </tr>
          <tr>
            <td
              className="border border-black p-1"
              style={{
                fontFamily: header.metaFontFamily,
                fontSize: header.metaFontSize,
              }}
            >
              <span className="font-semibold">Fecha:</span> {header.versionDate}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Secciones */}
      {sections
        .filter((s) => s.visible)
        .sort((a, b) => a.order - b.order)
        .map((section) => (
          <div key={section.id} className="mb-4">
            <h2
              className="mb-2"
              style={{
                fontFamily: section.titleFontFamily,
                fontSize: section.titleFontSize,
                fontWeight: section.titleFontWeight,
                color: section.titleColor,
              }}
            >
              {section.name}
            </h2>
            
            {/* Tabla con ancho configurable */}
            <table 
              className="border-collapse border border-black"
              style={{ width: `${section.tableWidth}%` }}
            >
              <tbody>
                {section.layout === 'vertical' ? (
                  // Layout vertical: etiqueta en una fila, valor en la siguiente
                  section.fields
                    .sort((a, b) => a.order - b.order)
                    .map((field) => (
                      <>
                        <tr key={`${field.id}_label`}>
                          <td
                            className="border border-black p-2"
                            style={{
                              fontFamily: field.fontFamily,
                              fontSize: field.fontSize,
                              fontWeight: 'bold',
                              backgroundColor: field.bgColor,
                              color: field.textColor,
                            }}
                          >
                            {field.label}
                          </td>
                        </tr>
                        <tr key={`${field.id}_value`}>
                          <td
                            className="border border-black p-2 min-h-[40px]"
                            style={{
                              fontFamily: field.fontFamily,
                              fontSize: field.fontSize,
                              fontWeight: field.fontWeight,
                              fontStyle: field.fontStyle,
                              color: field.textColor,
                            }}
                          >
                            <span className="text-gray-400 italic">
                              {field.placeholder || '(contenido)'}
                            </span>
                          </td>
                        </tr>
                      </>
                    ))
                ) : (
                  // Layout horizontal: etiqueta y valor en la misma fila
                  section.fields
                    .sort((a, b) => a.order - b.order)
                    .map((field) => (
                      <tr key={field.id}>
                        <td
                          className="border border-black p-2"
                          style={{
                            fontFamily: field.fontFamily,
                            fontSize: field.fontSize,
                            fontWeight: 'bold',
                            backgroundColor: field.bgColor,
                            color: field.textColor,
                            width: `${section.labelWidth}%`,
                          }}
                        >
                          {field.label}
                        </td>
                        <td
                          className="border border-black p-2"
                          style={{
                            fontFamily: field.fontFamily,
                            fontSize: field.fontSize,
                            fontWeight: field.fontWeight,
                            fontStyle: field.fontStyle,
                            color: field.textColor,
                            width: `${section.valueWidth}%`,
                          }}
                        >
                          <span className="text-gray-400 italic">
                            {field.placeholder || '(valor)'}
                          </span>
                        </td>
                      </tr>
                    ))
                )}
              </tbody>
            </table>
          </div>
        ))}

      {/* Panel Fotográfico */}
      {photoPanel.visible && (
        <div className="mb-4">
          <h2 className="font-bold text-sm mb-2">{photoPanel.title}</h2>
          <table className="w-full border-collapse border border-black text-sm">
            <thead>
              <tr>
                <th
                  colSpan={photoPanel.columns}
                  className="border border-black p-2 bg-gray-50 text-center font-semibold"
                >
                  Fotografías
                </th>
              </tr>
            </thead>
            <tbody>
              {photoRows.map((row, rowIndex) => (
                <>
                  {/* Headers */}
                  <tr key={`header-${rowIndex}`}>
                    {row.map((photo) => (
                      <td
                        key={`header-${photo.id}`}
                        className="border border-black p-2 text-center font-semibold bg-gray-50"
                        style={{ width: `${100 / photoPanel.columns}%` }}
                      >
                        {photo.label}
                      </td>
                    ))}
                    {row.length < photosPerRow &&
                      Array(photosPerRow - row.length)
                        .fill(null)
                        .map((_, i) => (
                          <td
                            key={`empty-header-${i}`}
                            className="border border-black p-2 text-center font-semibold bg-gray-50"
                          />
                        ))}
                  </tr>
                  {/* Images */}
                  <tr key={`image-${rowIndex}`}>
                    {row.map((photo) => (
                      <td
                        key={`img-${photo.id}`}
                        className="border border-black p-2 text-center align-middle bg-gray-100"
                        style={{ height: photoPanel.photoHeight }}
                      >
                        <div className="flex items-center justify-center h-full text-gray-400 text-xs">
                          [Espacio para foto]
                        </div>
                      </td>
                    ))}
                    {row.length < photosPerRow &&
                      Array(photosPerRow - row.length)
                        .fill(null)
                        .map((_, i) => (
                          <td
                            key={`empty-img-${i}`}
                            className="border border-black p-2 text-center align-middle"
                            style={{ height: photoPanel.photoHeight }}
                          />
                        ))}
                  </tr>
                  {/* Descriptions */}
                  <tr key={`desc-${rowIndex}`}>
                    {row.map((photo) => (
                      <td
                        key={`desc-${photo.id}`}
                        className="border border-black p-2 text-center text-sm"
                      >
                        {photo.description}
                      </td>
                    ))}
                    {row.length < photosPerRow &&
                      Array(photosPerRow - row.length)
                        .fill(null)
                        .map((_, i) => (
                          <td
                            key={`empty-desc-${i}`}
                            className="border border-black p-2 text-center text-sm"
                          />
                        ))}
                  </tr>
                </>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Firma */}
      <div className="mt-16 flex flex-col items-center">
        <div
          className="border-b-2 border-black w-64 flex items-end justify-center pb-1"
          style={{ height: signature.signatureImage ? 'auto' : '64px' }}
        >
          {signature.signatureImage && (
            <img
              src={signature.signatureImage}
              alt="Firma"
              className="max-h-16 object-contain"
            />
          )}
        </div>
        <p
          className="text-center mt-2"
          style={{
            fontFamily: signature.fontFamily,
            fontSize: signature.fontSize,
            fontWeight: 'bold',
          }}
        >
          {signature.signatureName} {signature.signaturePosition}
        </p>
      </div>
    </div>
  );
}