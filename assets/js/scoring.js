/* ==========================================================================
   Accreditation Management Portal - Reusable Scoring Engine
   (Illustrative prototype scoring calculations; excludes supplementary criteria)
   ========================================================================== */

(function (global) {
  'use strict';

  var ScoringEngine = {
    /**
     * Computes official scores for a given institution, academic year, and framework.
     * Supplementary institution criteria (isSupplementary === true) are tracked separately
     * and NEVER included in official ACBSP standard or overall accreditation scores.
     */
    computeInstitutionScores: function (data, institutionId, academicYear, frameworkId) {
      var fw = (data.frameworks || []).find(function (f) { return f.id === frameworkId; });
      if (!fw) return null;

      var standards = (fw.standards || []).slice().sort(function (a, b) { return a.order - b.order; });
      var allCriteria = fw.criteria || [];
      var officialCriteria = allCriteria.filter(function (c) { return !c.isSupplementary; });
      var supplementaryCriteria = allCriteria.filter(function (c) {
        return c.isSupplementary && (!c.institutionId || c.institutionId === institutionId);
      });

      var responses = data.responses || {};

      function getResp(criterionId) {
        return responses[institutionId + '::' + academicYear + '::' + criterionId] || null;
      }

      var standardBreakdown = standards.map(function (std) {
        var stdCriteria = officialCriteria.filter(function (c) { return c.standardId === std.id; });
        var totalWeight = stdCriteria.reduce(function (acc, c) { return acc + (Number(c.weightage) || 0); }, 0);

        var selfWeighted = 0, selfWeightDenom = 0;
        var aiWeighted = 0, aiWeightDenom = 0;
        var revWeighted = 0, revWeightDenom = 0;
        var panelWeighted = 0, panelWeightDenom = 0;
        var completedCount = 0;

        var criteriaScores = stdCriteria.map(function (c) {
          var r = getResp(c.id);
          var w = totalWeight > 0 ? (Number(c.weightage) || 0) : 1;
          var max = Number(c.maxScore) || 100;

          var selfPct = (r && r.selfScore !== null && r.selfScore !== undefined && r.selfScore !== '')
            ? (Number(r.selfScore) / max) * 100 : null;
          var aiPct = (r && r.aiEvaluation && r.aiEvaluation.overallScore !== null)
            ? Number(r.aiEvaluation.overallScore) : null;
          var revPct = (r && r.reviewerScore !== null && r.reviewerScore !== undefined && r.reviewerScore !== '')
            ? (Number(r.reviewerScore) / max) * 100 : null;
          var panelPct = (r && r.panelScore !== null && r.panelScore !== undefined && r.panelScore !== '')
            ? (Number(r.panelScore) / max) * 100 : null;

          if (r && r.status === 'Completed') completedCount++;

          if (selfPct !== null) { selfWeighted += selfPct * w; selfWeightDenom += w; }
          if (aiPct !== null) { aiWeighted += aiPct * w; aiWeightDenom += w; }
          if (revPct !== null) { revWeighted += revPct * w; revWeightDenom += w; }
          if (panelPct !== null) { panelWeighted += panelPct * w; panelWeightDenom += w; }

          return {
            criterionId: c.id,
            code: c.code,
            name: c.name,
            weightage: c.weightage,
            mandatory: c.mandatory,
            status: r ? r.status : 'Pending',
            selfScore: selfPct !== null ? Number(selfPct.toFixed(1)) : null,
            aiScore: aiPct !== null ? Number(aiPct.toFixed(1)) : null,
            reviewerScore: revPct !== null ? Number(revPct.toFixed(1)) : null,
            panelScore: panelPct !== null ? Number(panelPct.toFixed(1)) : null
          };
        });

        var stdSelf = selfWeightDenom > 0 ? Number((selfWeighted / selfWeightDenom).toFixed(1)) : null;
        var stdAi = aiWeightDenom > 0 ? Number((aiWeighted / aiWeightDenom).toFixed(1)) : null;
        var stdRev = revWeightDenom > 0 ? Number((revWeighted / revWeightDenom).toFixed(1)) : null;
        var stdPanel = panelWeightDenom > 0 ? Number((panelWeighted / panelWeightDenom).toFixed(1)) : null;

        return {
          standardId: std.id,
          code: std.code,
          name: std.name,
          weightage: Number(std.weightage) || 0,
          totalCriteria: stdCriteria.length,
          completedCriteria: completedCount,
          selfScore: stdSelf,
          aiScore: stdAi,
          reviewerScore: stdRev,
          panelScore: stdPanel,
          criteria: criteriaScores
        };
      });

      function aggregateOverall(field) {
        var weightedSum = 0;
        var weightDenom = 0;
        standardBreakdown.forEach(function (s) {
          if (s[field] !== null) {
            weightedSum += s[field] * s.weightage;
            weightDenom += s.weightage;
          }
        });
        return weightDenom > 0 ? Number((weightedSum / weightDenom).toFixed(1)) : 0;
      }

      var totalOfficial = officialCriteria.length;
      var completedOfficial = standardBreakdown.reduce(function (acc, s) { return acc + s.completedCriteria; }, 0);

      var supplementaryScores = supplementaryCriteria.map(function (c) {
        var r = getResp(c.id);
        return {
          criterionId: c.id,
          code: c.code,
          name: c.name,
          status: r ? r.status : 'Pending',
          selfScore: r && r.selfScore !== null ? Number(r.selfScore) : null,
          aiScore: r && r.aiEvaluation ? Number(r.aiEvaluation.overallScore) : null
        };
      });

      return {
        frameworkId: fw.id,
        frameworkName: fw.name,
        totalStandards: standards.length,
        totalOfficialCriteria: totalOfficial,
        completedOfficialCriteria: completedOfficial,
        pendingOfficialCriteria: Math.max(0, totalOfficial - completedOfficial),
        overallSelfScore: aggregateOverall('selfScore'),
        overallAiScore: aggregateOverall('aiScore'),
        overallReviewerScore: aggregateOverall('reviewerScore'),
        overallPanelScore: aggregateOverall('panelScore'),
        standards: standardBreakdown,
        supplementary: supplementaryScores
      };
    },

    validateStandardWeights: function (standards) {
      var sum = (standards || []).reduce(function (acc, s) { return acc + (Number(s.weightage) || 0); }, 0);
      return { valid: Math.abs(sum - 100) < 0.01, sum: Number(sum.toFixed(2)) };
    }
  };

  global.AccredPortal = global.AccredPortal || {};
  global.AccredPortal.ScoringEngine = ScoringEngine;
  global.AccredPortal.Scoring = ScoringEngine;
})(window);
