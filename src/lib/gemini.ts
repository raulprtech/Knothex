import { DetectedClaim, ManuscriptSection } from "../types";

export async function detectClaims(text: string, sections: ManuscriptSection[], outputLanguage?: string): Promise<DetectedClaim[]> {
  // Only send Abstract, Intro, Methods, Results, Discussion, Conclusion to save tokens
  const relevantKeywords = ['abstract', 'introduction', 'method', 'result', 'discussion', 'conclusion', 'resumen', 'introducción', 'introduccion', 'método', 'metodo', 'resultado', 'discusión', 'discusion', 'conclusión', 'conclusion'];
  let relevantSections = sections.filter(s => 
    relevantKeywords.some(kw => s.title.toLowerCase().includes(kw))
  );

  // If no sections were identified (e.g. raw text from PDF), use all sections
  if (relevantSections.length === 0) {
    relevantSections = sections;
  }

  // Fallback to all sections if none matched
  const sectionsToSend = relevantSections.length > 0 ? relevantSections : sections.slice(0, 5);

  const response = await fetch('/api/analyze-claims', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      manuscriptText: text,
      outputLanguage,
      sections: sectionsToSend.map(s => ({
        id: s.id,
        title: s.title,
        content: s.content.substring(0, 2000) // Truncate very long sections
      }))
    })
  });

  if (!response.ok) {
    throw new Error('Failed to analyze claims via API');
  }

  const data = await response.json();
  return data.claims as DetectedClaim[];
}
