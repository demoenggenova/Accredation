/* ==========================================================================
   Accreditation Management Portal - Simulated AI Evaluation Engine
   NOTE: Rule-based frontend simulation only; no external AI API is called.
   ========================================================================== */

(function (global) {
  'use strict';

  var AISimulation = {
    evaluateCriterion: function (data, criterion, responseText, linkedDocs) {
      var cfg = (data && data.aiConfig) || {
        weights: { responseRelevance: 30, evidenceAvailability: 25, documentationQuality: 25, compliance: 20 },
        minResponseWords: 25,
        passThreshold: 75
      };

      var text = (responseText || '').trim();
      var words = text ? text.split(/\s+/).filter(Boolean) : [];
      var wordCount = words.length;

      // Keyword relevance against criterion name, description, and guidelines
      var referenceText = ((criterion.name || '') + ' ' + (criterion.description || '') + ' ' + (criterion.guidelines || '')).toLowerCase();
      var refTokens = referenceText.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 4; });
      var uniqueTokens = Array.from(new Set(refTokens));
      var lowerResp = text.toLowerCase();
      var matchedKeywords = uniqueTokens.filter(function (tok) { return lowerResp.indexOf(tok) !== -1; });

      var keywordRatio = uniqueTokens.length > 0 ? (matchedKeywords.length / Math.min(uniqueTokens.length, 10)) : 0.5;
      var lengthFactor = Math.min(1, wordCount / Math.max(20, cfg.minResponseWords || 25));

      var responseRelevance = wordCount === 0
        ? 0
        : Math.min(96, Math.round(48 + lengthFactor * 26 + Math.min(1, keywordRatio) * 22));

      // Evidence Availability
      var requiredList = criterion.requiredEvidence || [];
      var docs = linkedDocs || [];
      var missingEvidence = [];
      requiredList.forEach(function (reqName) {
        var reqBase = reqName.toLowerCase().replace(/\.[a-z0-9]+$/, '');
        var found = docs.some(function (d) {
          var dn = (d.name || '').toLowerCase();
          return dn.indexOf(reqBase.split(' ')[0]) !== -1 || dn.indexOf(reqBase) !== -1;
        });
        if (!found && docs.length < requiredList.length) {
          missingEvidence.push(reqName);
        }
      });

      var evidenceRatio = requiredList.length > 0
        ? Math.min(1, docs.length / requiredList.length)
        : (docs.length > 0 ? 1 : 0.4);
      var evidenceAvailability = docs.length === 0
        ? (wordCount > 0 ? 35 : 0)
        : Math.min(95, Math.round(52 + evidenceRatio * 40));

      // Documentation Quality
      var approvedDocs = docs.filter(function (d) { return d.status === 'Approved'; }).length;
      var describedDocs = docs.filter(function (d) { return (d.description || '').length > 15; }).length;
      var documentationQuality = docs.length === 0
        ? (wordCount > 0 ? 40 : 0)
        : Math.min(95, Math.round(60 + (approvedDocs / docs.length) * 22 + (describedDocs / docs.length) * 13));

      // Compliance score
      var hasQuantMetrics = /\d+%|\d+\s*(year|faculty|student|program|ratio|score|survey|audit)/i.test(text);
      var compliance = wordCount === 0
        ? 0
        : Math.min(95, Math.round((responseRelevance * 0.55) + (evidenceAvailability * 0.30) + (hasQuantMetrics ? 14 : 4)));

      var w = cfg.weights;
      var wSum = (Number(w.responseRelevance) + Number(w.evidenceAvailability) + Number(w.documentationQuality) + Number(w.compliance)) || 100;
      var overallScore = Number((
        (responseRelevance * w.responseRelevance +
         evidenceAvailability * w.evidenceAvailability +
         documentationQuality * w.documentationQuality +
         compliance * w.compliance) / wSum
      ).toFixed(1));

      var strengths = [];
      var weaknesses = [];
      var recommendations = [];

      if (responseRelevance >= 78) {
        strengths.push('Institutional response directly addresses "' + criterion.name + '" governance and quality concepts.');
      } else {
        weaknesses.push('Narrative response is brief (' + wordCount + ' words) or lacks explicit alignment to criterion guidelines.');
        recommendations.push('Expand institutional narrative to at least 40–60 words covering scope, cadence, and accountability.');
      }

      if (hasQuantMetrics) {
        strengths.push('Response incorporates quantitative metrics or measurable cycle indicators.');
      } else {
        weaknesses.push('Missing concrete quantitative metrics (percentages, cohort counts, or benchmark comparisons).');
        recommendations.push('Add measurable KPIs or 3-year trend figures directly into the institutional response.');
      }

      if (docs.length > 0 && missingEvidence.length === 0) {
        strengths.push('Supporting documentation (' + docs.length + ' file' + (docs.length > 1 ? 's' : '') + ') satisfies required evidence mapping.');
      } else if (missingEvidence.length > 0) {
        weaknesses.push('Required evidence artifacts not yet verified: ' + missingEvidence.join(', ') + '.');
        recommendations.push('Upload and map the missing required document(s): ' + missingEvidence.join(', ') + '.');
      } else if (docs.length === 0) {
        weaknesses.push('No supporting evidence documents are mapped to this criterion.');
        recommendations.push('Attach at least one supporting PDF/spreadsheet document from Documentation Management.');
      }

      if (docs.some(function (d) { return d.status === 'Pending Review'; })) {
        recommendations.push('Follow up on Pending Review documents so documentation quality reaches Approved readiness.');
      }

      if (recommendations.length === 0) {
        recommendations.push('Criterion meets simulated readiness threshold (' + cfg.passThreshold + '%). Proceed to peer reviewer verification.');
      }

      var now = new Date();
      var stamp = now.getFullYear() + '-' +
        String(now.getMonth() + 1).padStart(2, '0') + '-' +
        String(now.getDate()).padStart(2, '0') + ' ' +
        String(now.getHours()).padStart(2, '0') + ':' +
        String(now.getMinutes()).padStart(2, '0');

      return {
        overallScore: overallScore,
        parameters: {
          responseRelevance: responseRelevance,
          evidenceAvailability: evidenceAvailability,
          documentationQuality: documentationQuality,
          compliance: compliance
        },
        strengths: strengths,
        weaknesses: weaknesses,
        missingEvidence: missingEvidence,
        recommendations: recommendations,
        evaluatedAt: stamp,
        isSimulated: true
      };
    }
  };

  global.AccredPortal = global.AccredPortal || {};
  global.AccredPortal.AISimulation = AISimulation;
})(window);
