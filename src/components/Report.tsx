import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ManuscriptIntegrityReport, ReportIssue } from "../types";
import { ArrowLeft, AlertTriangle, AlertCircle, Info, CheckCircle2, Download, HelpCircle } from "lucide-react";
import { cn } from "../lib/utils";
import { useLanguage } from "../lib/i18n";

export default function Report() {
  const location = useLocation();
  const navigate = useNavigate();
  const report = location.state?.report as ManuscriptIntegrityReport;
  const { t } = useLanguage();

  if (!report) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-500 mb-4">{t("noReportData")}</p>
        <button onClick={() => navigate("/")} className="text-indigo-600 hover:underline">
          {t("goBack")}
        </button>
      </div>
    );
  }

  const exportMarkdown = () => {
    let md = `# ${t("reportTitle")}\n\n`;
    md += `**${t("globalScore")}:** ${report.globalScore}/100\n\n`;
    md += `## ${t("scoreBreakdown")}\n`;
    Object.entries(report.breakdown).forEach(([key, val]) => {
      md += `- **${key}**: ${val}\n`;
    });
    md += `\n## ${t("criticalIssues")}\n`;
    report.criticalIssues.forEach(i => md += `- ${i.message}\n`);
    md += `\n## ${t("warnings")}\n`;
    report.warnings.forEach(i => md += `- ${i.message}\n`);
    
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "integrity-report.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return "text-emerald-600";
    if (score >= 70) return "text-amber-500";
    return "text-red-600";
  };

  const IssueCard: React.FC<{ issue: ReportIssue }> = ({ issue }) => (
    <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
      <div className="flex items-start gap-3">
        {issue.severity === "critical" && <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />}
        {issue.severity === "warning" && <AlertTriangle className="w-5 h-5 text-amber-500 mt-0.5 shrink-0" />}
        {issue.severity === "info" && <Info className="w-5 h-5 text-blue-500 mt-0.5 shrink-0" />}
        
        <div className="space-y-2">
          <p className="font-medium text-slate-900">{issue.message}</p>
          {issue.evidence && (
            <div className="bg-slate-50 p-3 rounded-md text-sm font-mono text-slate-600 border border-slate-100">
               {issue.evidence}
            </div>
          )}
          {issue.recommendation && (
            <p className="text-sm text-slate-600 bg-indigo-50 p-3 rounded-md border border-indigo-100">
              <span className="font-medium text-indigo-900">Recommendation:</span> {issue.recommendation}
            </p>
          )}
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded capitalize">{issue.category.replace('_', ' ')}</span>
            {issue.sectionId && <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded">Section: {issue.sectionId}</span>}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <button onClick={() => navigate("/")} className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>{t("newAnalysis")}</span>
        </button>
        <button onClick={exportMarkdown} className="inline-flex items-center gap-2 text-sm px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors shadow-sm">
          <Download className="w-4 h-4" />
          <span>{t("exportMarkdown")}</span>
        </button>
      </div>

      <header className="bg-white border border-slate-200 rounded-2xl p-8 flex items-center justify-between shadow-sm">
        <div>
          <h1 className="text-3xl font-semibold text-slate-900">{t("reportTitle")}</h1>
          <p className="text-slate-500 mt-2">{report.summary}</p>
        </div>
        <div className="text-center">
          <div className={cn("text-5xl font-bold tracking-tight mb-1", getScoreColor(report.globalScore))}>
            {report.globalScore}
          </div>
          <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">{t("globalScore")}</div>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-lg font-medium text-slate-900">{t("scoreBreakdown")}</h2>
            <div className="relative group flex items-center">
              <HelpCircle className="w-4 h-4 text-slate-400 hover:text-slate-600 cursor-help" />
              <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-64 p-3 bg-slate-900 text-white text-xs rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10 text-center shadow-lg pointer-events-none">
                {t("scoreTooltip")}
                <div className="absolute left-1/2 -translate-x-1/2 top-full border-4 border-transparent border-t-slate-900"></div>
              </div>
            </div>
          </div>
          <div className="space-y-3 text-sm">
            {Object.entries(report.breakdown).map(([key, value]) => {
              const maxValues: Record<string, number> = {
                citationIntegrity: 20,
                claimSupport: 20,
                methodTransparency: 15,
                leakageRisk: 15,
                overclaimingRisk: 10,
                fairComparison: 10,
                aiPolicy: 5,
                reproducibilityMetadata: 5,
              };
              return (
                <div key={key} className="flex justify-between items-center">
                  <span className="text-slate-600 capitalize">{t(key)}</span>
                  <span className="font-medium text-slate-900">{value} / {maxValues[key]} pts</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-medium text-slate-900 mb-4">{t("citationStats")}</h2>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="p-4 bg-slate-50 rounded-xl">
              <div className="text-2xl font-semibold text-slate-900 mb-1">{report.citationStats.totalUses}</div>
              <div className="text-xs text-slate-500">{t("citationsFound")}</div>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl">
              <div className="text-2xl font-semibold text-slate-900 mb-1">{report.citationStats.uniqueKeysInText}</div>
              <div className="text-xs text-slate-500">{t("uniqueRefs")}</div>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl">
              <div className="text-2xl font-semibold text-slate-900 mb-1">{report.citationStats.entriesInBib}</div>
              <div className="text-xs text-slate-500">{t("bibEntries")}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-8">
        {report.criticalIssues.length > 0 && (
          <section>
            <h3 className="flex items-center gap-2 text-xl font-semibold text-slate-900 mb-4">
              <AlertCircle className="text-red-500" />
              {t("criticalIssues")} ({report.criticalIssues.length})
            </h3>
            <div className="space-y-4">
              {report.criticalIssues.map(issue => <IssueCard key={issue.id} issue={issue} />)}
            </div>
          </section>
        )}

        {report.warnings.length > 0 && (
          <section>
            <h3 className="flex items-center gap-2 text-xl font-semibold text-slate-900 mb-4">
              <AlertTriangle className="text-amber-500" />
              {t("warnings")} ({report.warnings.length})
            </h3>
            <div className="space-y-4">
              {report.warnings.map(issue => <IssueCard key={issue.id} issue={issue} />)}
            </div>
          </section>
        )}

        {report.suggestions.length > 0 && (
          <section>
            <h3 className="flex items-center gap-2 text-xl font-semibold text-slate-900 mb-4">
              <Info className="text-blue-500" />
              {t("suggestions")} ({report.suggestions.length})
            </h3>
            <div className="space-y-4">
              {report.suggestions.map(issue => <IssueCard key={issue.id} issue={issue} />)}
            </div>
          </section>
        )}

        {report.criticalIssues.length === 0 && report.warnings.length === 0 && (
          <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-8 text-center text-emerald-800 flex flex-col items-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mb-4" />
            <h3 className="text-xl font-semibold mb-2">{t("looksGood")}</h3>
            <p>{t("looksGoodDesc")}</p>
          </div>
        )}
      </div>
    </div>
  );
}
