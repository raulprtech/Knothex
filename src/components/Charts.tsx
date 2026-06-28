import React, { useState, useRef } from "react";
import { LineChart, BarChart, Loader2, Code, AlertTriangle, Download, Info, Settings } from "lucide-react";
import Papa from "papaparse";
import { toPng } from "html-to-image";
import {
  BarChart as RechartsBar,
  Bar,
  LineChart as RechartsLine,
  Line,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";
import { ChartSpec } from "../types";
import { useLanguage } from "../lib/i18n";

export default function Charts() {
  const [inputText, setInputText] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [chartSpec, setChartSpec] = useState<ChartSpec | null>(null);
  const [error, setError] = useState("");
  const [contextText, setContextText] = useState("");
  const [outputLanguage, setOutputLanguage] = useState<"en" | "es">("en");
  const { t } = useLanguage();
  
  // Customization state
  const [chartType, setChartType] = useState<"bar" | "line" | "scatter">("bar");
  const [chartColor, setChartColor] = useState("#4f46e5");

  const chartRef = useRef<HTMLDivElement>(null);

  const handleGenerate = async () => {
    if (!inputText.trim()) {
      setError("Please provide some tabular data (CSV).");
      return;
    }
    setError("");
    setIsGenerating(true);
    setChartSpec(null);

    try {
      // Parse CSV
      const parsed = Papa.parse(inputText.trim(), {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        transformHeader: (header) => header.trim(),
      });

      if (parsed.data.length === 0) {
        throw new Error("Failed to parse CSV data or no data found. Please check the format.");
      }

      const headers = parsed.meta.fields || [];

      // Call API
      const response = await fetch('/api/suggest-chart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          headers,
          data: parsed.data,
          contextText: contextText.trim(),
          outputLanguage
        })
      });

      if (!response.ok) {
        throw new Error("Failed to suggest chart configuration");
      }

      const resData = await response.json();
      const spec: ChartSpec = {
        id: `chart_${Date.now()}`,
        ...resData.suggestion,
        data: parsed.data
      };

      setChartSpec(spec);
      setChartType(spec.chartType || "bar");
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleContextUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => setContextText((prev) => prev + "\n" + (event.target?.result as string));
      reader.readAsText(file);
    }
  };

  const handleDownload = () => {
    if (!chartRef.current) return;
    try {
      const svgElement = chartRef.current.querySelector('svg');
      if (!svgElement) {
        throw new Error("No SVG found to download");
      }
      
      const xml = new XMLSerializer().serializeToString(svgElement);
      const svg64 = btoa(unescape(encodeURIComponent(xml)));
      const image64 = 'data:image/svg+xml;base64,' + svg64;

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = svgElement.clientWidth || 800;
        canvas.height = svgElement.clientHeight || 400;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0);
          
          const pngUrl = canvas.toDataURL('image/png');
          const a = document.createElement('a');
          a.href = pngUrl;
          a.download = `${chartSpec?.title?.replace(/\s+/g, '_').toLowerCase() || 'chart'}.png`;
          a.click();
        }
      };
      img.src = image64;
    } catch (err) {
      console.error("Failed to download chart", err);
    }
  };

  const renderChart = () => {
    if (!chartSpec || chartSpec.data.length === 0) return null;

    const { xKey, yKey, data } = chartSpec;

    // Ensure keys exist in data
    const dataKeys = Object.keys(data[0] || {});
    
    let actualXKey = xKey;
    if (!actualXKey || !dataKeys.includes(actualXKey)) {
      actualXKey = dataKeys[0];
    }
    
    let actualYKey = yKey;
    if (!actualYKey || !dataKeys.includes(actualYKey)) {
      const numericKey = dataKeys.find(k => typeof data[0][k] === 'number' && k !== actualXKey);
      actualYKey = numericKey || dataKeys[1] || dataKeys[0];
    }

    if (!actualXKey || !actualYKey) {
       return (
         <div className="text-amber-600 bg-amber-50 p-4 rounded-lg text-sm">
           <p className="font-semibold">{t("cannotDetermineAxes")}</p>
           <p>{t("debugInfo")} {dataKeys.join(", ")}</p>
           <pre className="mt-2 text-xs opacity-70">{JSON.stringify(data[0], null, 2)}</pre>
         </div>
       );
    }

    const parseNumber = (val: any) => {
      if (typeof val === 'number') return val;
      if (typeof val === 'string') {
        const cleaned = val.replace(/[^0-9.-]+/g, "");
        const parsed = parseFloat(cleaned);
        return isNaN(parsed) ? 0 : parsed;
      }
      return 0;
    };

    const sanitizedData = data.map(row => ({
      ...row,
      [actualYKey]: parseNumber(row[actualYKey])
    }));

    if (chartType === "line") {
      return (
        <div style={{ width: '100%', height: 400 }}>
          <ResponsiveContainer width="100%" height="100%">
            <RechartsLine data={sanitizedData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis dataKey={actualXKey} stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
              <Legend wrapperStyle={{ paddingTop: '20px' }} />
              <Line type="monotone" dataKey={actualYKey} stroke={chartColor} strokeWidth={2} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
            </RechartsLine>
          </ResponsiveContainer>
        </div>
      );
    }

    if (chartType === "scatter") {
      return (
        <div style={{ width: '100%', height: 400 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey={actualXKey} stroke="#64748b" fontSize={12} />
              <YAxis dataKey={actualYKey} type="number" name={actualYKey} stroke="#64748b" fontSize={12} />
              <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0' }} />
              <Legend wrapperStyle={{ paddingTop: '20px' }} />
              <Scatter name={chartSpec.title} data={sanitizedData} fill={chartColor} />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      );
    }

    // Default to bar chart
    return (
      <div style={{ width: '100%', height: 400 }}>
        <ResponsiveContainer width="100%" height="100%">
          <RechartsBar data={sanitizedData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
            <XAxis dataKey={actualXKey} stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
            <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0' }} />
            <Legend wrapperStyle={{ paddingTop: '20px' }} />
            <Bar dataKey={actualYKey} fill={chartColor} radius={[4, 4, 0, 0]} />
          </RechartsBar>
        </ResponsiveContainer>
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 mb-4">
          {t("chartsTitle")}
        </h1>
        <p className="text-lg text-slate-600">
          {t("chartsSubtitle")}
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
            Data (CSV format)
          </label>
          <textarea
            className="w-full h-48 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-mono text-sm resize-y whitespace-pre"
            placeholder={t("csvPlaceholder")}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-slate-700">
              {t("additionalContext")} <span className="text-slate-400 font-normal">{t("optional")}</span>
            </label>
            <label className="cursor-pointer text-xs text-indigo-600 hover:text-indigo-700 hover:underline">
              {t("uploadFile")}
              <input type="file" className="hidden" accept=".txt,.md" onChange={handleContextUpload} />
            </label>
          </div>
          <textarea
            className="w-full h-24 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-mono text-sm resize-y"
            placeholder={t("contextPlaceholder")}
            value={contextText}
            onChange={(e) => setContextText(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            {t("outputLanguage")}
          </label>
          <select
            value={outputLanguage}
            onChange={(e) => setOutputLanguage(e.target.value as "en" | "es")}
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-sm"
          >
            <option value="en">{t("english")}</option>
            <option value="es">{t("spanish")}</option>
          </select>
        </div>

        <button
          onClick={handleGenerate}
          disabled={isGenerating || !inputText.trim()}
          className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-xl font-medium flex items-center justify-center gap-2 transition-colors shadow-sm"
        >
          {isGenerating ? (
            <><Loader2 className="w-5 h-5 animate-spin" /> {t("generating")}</>
          ) : (
            <><LineChart className="w-5 h-5" /> {t("generateChartBtn")}</>
          )}
        </button>
      </div>

      {chartSpec && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {chartSpec.recommendationReason && (
              <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-5">
                <h3 className="text-sm font-medium text-indigo-900 mb-2 flex items-center gap-2">
                  <Info className="w-4 h-4" /> {t("aiRecommendation")}
                </h3>
                <p className="text-sm text-indigo-800 leading-relaxed">
                  {chartSpec.recommendationReason}
                </p>
              </div>
            )}
            
            {chartSpec.generalAdvice && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
                <h3 className="text-sm font-medium text-slate-800 mb-2 flex items-center gap-2">
                  <Code className="w-4 h-4" /> {t("usageAdvice")}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {chartSpec.generalAdvice}
                </p>
              </div>
            )}
          </div>

          {chartSpec.warnings && chartSpec.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 flex gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-amber-800">Chart Warnings</p>
                <ul className="text-sm text-amber-700 list-disc pl-4">
                  {chartSpec.warnings.map((w, i) => <li key={i}>{w}</li>)}
                </ul>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Settings className="w-4 h-4 text-slate-500" />
                <span className="text-sm font-medium text-slate-700">{t("type")}</span>
                <select
                  value={chartType}
                  onChange={(e) => setChartType(e.target.value as any)}
                  className="px-2 py-1 bg-white border border-slate-200 rounded text-sm outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="bar">{t("barChart")}</option>
                  <option value="line">{t("lineChart")}</option>
                  <option value="scatter">{t("scatterPlot")}</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-slate-700">{t("color")}</span>
                <input
                  type="color"
                  value={chartColor}
                  onChange={(e) => setChartColor(e.target.value)}
                  className="w-8 h-8 rounded border-0 bg-transparent cursor-pointer"
                />
              </div>
            </div>
            <button
              onClick={handleDownload}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-sm font-medium transition-colors"
            >
              <Download className="w-4 h-4" />
              {t("downloadPng")}
            </button>
          </div>

          <div className="text-center space-y-2">
            <h2 className="text-2xl font-semibold text-slate-900">{chartSpec.title}</h2>
          </div>

          <div ref={chartRef} className="pt-8 pb-4 border border-slate-100 rounded-xl bg-white shadow-sm">
             {renderChart()}
             {chartSpec.caption && (
               <div className="text-center px-8 pt-4">
                  <p className="text-sm text-slate-600 leading-relaxed max-w-2xl mx-auto">
                    <strong className="text-slate-900">Figure 1.</strong> {chartSpec.caption}
                  </p>
               </div>
             )}
          </div>
        </div>
      )}
    </div>
  );
}
