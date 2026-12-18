/* ==========================================================================
   Accreditation Management Portal - Framework Versioning & Hierarchy Helpers
   ========================================================================== */

(function (global) {
  'use strict';

  var FrameworkManager = {
    getPublishedFrameworks: function (data) {
      return (data.frameworks || []).filter(function (f) { return !f.isCollegeCustom && f.status === 'Active'; });
    },

    getEligibleFrameworks: function (data, institutionType) {
      return (data.frameworks || []).filter(function (f) {
        if (f.isCollegeCustom || f.status !== 'Active') return false;
        var app = f.applicability || ['All'];
        return app.indexOf('All') !== -1 || app.indexOf(institutionType) !== -1;
      });
    },

    cloneFramework: function (sourceFw, newName, newVersion, newYear, actor) {
      var newId = 'FW-V' + newVersion.replace(/[^a-zA-Z0-9]/g, '') + '-' + Date.now().toString().slice(-3);
      var today = new Date().toISOString().slice(0, 10);

      var clonedStandards = (sourceFw.standards || []).map(function (s) {
        return Object.assign({}, s);
      });

      var clonedCriteria = (sourceFw.criteria || [])
        .filter(function (c) { return !c.isSupplementary; })
        .map(function (c, idx) {
          return Object.assign({}, c, {
            id: newId + '-CR-' + (idx + 1),
            frameworkId: newId,
            effectiveFrameworkVersion: newId,
            requiredEvidence: (c.requiredEvidence || []).slice(),
            applicableTypes: (c.applicableTypes || ['All']).slice(),
            subCriteria: (c.subCriteria || []).slice()
          });
        });

      return {
        id: newId,
        name: newName,
        version: newVersion,
        effectiveYear: Number(newYear),
        status: 'Draft',
        applicability: (sourceFw.applicability || ['All']).slice(),
        description: sourceFw.description + ' (Cloned from ' + sourceFw.name + ')',
        standards: clonedStandards,
        criteria: clonedCriteria,
        createdAt: today,
        updatedAt: today,
        history: [
          { date: today, action: 'Cloned from ' + sourceFw.name + ' (' + sourceFw.version + ')', user: actor || 'Super Admin' }
        ]
      };
    },

    buildPreviewHtml: function (fw) {
      if (!fw) return '<p class="text-muted">Framework not found.</p>';
      var officialCriteria = (fw.criteria || []).filter(function (c) { return !c.isSupplementary; });
      var stds = (fw.standards || []).slice().sort(function (a, b) { return a.order - b.order; });

      var html = '<div class="mb-3 p-3 rounded bg-light border">' +
        '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2">' +
        '<div><h5 class="mb-1 text-navy fw-bold">' + fw.name + ' <span class="badge bg-secondary ms-1">v' + fw.version + '</span></h5>' +
        '<p class="mb-0 text-muted small">' + (fw.description || '') + '</p></div>' +
        '<div class="text-end"><span class="badge ' + (fw.status === 'Active' ? 'bg-success' : fw.status === 'Draft' ? 'bg-warning text-dark' : 'bg-secondary') + '">' + fw.status + '</span>' +
        '<div class="small text-muted mt-1">Effective Year: <strong>' + fw.effectiveYear + '</strong> | Applicability: <strong>' + (fw.applicability || ['All']).join(', ') + '</strong></div></div>' +
        '</div></div>';

      stds.forEach(function (std) {
        var crList = officialCriteria.filter(function (c) { return c.standardId === std.id; }).sort(function (a, b) { return a.order - b.order; });
        html += '<div class="card mb-3 border">' +
          '<div class="card-header bg-navy-soft py-2 d-flex justify-content-between align-items-center">' +
          '<span><strong>' + std.code + ': ' + std.name + '</strong></span>' +
          '<span class="badge bg-navy text-white">Weightage: ' + std.weightage + '% (' + crList.length + ' criteria)</span>' +
          '</div><div class="card-body p-0"><div class="table-responsive"><table class="table table-sm mb-0">' +
          '<thead><tr><th>Code</th><th>Criterion</th><th>Required Evidence</th><th>Max</th><th>Weight</th><th>Type</th></tr></thead><tbody>';
        crList.forEach(function (c) {
          html += '<tr>' +
            '<td class="fw-semibold">' + c.code + '</td>' +
            '<td><div class="fw-semibold">' + c.name + '</div><div class="small text-muted">' + c.description + '</div></td>' +
            '<td class="small">' + (c.requiredEvidence || []).join('<br>') + '</td>' +
            '<td>' + c.maxScore + '</td>' +
            '<td>' + c.weightage + '%</td>' +
            '<td>' + (c.mandatory ? '<span class="badge bg-danger-subtle text-danger">Mandatory</span>' : '<span class="badge bg-info-subtle text-info">Optional</span>') + '</td>' +
            '</tr>';
        });
        html += '</tbody></table></div></div></div>';
      });
      return html;
    }
  };

  global.AccredPortal = global.AccredPortal || {};
  global.AccredPortal.FrameworkManager = FrameworkManager;
})(window);
