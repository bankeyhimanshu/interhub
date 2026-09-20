import {
  StudentAcademics,
  Internship,
  SkillScore,
  InternshipSkillRequirement,
  SkillMatchBreakdownItem,
  MatchEvaluationResult,
  InternshipFeedback,
} from '../types';

/**
 * Pure function: checkEligibility(studentAcademics, internship)
 * Validates hard filters:
 * 1. Institutional verification requirement
 * 2. Permitted discipline/branch list
 * 3. Minimum study year
 * 4. Minimum cumulative GPA requirement
 */
export function checkEligibility(
  studentAcademics: StudentAcademics | null | undefined,
  internship: Internship
): { eligible: boolean; failedReasons: string[] } {
  const failedReasons: string[] = [];

  if (!studentAcademics) {
    return {
      eligible: false,
      failedReasons: ['Academic profile not yet created or enrolled.'],
    };
  }

  // 1. Hard filter: Verification status
  if (internship.requiresVerification && studentAcademics.verificationStatus !== 'VERIFIED') {
    failedReasons.push('This internship requires verified academic credentials from your college guardian.');
  }

  // 2. Hard filter: Discipline/branch
  if (internship.allowedBranches && internship.allowedBranches.length > 0) {
    const studentBranchNorm = (studentAcademics.branch || '').toLowerCase().trim();
    const isAllowed = internship.allowedBranches.some(
      (b) => b.toLowerCase().trim() === studentBranchNorm
    );
    if (!isAllowed) {
      failedReasons.push(
        `Branch "${studentAcademics.branch}" is not in the allowed disciplines (${internship.allowedBranches.join(', ')}).`
      );
    }
  }

  // 3. Hard filter: Minimum Year
  if (internship.minimumYear && studentAcademics.year < internship.minimumYear) {
    failedReasons.push(
      `Requires minimum Year ${internship.minimumYear} (you are currently in Year ${studentAcademics.year}).`
    );
  }

  // 4. Hard filter: Minimum CGPA
  if (internship.minimumCgpa) {
    const cgpa = studentAcademics.scoreValue || 0;
    if (cgpa < internship.minimumCgpa) {
      failedReasons.push(
        `Requires minimum CGPA of ${internship.minimumCgpa.toFixed(1)} (your verified CGPA is ${cgpa.toFixed(1)}).`
      );
    }
  }

  return {
    eligible: failedReasons.length === 0,
    failedReasons,
  };
}

/**
 * Pure function: scoreMatch(studentScores, internshipSkills, pastFeedback)
 * Computes weighted skill score and per-skill breakdown string.
 * Adds capped feedback bonus (up to 5 pts) if student scored >= 4.0 in past host feedback on required skills.
 */
export function scoreMatch(
  studentScores: SkillScore[],
  internshipSkills: InternshipSkillRequirement[],
  pastFeedback: InternshipFeedback[] = []
): {
  matchScore: number;
  passedCutoff: boolean;
  breakdown: SkillMatchBreakdownItem[];
  feedbackBonusTotal: number;
} {
  if (!internshipSkills || internshipSkills.length === 0) {
    return {
      matchScore: 0,
      passedCutoff: false,
      breakdown: [],
      feedbackBonusTotal: 0,
    };
  }

  const totalWeight = internshipSkills.reduce((sum, s) => sum + (s.weight || 1), 0);
  let baseScoreSum = 0;
  const breakdown: SkillMatchBreakdownItem[] = [];
  let feedbackBonusTotal = 0;

  internshipSkills.forEach((req) => {
    const matchedScore = studentScores.find((sc) => sc.skillId === req.skillId);
    const weight = req.weight || 1;
    const isAssessed = !!matchedScore;
    const scoreVal = matchedScore ? matchedScore.score : undefined;
    const meetsReq = isAssessed ? (scoreVal! >= req.minimumLevel) : false;

    // Check past company feedback on this skill
    let companyBonus = 0;
    pastFeedback.forEach((fb) => {
      const skillObs = fb.skillRatings?.find((so) => so.skillId === req.skillId);
      if (skillObs && skillObs.rating >= 4.0) {
        // Bonus calculation: up to 2.5 pts per high-rated skill, capped across all at 5
        const bonusContribution = Math.min(2.5, (skillObs.rating - 3.5) * 2.0);
        companyBonus = Math.max(companyBonus, bonusContribution);
      }
    });

    if (feedbackBonusTotal + companyBonus <= 5) {
      feedbackBonusTotal += companyBonus;
    } else {
      feedbackBonusTotal = 5;
    }

    // Weighted score component:
    // If assessed: score / 100 * (weight / totalWeight) * 100
    if (isAssessed) {
      const skillContribution = (Math.min(scoreVal!, 100) / 100) * (weight / totalWeight) * 100;
      baseScoreSum += skillContribution;
    }

    let statusText = '';
    if (isAssessed) {
      statusText = `${req.skillName}: you're at ${scoreVal}, they want ${req.minimumLevel}`;
    } else {
      statusText = `${req.skillName}: not assessed yet, they want ${req.minimumLevel}`;
    }

    breakdown.push({
      skillId: req.skillId,
      skillName: req.skillName,
      studentScore: scoreVal,
      requiredLevel: req.minimumLevel,
      weight: req.weight,
      isRequired: req.isRequired,
      meetsRequirement: meetsReq,
      statusText,
      companyObservedBonus: companyBonus > 0 ? Number(companyBonus.toFixed(1)) : undefined,
    });
  });

  const rawFinal = Math.min(100, Math.round(baseScoreSum + feedbackBonusTotal));
  const passedCutoff = rawFinal >= 40;

  return {
    matchScore: rawFinal,
    passedCutoff,
    breakdown,
    feedbackBonusTotal: Number(feedbackBonusTotal.toFixed(1)),
  };
}

/**
 * Evaluates candidate match for an internship
 */
export function evaluateCandidateMatch(
  studentAcademics: StudentAcademics | null | undefined,
  studentScores: SkillScore[],
  internship: Internship,
  pastFeedback: InternshipFeedback[] = []
): MatchEvaluationResult {
  const eligibility = checkEligibility(studentAcademics, internship);
  const { matchScore, passedCutoff, breakdown, feedbackBonusTotal } = scoreMatch(
    studentScores,
    internship.skills,
    pastFeedback
  );

  return {
    internshipId: internship.id,
    matchScore,
    passedCutoff,
    breakdown,
    feedbackBonusTotal,
    eligibility,
  };
}
