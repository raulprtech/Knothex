import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { UploadCloud, FileText, Loader2 } from "lucide-react";
import { parseManuscript, parseCitations, parseBibTeX, extractReferencesFromText } from "../lib/parsers";
import { checkCitationIntegrity, checkLeakageRisk, checkOverclaiming, checkFairComparison } from "../lib/analyzers";
import { detectClaims } from "../lib/gemini";
import { calculateScore } from "../lib/scoring";
import { ManuscriptIntegrityReport, ReportIssue } from "../types";
import { useLanguage } from "../lib/i18n";

export default function Landing() {
  const [manuscriptText, setManuscriptText] = useState("");
  const [bibText, setBibText] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { t, language } = useLanguage();

  const handleManuscriptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const isPdfOrDocx = file.name.toLowerCase().endsWith('.pdf') || file.name.toLowerCase().endsWith('.docx');
      
      if (isPdfOrDocx) {
        setIsAnalyzing(true);
        setError("");
        try {
          const formData = new FormData();
          formData.append("file", file);
          const response = await fetch("/api/extract-text", {
            method: "POST",
            body: formData,
          });
          const data = await response.json();
          if (!response.ok) throw new Error(data.error || "Failed to extract text");
          setManuscriptText(data.text);
        } catch (err: any) {
          setError(err.message || "Error parsing document");
        } finally {
          setIsAnalyzing(false);
        }
      } else {
        const reader = new FileReader();
        reader.onload = (event) => setManuscriptText(event.target?.result as string);
        reader.readAsText(file);
      }
    }
  };

  const handleBibUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => setBibText(event.target?.result as string);
      reader.readAsText(file);
    }
  };

  const handleAnalyze = async () => {
    if (!manuscriptText.trim()) {
      setError("Please provide a manuscript to analyze.");
      return;
    }
    setError("");
    setIsAnalyzing(true);

    try {
      // 1. Parsing
      const sections = parseManuscript(manuscriptText);
      const citations = parseCitations(sections);
      const bibEntries = parseBibTeX(bibText);
      
      const textReferences = extractReferencesFromText(manuscriptText);
      
      // Combine bib entries and text references, avoiding duplicates by key
      const allReferences = [...bibEntries];
      const existingKeys = new Set(allReferences.map(r => r.key));
      
      for (const ref of textReferences) {
        if (!existingKeys.has(ref.key)) {
          allReferences.push(ref);
          existingKeys.add(ref.key);
        }
      }

      // 2. Deterministic Checks
      const integrity = checkCitationIntegrity(citations, allReferences, language);
      const citationIssues = integrity.issues;
      const citationStats = integrity.stats;
      
      const leakageIssues = checkLeakageRisk(sections, language);
      const overclaimIssues = checkOverclaiming(sections, language);
      const fairCompIssues = checkFairComparison(sections, language);

      let allIssues: ReportIssue[] = [
        ...citationIssues,
        ...leakageIssues,
        ...overclaimIssues,
        ...fairCompIssues,
      ];

      // 3. LLM Checks
      let detectedClaims = [];
      try {
        detectedClaims = await detectClaims(manuscriptText, sections, language);
        
        // Add claim issues based on LLM output
        detectedClaims.forEach(claim => {
          if (claim.risk === 'high' || claim.risk === 'medium') {
            allIssues.push({
              id: claim.id,
              severity: claim.risk === 'high' ? 'critical' : 'warning',
              category: 'claim',
              message: claim.reason,
              evidence: `"${claim.text}"`,
              sectionId: claim.sectionId,
            });
          }
        });
      } catch (e) {
        console.error("LLM claim detection failed:", e);
        // Continue without LLM claims rather than failing completely
      }

      // 4. Scoring
      const { globalScore, breakdown } = calculateScore(allIssues);

      const report: ManuscriptIntegrityReport = {
        globalScore,
        breakdown,
        summary: language === 'es' ? "Análisis automatizado completado. Por favor, revisa los riesgos resaltados." : "Automated analysis completed. Please review the highlighted risks.",
        criticalIssues: allIssues.filter(i => i.severity === 'critical'),
        warnings: allIssues.filter(i => i.severity === 'warning'),
        suggestions: allIssues.filter(i => i.severity === 'info'),
        detectedClaims,
        citationStats,
      };

      navigate("/report", { state: { report } });

    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred during analysis.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="text-center mb-10">
        <h1 className="text-4xl font-semibold tracking-tight text-slate-900 mb-4">
          {t("landingTitle")}
        </h1>
        <p className="text-lg text-slate-600">
          {t("landingSubtitle")} {t("landingDesc")}
        </p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-lg text-sm border border-red-100">
            {error}
          </div>
        )}

        <div className="space-y-8">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Manuscript Content (.tex, .md, .txt, .pdf, .docx)
            </label>
            <textarea
              className="w-full h-48 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all font-mono text-sm resize-y"
              placeholder={t("manuscriptPlaceholder")}
              value={manuscriptText}
              onChange={(e) => setManuscriptText(e.target.value)}
            />
            <div className="mt-3 flex items-center gap-4">
              <span className="text-sm text-slate-500">OR</span>
              <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm transition-colors">
                <UploadCloud className="w-4 h-4" />
                <span>{t("uploadFile")}</span>
                <input type="file" className="hidden" accept=".tex,.md,.txt,.pdf,.docx" onChange={handleManuscriptUpload} />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Bibliography (.bib) <span className="text-slate-400 font-normal">{t("optional")}</span>
            </label>
            <textarea
              className="w-full h-24 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all font-mono text-sm resize-y"
              placeholder="Paste BibTeX content..."
              value={bibText}
              onChange={(e) => setBibText(e.target.value)}
            />
            <div className="mt-3 flex items-center gap-4">
              <span className="text-sm text-slate-500">OR</span>
              <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm transition-colors">
                <UploadCloud className="w-4 h-4" />
                <span>Upload BibTeX</span>
                <input type="file" className="hidden" accept=".bib" onChange={handleBibUpload} />
              </label>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-100">
          <button
            onClick={handleAnalyze}
            disabled={isAnalyzing || !manuscriptText.trim()}
            className="w-full py-4 px-6 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-xl font-medium text-lg flex items-center justify-center gap-3 transition-all shadow-sm"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>{t("analyzing")}</span>
              </>
            ) : (
              <>
                <FileText className="w-5 h-5" />
                <span>{t("analyzeBtn")}</span>
              </>
            )}
          </button>
          <p className="text-center text-xs text-slate-400 mt-4">
            {t("disclaimer")}
          </p>
        </div>
      </div>
    </div>
  );
}
