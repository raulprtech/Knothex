import { ReportIssue, ScoreBreakdown } from "../types";

export function calculateScore(issues: ReportIssue[]): { globalScore: number, breakdown: ScoreBreakdown } {
  let breakdown: ScoreBreakdown = {
    citationIntegrity: 20,
    claimSupport: 20,
    methodTransparency: 15,
    leakageRisk: 15,
    overclaimingRisk: 10,
    fairComparison: 10,
    aiPolicy: 5,
    reproducibilityMetadata: 5,
  };

  issues.forEach(issue => {
    const penalty = issue.severity === 'critical' ? 5 : (issue.severity === 'warning' ? 2 : 0.5);
    
    switch (issue.category) {
      case 'citation':
        breakdown.citationIntegrity = Math.max(0, breakdown.citationIntegrity - penalty);
        break;
      case 'claim':
        breakdown.claimSupport = Math.max(0, breakdown.claimSupport - penalty);
        break;
      case 'leakage':
        breakdown.leakageRisk = Math.max(0, breakdown.leakageRisk - penalty);
        break;
      case 'overclaiming':
        breakdown.overclaimingRisk = Math.max(0, breakdown.overclaimingRisk - penalty);
        break;
      case 'fair_comparison':
        breakdown.fairComparison = Math.max(0, breakdown.fairComparison - penalty);
        break;
      case 'crear':
        breakdown.methodTransparency = Math.max(0, breakdown.methodTransparency - penalty);
        break;
    }
  });

  const globalScore = Math.round(
    breakdown.citationIntegrity +
    breakdown.claimSupport +
    breakdown.methodTransparency +
    breakdown.leakageRisk +
    breakdown.overclaimingRisk +
    breakdown.fairComparison +
    breakdown.aiPolicy +
    breakdown.reproducibilityMetadata
  );

  return { globalScore, breakdown };
}
