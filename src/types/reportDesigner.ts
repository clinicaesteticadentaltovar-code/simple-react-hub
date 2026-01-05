// Types for the Report Designer

export type FieldType = 'text' | 'date' | 'number' | 'select' | 'textarea';
export type SectionLayout = 'horizontal' | 'vertical' | 'table'; // horizontal = label | value, vertical = label arriba, value abajo, table = etiquetas como encabezados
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
  tableRows: number; // número de filas para el layout de tabla de datos (solo para layout 'table')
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
      tableRows: 5,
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
      tableRows: 5,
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

export const defaultEquipmentListTemplate: ReportTemplateConfig = {
  id: 'equipment-list',
  name: 'Lista de Equipos de Cómputo y Otros',
  header: {
    logoUrl: '/lovable-uploads/0ad48902-f38c-4c48-8a2b-8ab374774068.png',
    logoWidth: 80,
    logoHeight: 60,
    title: 'LISTA DE EQUIPOS DE CÓMPUTO Y OTROS',
    titleWidth: 60,
    titleFontSize: 14,
    titleFontFamily: 'Arial',
    titleFontWeight: 'bold',
    code: 'L-TI-FOR-002',
    version: '1.1',
    versionDate: '10/10/2024',
    metaFontSize: 11,
    metaFontFamily: 'Arial',
    alignment: 'center',
  },
  sections: [
    {
      id: 'fecha_actualizacion',
      name: 'Fecha de Actualización',
      order: 0,
      visible: true,
      titleFontSize: 11,
      titleFontFamily: 'Arial',
      titleFontWeight: 'bold',
      titleColor: '#000000',
      alignment: 'left',
      layout: 'horizontal',
      columns: 1,
      labelWidth: 25,
      valueWidth: 75,
      tableWidth: 30,
      tableRows: 5,
      fields: [
        { id: 'fechaActualizacion', label: 'Fecha de Actualización', type: 'date', required: true, order: 0, fontSize: 11, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#ffffff' },
      ],
    },
    {
      id: 'descripcion_equipo',
      name: 'Descripción del equipo',
      order: 1,
      visible: true,
      titleFontSize: 11,
      titleFontFamily: 'Arial',
      titleFontWeight: 'bold',
      titleColor: '#ffffff',
      alignment: 'center',
      layout: 'horizontal',
      columns: 5,
      labelWidth: 20,
      valueWidth: 80,
      tableWidth: 100,
      tableRows: 5,
      fields: [
        { id: 'codigo', label: 'Código', type: 'text', placeholder: 'LA-COM-003', required: true, order: 0, fontSize: 10, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#ffffff' },
        { id: 'nombre', label: 'Nombre', type: 'text', placeholder: 'Computadora de Escritorio', required: true, order: 1, fontSize: 10, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#ffffff' },
        { id: 'marca', label: 'Marca', type: 'text', placeholder: 'PC Compatible', required: true, order: 2, fontSize: 10, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#ffffff' },
        { id: 'modelo', label: 'Modelo', type: 'text', placeholder: 'H510MH I5 1040', required: false, order: 3, fontSize: 10, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#ffffff' },
        { id: 'nroSerie', label: 'Nro. Serie', type: 'text', placeholder: 'No Aplica', required: false, order: 4, fontSize: 10, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#ffffff' },
      ],
    },
    {
      id: 'estado_equipo',
      name: 'Estado del equipo',
      order: 2,
      visible: true,
      titleFontSize: 11,
      titleFontFamily: 'Arial',
      titleFontWeight: 'bold',
      titleColor: '#ffffff',
      alignment: 'center',
      layout: 'horizontal',
      columns: 3,
      labelWidth: 33,
      valueWidth: 67,
      tableWidth: 100,
      tableRows: 5,
      fields: [
        { id: 'fechaAlta', label: 'Fecha de alta del equipo', type: 'date', required: true, order: 0, fontSize: 10, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#ffffff' },
        { id: 'fechaBaja', label: 'Fecha de baja del equipo', type: 'date', required: false, order: 1, fontSize: 10, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#ffffff' },
        { id: 'operativo', label: 'Operativo (Si/No)', type: 'select', options: ['Si', 'No'], required: true, order: 2, fontSize: 10, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#ffffff' },
      ],
    },
    {
      id: 'operador_red',
      name: 'Operador de Red',
      order: 3,
      visible: true,
      titleFontSize: 11,
      titleFontFamily: 'Arial',
      titleFontWeight: 'bold',
      titleColor: '#ffffff',
      alignment: 'center',
      layout: 'horizontal',
      columns: 2,
      labelWidth: 50,
      valueWidth: 50,
      tableWidth: 100,
      tableRows: 5,
      fields: [
        { id: 'redLinea', label: 'Red / Línea', type: 'text', placeholder: '977137574', required: false, order: 0, fontSize: 10, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#ffffff' },
        { id: 'tarjetaSim', label: 'Tarjeta SIM', type: 'text', placeholder: '862345000000000', required: false, order: 1, fontSize: 10, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#ffffff' },
      ],
    },
    {
      id: 'observaciones',
      name: 'Observaciones',
      order: 4,
      visible: true,
      titleFontSize: 11,
      titleFontFamily: 'Arial',
      titleFontWeight: 'bold',
      titleColor: '#ffffff',
      alignment: 'center',
      layout: 'horizontal',
      columns: 1,
      labelWidth: 0,
      valueWidth: 100,
      tableWidth: 100,
      tableRows: 5,
      fields: [
        { id: 'observaciones', label: 'Observaciones', type: 'textarea', placeholder: 'Observaciones adicionales...', required: false, order: 0, fontSize: 10, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal', textColor: '#000000', bgColor: '#ffffff' },
      ],
    },
  ],
  photoPanel: {
    visible: false,
    title: 'Panel Fotográfico',
    photos: [],
    columns: 2,
    photoHeight: 180,
    alignment: 'center',
  },
  signature: {
    signatureImage: '',
    signatureWidth: 150,
    signatureHeight: 60,
    signatureName: '',
    signaturePosition: '',
    fontSize: 12,
    fontFamily: 'Arial',
    fontWeight: 'normal',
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
