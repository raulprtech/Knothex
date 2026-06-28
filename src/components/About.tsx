import { ShieldAlert, CheckCircle, Database, Search } from "lucide-react";
import { useLanguage } from "../lib/i18n";

export default function About() {
  const { t } = useLanguage();
  return (
    <div className="max-w-3xl mx-auto space-y-12">
      <div className="text-center space-y-4">
        <div className="inline-flex items-center justify-center p-4 bg-indigo-100 rounded-full mb-4">
          <ShieldAlert className="w-10 h-10 text-indigo-600" />
        </div>
        <h1 className="text-4xl font-semibold tracking-tight text-slate-900">{t("aboutTitle")}</h1>
        <p className="text-xl text-slate-600">{t("landingSubtitle")}</p>
        <p className="text-slate-500 max-w-2xl mx-auto">
          {t("landingDesc")}
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm space-y-8">
        <div>
          <h2 className="text-2xl font-medium text-slate-900 mb-4">{t("visionTitle")}</h2>
          <p className="text-slate-600 leading-relaxed">
            {t("visionText")}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-indigo-600 font-medium">
              <CheckCircle className="w-5 h-5" />
              <span>{t("claimSupportTitle")}</span>
            </div>
            <p className="text-sm text-slate-600">
              {t("claimSupportText")}
            </p>
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-indigo-600 font-medium">
              <Database className="w-5 h-5" />
              <span>{t("citationIntegrityTitle")}</span>
            </div>
            <p className="text-sm text-slate-600">
              {t("citationIntegrityText")}
            </p>
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-indigo-600 font-medium">
              <Search className="w-5 h-5" />
              <span>{t("leakageRiskTitle")}</span>
            </div>
            <p className="text-sm text-slate-600">
              {t("leakageRiskText")}
            </p>
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-indigo-600 font-medium">
              <ShieldAlert className="w-5 h-5" />
              <span>{t("fairComparisonTitle")}</span>
            </div>
            <p className="text-sm text-slate-600">
              {t("fairComparisonText")}
            </p>
          </div>
        </div>
      </div>

      <div className="text-center text-sm text-slate-500">
        <p>{t("disclaimer")}</p>
      </div>
    </div>
  );
}
