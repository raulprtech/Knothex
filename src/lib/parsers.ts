import { ManuscriptSection, CitationUse, BibEntry } from "../types";

export function parseManuscript(text: string): ManuscriptSection[] {
  const lines = text.split("\n");
  const sections: ManuscriptSection[] = [];
  let currentSection: ManuscriptSection | null = null;
  
  // Basic heuristic for section detection in LaTeX, Markdown, and plain text (ALL CAPS)
  const sectionRegex = /^(?:\\section\*?\{([^}]+)\}|#+\s+(.+)|^([A-Z][A-Z\s]{3,30})$)/i;
  // Note: the `i` flag makes it case-insensitive, which breaks the ALL CAPS check. 
  // Let's use a function to check instead.
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trimEnd();
    
    // Check for LaTeX/Markdown
    let match = line.match(/^(?:\\section\*?\{([^}]+)\}|#+\s+(.+))/);
    let title = "";
    
    if (match) {
      title = (match[1] || match[2]).trim();
    } else if (/^[A-Z][A-Z\s]{3,40}$/.test(line)) {
      // Check for ALL CAPS headings like "INTRODUCTION", "REFERENCES"
      title = line.trim();
    } else if (/^\d+\.\s+[A-Z][a-zA-Z\s]{2,40}$/.test(line)) {
      // Check for numbered headings like "1. Introduction"
      title = line.replace(/^\d+\.\s+/, '').trim();
    }

    if (title) {
      if (currentSection) {
        currentSection.endLine = i;
        sections.push(currentSection);
      }
      currentSection = {
        id: `sec_${sections.length + 1}`,
        title,
        level: 1, // Simplified
        content: line + "\n",
        startLine: i + 1,
      };
    } else {
      if (currentSection) {
        currentSection.content += line + "\n";
      } else {
        // Content before first section (e.g. abstract or frontmatter)
        currentSection = {
          id: `sec_0`,
          title: "Frontmatter",
          level: 1,
          content: line + "\n",
          startLine: 1,
        };
      }
    }
  }

  if (currentSection) {
    currentSection.endLine = lines.length;
    sections.push(currentSection);
  }

  return sections;
}

export function parseCitations(sections: ManuscriptSection[]): CitationUse[] {
  const citations: CitationUse[] = [];
  
  // Regex for LaTeX: \cite{}, \citep{}, \citet{}, etc.
  const latexCiteRegex = /\\(cite|citep|citet|citealp|parencite|textcite)[^{]*\{([^}]+)\}/g;
  
  // Regex for numerical citations: [1], [1, 2], [1-3]
  const numCiteRegex = /\[(\d+(?:[\s,-]+\d+)*)\]/g;
  
  // Regex for simple parenthetical APA style: (Smith et al., 2020)
  const apaCiteRegex = /\(([A-Z][A-Za-z\u00C0-\u017F\s\-]+(?:et al\.?)?(?:,\s*\d{4}))\)/g;

  sections.forEach((section) => {
    // Skip references section to avoid counting the bibliography items as citation uses
    const titleLower = section.title.toLowerCase();
    if (titleLower.includes('reference') || titleLower.includes('referencia') || titleLower.includes('bibliogra')) {
      return;
    }

    let match;
    
    // Check LaTeX citations
    while ((match = latexCiteRegex.exec(section.content)) !== null) {
      const keys = match[2].split(",").map((k) => k.trim());
      addCitations(keys, match[0], match.index, section);
    }
    
    // Check numerical citations
    while ((match = numCiteRegex.exec(section.content)) !== null) {
      const parts = match[1].split(/[\s,]+/);
      const keys: string[] = [];
      parts.forEach(part => {
        if (part.includes('-')) {
          const [start, end] = part.split('-').map(Number);
          if (!isNaN(start) && !isNaN(end) && start < end && end - start < 50) {
            for (let i = start; i <= end; i++) {
              keys.push(i.toString());
            }
          } else {
            keys.push(part); // Fallback
          }
        } else {
          keys.push(part.trim());
        }
      });
      addCitations(keys, match[0], match.index, section);
    }

    // Check APA citations
    while ((match = apaCiteRegex.exec(section.content)) !== null) {
      addCitations([match[1].trim()], match[0], match.index, section);
    }
  });

  function addCitations(keys: string[], raw: string, index: number, section: ManuscriptSection) {
    const start = Math.max(0, index - 100);
    const end = Math.min(section.content.length, index + raw.length + 100);
    const surroundingText = section.content.substring(start, end).replace(/\n/g, " ");

    keys.forEach((key) => {
      if (key) {
        citations.push({
          key,
          raw,
          sectionId: section.id,
          surroundingText,
        });
      }
    });
  }

  return citations;
}

export function parseBibTeX(bibContent: string): BibEntry[] {
  const entries: BibEntry[] = [];
  // Very basic BibTeX parser
  const entryRegex = /@([a-zA-Z]+)\s*\{\s*([^,]+),([^@]*)\}/g;
  
  let match;
  while ((match = entryRegex.exec(bibContent)) !== null) {
    const type = match[1].toLowerCase();
    const key = match[2].trim();
    const rawFields = match[3];
    
    const entry: BibEntry = {
      key,
      type,
      raw: match[0],
    };

    // Extract basic fields
    const fields = ['title', 'author', 'year', 'journal', 'doi', 'url'];
    fields.forEach(field => {
      const fieldRegex = new RegExp(`${field}\\s*=\\s*(?:\{|"|)(.*?)(?:\}|"|,|\\n)`, 'i');
      const fieldMatch = rawFields.match(fieldRegex);
      if (fieldMatch && fieldMatch[1]) {
        // @ts-ignore
        entry[field === 'author' ? 'authors' : field] = fieldMatch[1].trim();
      }
    });

    entries.push(entry);
  }

  return entries;
}

function extractYear(text: string): string {
  const match = text.match(/\b(19\d{2}|20\d{2})\b/);
  return match ? match[1] : undefined;
}

export function extractReferencesFromText(text: string): BibEntry[] {
  const entries: BibEntry[] = [];
  
  const keywords = [
    "\nReferences", "\nREFERENCES", "\nReferencias", "\nREFERENCIAS",
    "\nBibliography", "\nBIBLIOGRAPHY", "\nBibliografía", "\nBIBLIOGRAFÍA",
    "\nReferences\n", "\nREFERENCES\n", "\nReferencias\n", "\nREFERENCIAS\n"
  ];
  
  let refIndex = -1;
  for (const kw of keywords) {
    const idx = text.lastIndexOf(kw);
    if (idx > refIndex) {
      refIndex = idx;
    }
  }

  if (refIndex !== -1) {
    const refText = text.substring(refIndex);
    const lines = refText.split('\n');
    let currentKey = '';
    let currentValue = '';

    const numRefRegex = /^\[(\d+)\]\s*(.*)/;
    const dotRefRegex = /^(\d+)\.\s*(.*)/;

    lines.forEach(line => {
      line = line.trim();
      if (!line || line.length < 3) return;

      let match = numRefRegex.exec(line);
      if (match) {
        if (currentKey) {
          entries.push({ key: currentKey, type: 'article', raw: currentValue, year: extractYear(currentValue) });
        }
        currentKey = match[1];
        currentValue = match[2];
        return;
      }

      match = dotRefRegex.exec(line);
      if (match) {
        if (currentKey) {
          entries.push({ key: currentKey, type: 'article', raw: currentValue, year: extractYear(currentValue) });
        }
        currentKey = match[1];
        currentValue = match[2];
        return;
      }
      
      if (currentKey) {
        currentValue += ' ' + line;
      }
    });

    if (currentKey) {
      entries.push({ key: currentKey, type: 'article', raw: currentValue, year: extractYear(currentValue) });
    }
  }

  return entries;
}
