// Types for the Report Designer

export type FieldType = 'text' | 'date' | 'number' | 'select' | 'textarea';
export type SectionLayout = 'horizontal' | 'vertical'; // horizontal = label | value, vertical = label arriba, value abajo
export type TextAlignment = 'left' | 'center' | 'right';

export interface ReportField {
  id: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  options?: string[]; // For select type
  maxLength?: number;
  required: boolean;
  order: number;
  fontSize: number;
  fontFamily: string;
  fontWeight: 'normal' | 'bold';
  fontStyle: 'normal' | 'italic';
  textColor: string;
  bgColor: string;
}

export interface PhotoConfig {
  id: string;
  label: string;
  description: string;
  order: number;
}

export interface SignatureConfig {
  signatureImage: string;
  signatureWidth: number;
  signatureHeight: number;
  signatureName: string;
  signaturePosition: string;
  fontSize: number;
  fontFamily: string;
  fontWeight: 'normal' | 'bold';
  fontStyle: 'normal' | 'italic';
  textDecoration: 'none' | 'underline';
  alignment: TextAlignment;
}

export interface HeaderConfig {
  logoUrl: string;
  logoWidth: number;
  logoHeight: number;
  title: string;
  titleWidth: number; // percentage
  titleFontSize: number;
  titleFontFamily: string;
  titleFontWeight: 'normal' | 'bold';
  code: string;
  version: string;
  versionDate: string;
  metaFontSize: number;
  metaFontFamily: string;
  alignment: TextAlignment;
}

export interface SectionConfig {
  id: string;
  name: string;
  order: number;
  visible: boolean;
  titleFontSize: number;
  titleFontFamily: string;
  titleFontWeight: 'normal' | 'bold';
  titleColor: string;
  alignment: TextAlignment;
  // Configuración de layout y columnas a nivel de sección
  layout: SectionLayout;
  columns: number; // número de columnas para la tabla
  labelWidth: number; // porcentaje para columnas de etiquetas
  valueWidth: number; // porcentaje para columnas de valores
  tableWidth: number; // porcentaje del ancho de la tabla respecto al contenedor
  fields: ReportField[];
}

export interface ReportTemplateConfig {
  id: string;
  name: string;
  header: HeaderConfig;
  sections: SectionConfig[];
  photoPanel: {
    visible: boolean;
    title: string;
    photos: PhotoConfig[];
    columns: number;
    photoHeight: number;
    alignment: TextAlignment;
  };
  signature: SignatureConfig;
}

export const defaultMaintenanceTemplate: ReportTemplateConfig = {
  id: 'maintenance',
  name: 'Informe de Mantenimiento de Equipos y Otros',
  header: {
    logoUrl: '/lovable-uploads/0ad48902-f38c-4c48-8a2b-8ab374774068.png',
    logoWidth: 80,
    logoHeight: 60,
    title: 'INFORME DE MANTENIMIENTO DE EQUIPOS\nY OTROS',
    titleWidth: 60,
    titleFontSize: 14,
    titleFontFamily: 'Arial',
    titleFontWeight: 'bold',
    code: 'L-TI-FOR-005',
    version: '1.0',
    versionDate: '20/04/2023',
    metaFontSize: 11,
    metaFontFamily: 'Arial',
    alignment: 'center',
  },
  sections: [
    {
      id: 'general',
      name: '1. Datos Generales',
      order: 0,
      visible: true,
      titleFontSize: 12,
      titleFontFamily: 'Arial',
      titleFontWeight: 'bold',
      titleColor: '#000000',
      alignment: 'left',
      layout: 'horizontal',
      columns: 2,
      labelWidth: 35,
      valueWidth: 65,
      tableWidth: 100,
      fields: [
        { id: 'fechaInforme', label: 'Fecha del Informe', type: 'date', required: true, order: 0, fontSize: 11, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#f9fafb' },
        { id: 'nombreUsuario', label: 'Nombre del Usuario', type: 'text', placeholder: 'Ej: Maciel Apaza', required: true, order: 1, fontSize: 11, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#f9fafb' },
        { id: 'areaUsuario', label: 'Área del Usuario', type: 'text', placeholder: 'Ej: SSOMA', required: true, order: 2, fontSize: 11, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#f9fafb' },
        { id: 'codigoEquipo', label: 'Código del Equipo', type: 'text', placeholder: 'Ej: LA-LAP-015', required: true, order: 3, fontSize: 11, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#f9fafb' },
        { id: 'nombreEquipo', label: 'Nombre del Equipo', type: 'text', placeholder: 'Ej: Laptop', required: true, order: 4, fontSize: 11, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#f9fafb' },
        { id: 'nroOrdenMantenimiento', label: 'Nro. Orden de Mantenimiento', type: 'text', placeholder: 'Ej: 035', required: false, order: 5, fontSize: 11, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#f9fafb' },
        { id: 'tipoMantenimiento', label: 'Tipo de Mantenimiento', type: 'select', options: ['Preventivo – Interno', 'Preventivo – Externo', 'Correctivo – Interno', 'Correctivo – Externo'], required: true, order: 6, fontSize: 11, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#f9fafb' },
      ],
    },
    {
      id: 'historial',
      name: '2. Historial del Servicio',
      order: 1,
      visible: true,
      titleFontSize: 12,
      titleFontFamily: 'Arial',
      titleFontWeight: 'bold',
      titleColor: '#000000',
      alignment: 'left',
      layout: 'vertical',
      columns: 1,
      labelWidth: 100,
      valueWidth: 100,
      tableWidth: 100,
      fields: [
        { id: 'tituloInforme', label: 'JJ. Título del Informe', type: 'textarea', placeholder: 'Ej: Mantenimiento Preventivo Programado...', required: true, order: 0, fontSize: 11, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#f9fafb' },
        { id: 'reporteFalla', label: 'KK. Reporte de la Falla', type: 'textarea', placeholder: 'Ej: Mantenimiento Preventivo Programado', required: false, order: 1, fontSize: 11, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#f9fafb' },
        { id: 'evaluacionAnalisis', label: 'LL. Evaluación y Análisis', type: 'textarea', placeholder: 'Ej: No Aplica', required: false, order: 2, fontSize: 11, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#f9fafb' },
        { id: 'causaRaiz', label: 'MM. Causa Raíz de la Falla', type: 'textarea', placeholder: 'Ej: No Aplica', required: false, order: 3, fontSize: 11, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#f9fafb' },
        { id: 'conclusionesRecomendaciones', label: 'NN. Conclusiones / Recomendaciones', type: 'textarea', placeholder: 'Ej: Renovar la pasta térmica periódicamente...', required: false, order: 4, fontSize: 11, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#f9fafb' },
      ],
    },
  ],
  photoPanel: {
    visible: true,
    title: '3. Panel Fotográfico (Fotos, descripción)',
    photos: [
      { id: '1', label: 'Foto 1', description: 'Descripción de la foto 1', order: 0 },
      { id: '2', label: 'Foto 2', description: 'Descripción de la foto 2', order: 1 },
      { id: '3', label: 'Foto 3', description: 'Descripción de la foto 3', order: 2 },
      { id: '4', label: 'Foto 4', description: 'Descripción de la foto 4', order: 3 },
      { id: '5', label: 'Foto 5', description: 'Descripción de la foto 5', order: 4 },
      { id: '6', label: 'Foto 6', description: 'Descripción de la foto 6', order: 5 },
    ],
    columns: 2,
    photoHeight: 180,
    alignment: 'center',
  },
  signature: {
    signatureImage: '',
    signatureWidth: 150,
    signatureHeight: 60,
    signatureName: 'Ronald Meza Lazo',
    signaturePosition: 'Supervisor de TI',
    fontSize: 12,
    fontFamily: 'Arial',
    fontWeight: 'bold',
    fontStyle: 'normal',
    textDecoration: 'none',
    alignment: 'center',
  },
};

export const fontFamilies = [
  'Arial',
  'Times New Roman',
  'Helvetica',
  'Georgia',
  'Verdana',
  'Courier New',
  'Trebuchet MS',
  'Tahoma',
];

export const fontSizes = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24];
