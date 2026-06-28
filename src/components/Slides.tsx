import { useState } from "react";
import { Presentation, Loader2, Copy, Download } from "lucide-react";
import { SlideDeckDraft, SlideTone } from "../types";
import { useLanguage } from "../lib/i18n";

export default function Slides() {
  const [inputText, setInputText] = useState("");
  const [tone, setTone] = useState<SlideTone>("academic");
  const [audience, setAudience] = useState("general");
  const [duration, setDuration] = useState(10);
  const [outputLanguage, setOutputLanguage] = useState<"en" | "es">("en");
  const [isGenerating, setIsGenerating] = useState(false);
  const [deck, setDeck] = useState<SlideDeckDraft | null>(null);
  const [error, setError] = useState("");
  const { t } = useLanguage();

  const handleGenerate = async () => {
    if (!inputText.trim()) {
      setError("Please provide some text to generate slides from.");
      return;
    }
    setError("");
    setIsGenerating(true);
    setDeck(null);

    try {
      const response = await fetch('/api/generate-slides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: inputText.substring(0, 10000), // Limit input
          tone,
          audience,
          durationMinutes: duration,
          outputLanguage
        })
      });

      if (!response.ok) {
        throw new Error("Failed to generate slides");
      }

      const data = await response.json();
      setDeck(data.deck);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsGenerating(false);
    }
  };

  const getMarkdown = () => {
    if (!deck) return "";
    let md = "---\nmarp: true\ntheme: default\n---\n\n";
    md += "# " + deck.title + "\n\n";
    
    deck.slides.forEach((slide) => {
      md += "---\n\n";
      md += "## " + slide.title + "\n\n";
      if (slide.subtitle) md += "### " + slide.subtitle + "\n\n";
      slide.bullets.forEach(b => md += "- " + b + "\n");
      if (slide.visualSuggestion) md += "\n> **Visual Suggestion:** " + slide.visualSuggestion + "\n";
      if (slide.speakerNotes) {
        md += "\n<!--\nSpeaker Notes:\n" + slide.speakerNotes + "\n-->\n";
      }
      md += "\n";
    });
    return md;
  };

  const handleCopyMarkdown = () => {
    navigator.clipboard.writeText(getMarkdown());
  };

  const handleDownloadMarkdown = () => {
    const blob = new Blob([getMarkdown()], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "presentation.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 mb-4">
          {t("slidesTitle")}
        </h1>
        <p className="text-lg text-slate-600">
          {t("slidesSubtitle")}
        </p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 space-y-6">
        {error && (
          <div className="p-4 bg-red-50 text-red-700 rounded-lg text-sm border border-red-100">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Source Text (Manuscript, report, or outline)
          </label>
          <textarea
            className="w-full h-48 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-mono text-sm resize-y"
            placeholder={t("manuscriptPlaceholder")}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="grid grid-cols-2 gap-6 md:col-span-2">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">{t("slideTone")}</label>
              <select
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                value={tone}
                onChange={(e) => setTone(e.target.value as SlideTone)}
              >
                <option value="academic">{t("toneAcademic")}</option>
                <option value="technical">{t("toneTechnical")}</option>
                <option value="executive">{t("toneExecutive")}</option>
                <option value="teaching">{t("toneTeaching")}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">{t("audienceLabel")}</label>
              <select
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
              >
                <option value="general">General</option>
                <option value="conference">Conference</option>
                <option value="class">Class / Students</option>
                <option value="advisor_meeting">Advisor Meeting</option>
                <option value="grant">Grant Committee</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">{t("durationLabel")}</label>
              <input
                type="number"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                value={duration}
                onChange={(e) => setDuration(parseInt(e.target.value) || 10)}
                min={1}
                max={120}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                {t("outputLanguage")}
              </label>
              <select
                value={outputLanguage}
                onChange={(e) => setOutputLanguage(e.target.value as "en" | "es")}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="en">{t("english")}</option>
                <option value="es">{t("spanish")}</option>
              </select>
            </div>
          </div>
        </div>

        <button
          onClick={handleGenerate}
          disabled={isGenerating || !inputText.trim()}
          className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-xl font-medium flex items-center justify-center gap-2 transition-colors shadow-sm"
        >
          {isGenerating ? (
            <><Loader2 className="w-5 h-5 animate-spin" /> {t("generating")}</>
          ) : (
            <><Presentation className="w-5 h-5" /> {t("generateSlidesBtn")}</>
          )}
        </button>
      </div>

      {deck && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center justify-between border-b border-slate-100 pb-6">
            <div>
              <h2 className="text-2xl font-semibold text-slate-900">{deck.title}</h2>
              <p className="text-slate-500 text-sm mt-1">
                {deck.slides.length} slides • {deck.durationMinutes} mins • {deck.audience} audience
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleCopyMarkdown}
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors border border-slate-200"
                title="Copy Markdown (Marp compatible)"
              >
                <Copy className="w-5 h-5" />
              </button>
              <button
                onClick={handleDownloadMarkdown}
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors border border-slate-200"
                title="Download Markdown"
              >
                <Download className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="grid gap-6">
            {deck.slides.map((slide, idx) => (
              <div key={slide.id || idx} className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                <div className="bg-slate-50 px-5 py-3 border-b border-slate-200 flex justify-between items-center">
                  <span className="text-sm font-medium text-slate-500">Slide {idx + 1}</span>
                  <span className="text-xs uppercase tracking-wider font-semibold text-indigo-600 bg-indigo-50 px-2 py-1 rounded">
                    {slide.slideType}
                  </span>
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <h3 className="text-xl font-semibold text-slate-900">{slide.title}</h3>
                    {slide.subtitle && <p className="text-slate-500 text-sm mt-1">{slide.subtitle}</p>}
                  </div>
                  
                  <ul className="list-disc pl-5 space-y-2 text-slate-700">
                    {slide.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>

                  {slide.visualSuggestion && (
                    <div className="mt-4 p-4 bg-amber-50 text-amber-800 text-sm rounded-lg border border-amber-100">
                      <strong>{t("visualSuggestion")}</strong> {slide.visualSuggestion}
                    </div>
                  )}

                  {slide.speakerNotes && (
                    <div className="mt-4 pt-4 border-t border-slate-100">
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">{t("speakerNotes")}</p>
                      <p className="text-sm text-slate-600 italic">"{slide.speakerNotes}"</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
