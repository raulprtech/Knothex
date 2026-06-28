import {
  BibEntry,
  CitationUse,
  ManuscriptSection,
  ReportIssue,
  CitationStats,
  LeakageRisk
} from "../types";

export function checkCitationIntegrity(
  citations: CitationUse[],
  bibEntries: BibEntry[],
  language: string = "en"
): { issues: ReportIssue[]; stats: CitationStats } {
  const issues: ReportIssue[] = [];
  const bibKeys = new Set(bibEntries.map((e) => e.key));
  const usedKeys = new Set(citations.map((c) => c.key));

  if (bibEntries.length === 0 && citations.length > 0) {
    issues.push({
      id: `missing_bib_file`,
      severity: "warning",
      category: "citation",
      message: language === 'es'
        ? "Se detectaron citas en el texto pero no se proporcionaron datos estructurados de bibliografía (.bib). No se pudo verificar la integridad de cada referencia."
        : "Citations detected in text but no structured bibliography (.bib) data provided. Could not verify individual reference integrity.",
      recommendation: language === 'es'
        ? "Sube un archivo .bib separado o asegúrate de que el documento final tenga una sección de referencias clara."
        : "Upload a separate .bib file or ensure the final document has a clear references section.",
    });
  } else {
    citations.forEach((cite) => {
      if (!bibKeys.has(cite.key)) {
        issues.push({
          id: `cite_missing_${cite.key}_${Math.random().toString(36).substring(7)}`,
          severity: "warning",
          category: "citation",
          message: language === 'es' 
            ? `Cita '${cite.key}' usada en el texto pero falta en la bibliografía estructurada.`
            : `Citation '${cite.key}' used in text but missing from structured bibliography.`,
          evidence: cite.surroundingText,
          sectionId: cite.sectionId,
          recommendation: language === 'es'
            ? "Agrega la referencia faltante a tu archivo .bib."
            : "Add the missing reference to your .bib file.",
        });
      }
    });

    bibEntries.forEach((entry) => {
      if (!usedKeys.has(entry.key)) {
        issues.push({
          id: `bib_unused_${entry.key}`,
          severity: "info",
          category: "citation",
          message: language === 'es'
            ? `La referencia '${entry.key}' nunca se cita en el texto.`
            : `Reference '${entry.key}' is never cited in the text.`,
          recommendation: language === 'es'
            ? "Elimina las referencias no utilizadas para limpiar la bibliografía."
            : "Remove unused references to clean up the bibliography.",
        });
      }

      if (!entry.year) {
        issues.push({
          id: `bib_noyear_${entry.key}`,
          severity: "info",
          category: "citation",
          message: language === 'es'
            ? `A la referencia '${entry.key}' le falta el año.`
            : `Reference '${entry.key}' is missing a year.`,
        });
      }
    });
  }

  return {
    issues,
    stats: {
      totalUses: citations.length,
      uniqueKeysInText: usedKeys.size,
      entriesInBib: bibEntries.length,
    },
  };
}

export function checkLeakageRisk(sections: ManuscriptSection[], language: string = "en"): ReportIssue[] {
  const issues: ReportIssue[] = [];
  
  const leakageKeywords = [
    "imputation", "normalization", "standardization", "feature selection",
    "train/test split", "cross-validation", "held-out", "external validation",
    "patient-level split", "preprocessing", "data leakage", "temporal leakage",
    "survival", "baseline", "post-treatment", "follow-up",
    // Spanish
    "imputación", "normalización", "estandarización", "selección de variables",
    "separación entrenamiento/prueba", "validación cruzada", "conjunto apartado",
    "validación externa", "separación por paciente", "preprocesamiento",
    "fuga de datos", "leakage temporal", "supervivencia", "línea base",
    "postratamiento", "seguimiento"
  ];

  sections.forEach((section) => {
    const lowerContent = section.content.toLowerCase();
    
    // Check for risky combinations
    const hasFeatureSelection = lowerContent.includes("feature selection") || lowerContent.includes("selección de variables") || lowerContent.includes("selección de características");
    const hasValidation = lowerContent.includes("cross-validation") || lowerContent.includes("split") || lowerContent.includes("validación cruzada") || lowerContent.includes("separación") || lowerContent.includes("división");
    
    if (hasFeatureSelection && !hasValidation) {
      issues.push({
        id: `leakage_fs_${section.id}`,
        severity: "warning",
        category: "leakage",
        message: language === 'es' 
          ? "Mención de 'feature selection' (selección de características) sin límites claros de separación de datos."
          : "Mention of 'feature selection' without clear bounds of data splitting.",
        sectionId: section.id,
        recommendation: language === 'es'
          ? "Asegúrate de que la selección de características se realice estrictamente en el conjunto de entrenamiento para evitar fugas de datos."
          : "Ensure feature selection is performed strictly on the training set to avoid data leakage.",
      });
    }

    const hasImputation = lowerContent.includes("imputation") || lowerContent.includes("imputación");
    const hasFitOnTrain = lowerContent.includes("fit on train") || lowerContent.includes("ajustado en entrenamiento") || lowerContent.includes("sólo en entrenamiento");

    if (hasImputation && !hasFitOnTrain) {
      issues.push({
        id: `leakage_imp_${section.id}`,
        severity: "info",
        category: "leakage",
        message: language === 'es'
          ? "Se encontró mención de 'imputación'. No está claro si se ajustó solo en los datos de entrenamiento."
          : "Mention of 'imputation' found. Unclear if fitted only on training data.",
        sectionId: section.id,
        recommendation: language === 'es'
          ? "Indica explícitamente que los modelos de imputación se ajustaron solo a los datos de entrenamiento y se aplicaron a los datos de prueba."
          : "Explicitly state that imputation models were fit only on training data and applied to test data.",
      });
    }
  });

  return issues;
}

export function checkOverclaiming(sections: ManuscriptSection[], language: string = "en"): ReportIssue[] {
  const issues: ReportIssue[] = [];
  
  const overclaimingRegex = /(proves|guarantees|solves universally|outperforms all|state-of-the-art|SOTA|demuestra ser|garantiza|resuelve universalmente|supera a todos|estado del arte|vanguardia)/gi;
  
  sections.forEach((section) => {
    let match;
    while ((match = overclaimingRegex.exec(section.content)) !== null) {
      const start = Math.max(0, match.index - 50);
      const end = Math.min(section.content.length, match.index + 50);
      const evidence = section.content.substring(start, end);
      
      issues.push({
        id: `overclaim_${section.id}_${match.index}`,
        severity: "warning",
        category: "overclaiming",
        message: language === 'es'
          ? `Lenguaje potencialmente inflado detectado: '${match[1]}'.`
          : `Potentially inflated language detected: '${match[1]}'.`,
        evidence: `"...${evidence.trim().replace(/\n/g, ' ')}..."`,
        sectionId: section.id,
        recommendation: language === 'es'
          ? "Considera usar un lenguaje más prudente (ej., 'sugiere', 'demuestra mejora', 'competitivo con')."
          : "Consider using more prudent language (e.g., 'suggests', 'demonstrates improvement', 'competitive with').",
      });
    }
  });
  
  return issues;
}

export function checkFairComparison(sections: ManuscriptSection[], language: string = "en"): ReportIssue[] {
  const issues: ReportIssue[] = [];
  
  const compRegex = /(outperforms|better than|superior to|compared with|supera|mejor que|superior a|comparado con)/gi;
  const rigorRegex = /(confidence interval|standard deviation|p-value|statistical significance|intervalo de confianza|desviación estándar|valor p|valor-p|significancia estadística)/gi;
  
  sections.forEach((section) => {
    if (compRegex.test(section.content) && !rigorRegex.test(section.content)) {
      issues.push({
        id: `fair_comp_${section.id}`,
        severity: "warning",
        category: "fair_comparison",
        message: language === 'es'
          ? "Comparaciones hechas sin mención de rigor estadístico (ej., intervalos de confianza, valores p)."
          : "Comparisons made without mention of statistical rigor (e.g., confidence intervals, p-values).",
        sectionId: section.id,
        recommendation: language === 'es'
          ? "Incluye pruebas de significancia estadística o métricas de varianza cuando compares con líneas base."
          : "Include statistical significance tests or variance metrics when comparing against baselines.",
      });
    }
  });
  
  return issues;
}
