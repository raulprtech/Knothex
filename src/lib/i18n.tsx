import React, { createContext, useContext, useState, ReactNode } from 'react';

type SupportedLanguage = 'en' | 'es';

type Dictionary = {
  [key in SupportedLanguage]: Record<string, string>;
};

const dictionaries: Dictionary = {
  en: {
    analyzer: "Analyzer",
    slides: "Slides",
    charts: "Charts",
    about: "About",
    tagline: "Academic utilitarian tools.",
    language: "Language",
    english: "English",
    spanish: "Spanish",
    // Landing
    landingTitle: "Knothex Sentinel",
    landingSubtitle: "PageSpeed for Papers.",
    landingDesc: "Pre-submission integrity checks for citations, claims, methods, leakage risk, overclaiming, and AI policy.",
    analyzeBtn: "Analyze Manuscript",
    analyzing: "Analyzing...",
    manuscriptPlaceholder: "Paste your abstract, introduction, or full paper text here...",
    // Charts
    chartsTitle: "Knothex Charts",
    chartsSubtitle: "Paste a raw CSV. We'll suggest the most academically appropriate visualization and render it instantly.",
    csvPlaceholder: "year,model_a_accuracy,model_b_accuracy\n2021,85.4,82.1\n2022,88.2,85.0\n...",
    additionalContext: "Additional Context",
    optional: "(Optional)",
    uploadFile: "Upload File",
    contextPlaceholder: "E.g., This data shows the progression of our model's accuracy over epochs. Make sure the title reflects our new findings.",
    generateChartBtn: "Generate Chart",
    generating: "Generating...",
    cannotDetermineAxes: "Cannot determine axes for chart.",
    debugInfo: "Debug info - Data keys found:",
    aiRecommendation: "AI Recommendation",
    usageAdvice: "Usage Advice",
    type: "Type",
    color: "Color",
    downloadPng: "Download PNG",
    barChart: "Bar Chart",
    lineChart: "Line Chart",
    scatterPlot: "Scatter Plot",
    outputLanguage: "Output Language (Content)",
    // Slides
    slidesTitle: "Knothex Slides",
    slidesSubtitle: "Paste your manuscript to automatically draft a structured presentation deck.",
    generateSlidesBtn: "Draft Presentation",
    slideTone: "Presentation Tone",
    toneAcademic: "Academic (Conference)",
    toneTechnical: "Technical (Lab Meeting)",
    toneExecutive: "Executive (High-Level)",
    toneTeaching: "Teaching (Tutorial)",
    audienceLabel: "Target Audience",
    durationLabel: "Duration (Minutes)",
    speakerNotes: "Speaker Notes:",
    visualSuggestion: "Visual Suggestion:",
    // About
    aboutTitle: "About Knothex Sentinel",
    visionTitle: "Vision",
    visionText: "Knothex Sentinel is a web tool aimed at auditing the integrity of a scientific manuscript before it is submitted. It is not an AI paper writer. Instead, it acts as a deterministic and AI-assisted reviewer to detect potential methodological risks, unsupported claims, and missing references before peer review.",
    claimSupportTitle: "Claim Support Check",
    claimSupportText: "Detects strong claims (e.g., \"state-of-the-art\", \"proves\") and verifies if they have appropriate citation or methodological backing nearby.",
    citationIntegrityTitle: "Citation Integrity",
    citationIntegrityText: "Cross-references in-text citations with BibTeX entries to find unused references, missing citations, or incomplete metadata.",
    leakageRiskTitle: "Leakage Risk Detection",
    leakageRiskText: "Scans for methodological keywords in ML papers (e.g., \"feature selection\", \"imputation\") to warn about potential data leakage between train/test splits.",
    fairComparisonTitle: "Fair Comparison Check",
    fairComparisonText: "Flags comparisons (\"outperforms\") that lack mentions of statistical rigor or variance metrics.",
    disclaimer: "Disclaimer: This is an MVP and does not guarantee peer-review acceptance or absolute absence of errors.",
    // Report
    noReportData: "No report data found.",
    goBack: "Go back to analyzer",
    newAnalysis: "New Analysis",
    exportMarkdown: "Export Markdown",
    reportTitle: "Manuscript Integrity Report",
    globalScore: "Global Score",
    scoreBreakdown: "Score Breakdown",
    scoreTooltip: "The global score is the sum of points earned in each category (max 100). Critical issues deduct 5 points from their category, warnings 2 points, and suggestions 0.5 points.",
    citationStats: "Citation Statistics",
    citationsFound: "Citations Found",
    uniqueRefs: "Unique Refs",
    bibEntries: "Bib Entries",
    criticalIssues: "Critical Issues",
    warnings: "Warnings",
    suggestions: "Suggestions",
    looksGood: "Looks Good!",
    looksGoodDesc: "No critical integrity issues or warnings were detected in this manuscript.",
    // Breakdown
    citationIntegrity: "Citation Integrity",
    claimSupport: "Claim Support",
    methodTransparency: "Method Transparency",
    leakageRisk: "Leakage Risk",
    overclaimingRisk: "Overclaiming Risk",
    fairComparison: "Fair Comparison",
    aiPolicy: "AI Policy",
    reproducibilityMetadata: "Reproducibility Metadata",
  },
  es: {
    analyzer: "Analizador",
    slides: "Presentaciones",
    charts: "Gráficos",
    about: "Acerca de",
    tagline: "Herramientas utilitarias académicas.",
    language: "Idioma",
    english: "Inglés",
    spanish: "Español",
    // Landing
    landingTitle: "Centinela Knothex",
    landingSubtitle: "PageSpeed para artículos científicos.",
    landingDesc: "Verificaciones de integridad previas al envío para citas, afirmaciones, métodos, riesgo de fuga de datos, exageraciones y políticas de IA.",
    analyzeBtn: "Analizar Manuscrito",
    analyzing: "Analizando...",
    manuscriptPlaceholder: "Pega tu resumen, introducción o el texto completo del artículo aquí...",
    // Charts
    chartsTitle: "Gráficos Knothex",
    chartsSubtitle: "Pega un CSV sin formato. Sugeriremos la visualización más apropiada a nivel académico y la renderizaremos instantáneamente.",
    csvPlaceholder: "año,modelo_a_exactitud,modelo_b_exactitud\n2021,85.4,82.1\n2022,88.2,85.0\n...",
    additionalContext: "Contexto Adicional",
    optional: "(Opcional)",
    uploadFile: "Subir Archivo",
    contextPlaceholder: "Ej., Estos datos muestran la progresión de la exactitud de nuestro modelo a través de las épocas. Asegúrate de que el título refleje nuestros nuevos hallazgos.",
    generateChartBtn: "Generar Gráfico",
    generating: "Generando...",
    cannotDetermineAxes: "No se pueden determinar los ejes para el gráfico.",
    debugInfo: "Información de depuración - Claves de datos encontradas:",
    aiRecommendation: "Recomendación de IA",
    usageAdvice: "Consejo de Uso",
    type: "Tipo",
    color: "Color",
    downloadPng: "Descargar PNG",
    barChart: "Gráfico de Barras",
    lineChart: "Gráfico de Líneas",
    scatterPlot: "Gráfico de Dispersión",
    outputLanguage: "Idioma de Salida (Contenido)",
    // Slides
    slidesTitle: "Presentaciones Knothex",
    slidesSubtitle: "Pega tu manuscrito para redactar automáticamente una presentación estructurada.",
    generateSlidesBtn: "Redactar Presentación",
    slideTone: "Tono de la Presentación",
    toneAcademic: "Académico (Conferencia)",
    toneTechnical: "Técnico (Reunión de Laboratorio)",
    toneExecutive: "Ejecutivo (Alto Nivel)",
    toneTeaching: "Enseñanza (Tutorial)",
    audienceLabel: "Audiencia Objetivo",
    durationLabel: "Duración (Minutos)",
    speakerNotes: "Notas del Orador:",
    visualSuggestion: "Sugerencia Visual:",
    // About
    aboutTitle: "Acerca de Centinela Knothex",
    visionTitle: "Visión",
    visionText: "Knothex Sentinel es una herramienta web destinada a auditar la integridad de un manuscrito científico antes de ser enviado. No es un escritor de artículos por IA. En su lugar, actúa como un revisor determinista asistido por IA para detectar posibles riesgos metodológicos, afirmaciones sin respaldo y referencias faltantes antes de la revisión por pares.",
    claimSupportTitle: "Revisión de Respaldo de Afirmaciones",
    claimSupportText: "Detecta afirmaciones fuertes (ej., \"estado del arte\", \"demuestra\") y verifica si tienen el respaldo de citas o metodológico adecuado cerca.",
    citationIntegrityTitle: "Integridad de Citas",
    citationIntegrityText: "Cruza las citas en el texto con las entradas BibTeX para encontrar referencias no utilizadas, citas faltantes o metadatos incompletos.",
    leakageRiskTitle: "Detección de Riesgo de Fuga de Datos",
    leakageRiskText: "Busca palabras clave metodológicas en artículos de ML (ej., \"selección de características\", \"imputación\") para advertir sobre posibles fugas de datos entre divisiones de entrenamiento/prueba.",
    fairComparisonTitle: "Revisión de Comparación Justa",
    fairComparisonText: "Señala comparaciones (\"supera a\") que carecen de menciones a rigor estadístico o métricas de varianza.",
    disclaimer: "Aviso: Este es un MVP y no garantiza la aceptación en la revisión por pares ni la ausencia absoluta de errores.",
    // Report
    noReportData: "No se encontraron datos del reporte.",
    goBack: "Volver al analizador",
    newAnalysis: "Nuevo Análisis",
    exportMarkdown: "Exportar Markdown",
    reportTitle: "Reporte de Integridad del Manuscrito",
    globalScore: "Puntaje Global",
    scoreBreakdown: "Desglose de Puntaje",
    scoreTooltip: "El puntaje global es la suma de los puntos obtenidos en cada categoría (máximo 100). Cada problema crítico resta 5 puntos de su categoría, advertencias 2 puntos y sugerencias 0.5 puntos.",
    citationStats: "Estadísticas de Citas",
    citationsFound: "Citas Encontradas",
    uniqueRefs: "Refs Únicas",
    bibEntries: "Entradas Bib",
    criticalIssues: "Problemas Críticos",
    warnings: "Advertencias",
    suggestions: "Sugerencias",
    looksGood: "¡Se ve bien!",
    looksGoodDesc: "No se detectaron problemas de integridad críticos ni advertencias en este manuscrito.",
    // Breakdown
    citationIntegrity: "Integridad de Citas",
    claimSupport: "Soporte de Afirmaciones",
    methodTransparency: "Transparencia de Métodos",
    leakageRisk: "Riesgo de Fuga",
    overclaimingRisk: "Riesgo de Exageración",
    fairComparison: "Comparación Justa",
    aiPolicy: "Política de IA",
    reproducibilityMetadata: "Metadatos de Reproducibilidad",
  }
};

type LanguageContextType = {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: (key: string) => string;
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<SupportedLanguage>('en');

  const t = (key: string) => {
    return dictionaries[language][key] || dictionaries['en'][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
