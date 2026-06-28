/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import Landing from './components/Landing';
import Report from './components/Report';
import About from './components/About';
import Slides from './components/Slides';
import Charts from './components/Charts';
import { ShieldAlert, Presentation, LineChart, Globe } from 'lucide-react';
import { cn } from './lib/utils';
import { LanguageProvider, useLanguage } from './lib/i18n';

function NavLinks() {
  const location = useLocation();
  const { t, language, setLanguage } = useLanguage();
  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="flex items-center gap-6">
      <nav className="flex gap-6 text-sm font-medium">
        <Link to="/" className={cn("transition-colors", isActive('/') ? "text-indigo-600" : "text-slate-600 hover:text-indigo-600")}>{t('analyzer')}</Link>
        <Link to="/slides" className={cn("transition-colors flex items-center gap-1", isActive('/slides') ? "text-indigo-600" : "text-slate-600 hover:text-indigo-600")}><Presentation className="w-4 h-4"/> {t('slides')}</Link>
        <Link to="/charts" className={cn("transition-colors flex items-center gap-1", isActive('/charts') ? "text-indigo-600" : "text-slate-600 hover:text-indigo-600")}><LineChart className="w-4 h-4"/> {t('charts')}</Link>
        <Link to="/about" className={cn("transition-colors", isActive('/about') ? "text-indigo-600" : "text-slate-600 hover:text-indigo-600")}>{t('about')}</Link>
      </nav>
      <div className="flex items-center gap-2 pl-4 border-l border-slate-200">
        <Globe className="w-4 h-4 text-slate-400" />
        <select 
          value={language} 
          onChange={(e) => setLanguage(e.target.value as 'en' | 'es')}
          className="bg-transparent text-sm text-slate-600 font-medium outline-none cursor-pointer hover:text-slate-900"
        >
          <option value="en">EN</option>
          <option value="es">ES</option>
        </select>
      </div>
    </div>
  );
}

function AppContent() {
  const { t } = useLanguage();
  return (
    <Router>
      <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
        <header className="bg-white border-b border-slate-200">
          <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2 font-medium text-lg tracking-tight">
              <ShieldAlert className="w-5 h-5 text-indigo-600" />
              <span>Knothex</span>
            </Link>
            <NavLinks />
          </div>
        </header>
        <main className="max-w-5xl mx-auto px-4 py-12">
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/report" element={<Report />} />
            <Route path="/slides" element={<Slides />} />
            <Route path="/charts" element={<Charts />} />
            <Route path="/about" element={<About />} />
          </Routes>
        </main>
        <footer className="mt-20 py-8 border-t border-slate-200 text-center text-sm text-slate-500">
          <p>Knothex &copy; {new Date().getFullYear()}. {t('tagline')}</p>
        </footer>
      </div>
    </Router>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}
