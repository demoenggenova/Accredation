/**
 * ACBSP Accreditation Management Portal
 * Enterprise Operations Modules:
 *  - Virtual Inspection & Panel Management (initVirtualInspection)
 *  - Country-Wide Accredited Institutions Dashboard (initNationalDashboard)
 *  - Communication & Broadcast Management (initCommunication)
 *  - Social Media & Accreditation Publicity Dashboard (initSocialMedia)
 *  - College Communications & Recognition View (initCollegeComms)
 */

(function () {
  'use strict';

  var Storage = window.AccredPortal.Storage;
  var App = window.AccredPortal.App;
  var DocMgr = window.AccredPortal.DocumentManager || window.AccredPortal.Documents;

  var chartRegistry = {};

  function renderChart(canvasId, config) {
    var el = document.getElementById(canvasId);
    if (!el || typeof window.Chart === 'undefined') return null;
    if (chartRegistry[canvasId]) {
      try { chartRegistry[canvasId].destroy(); } catch (e) {}
      delete chartRegistry[canvasId];
    }
    chartRegistry[canvasId] = new window.Chart(el.getContext('2d'), config);
    return chartRegistry[canvasId];
  }

  function renderKpiCards(containerEl, colClass, items) {
    if (!containerEl) return;
    containerEl.innerHTML = items.map(function (k) {
      return '<div class="' + colClass + '">' +
        '<div class="kpi-card d-flex align-items-center gap-3">' +
          '<div class="kpi-icon ' + k.bg + '"><i class="bi ' + k.icon + '"></i></div>' +
          '<div>' +
            '<div class="kpi-value">' + k.val + '</div>' +
            '<div class="kpi-label">' + App.escapeHtml(k.label) + '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function getInstName(data, instId) {
    var found = (data.institutions || []).find(function (i) { return i.id === instId; });
    return found ? found.name : instId;
  }

  function getReviewerName(data, revId) {
    var found = (data.reviewers || []).find(function (r) { return r.id === revId; });
    return found ? found.name : revId;
  }

  function readSmallFileAsDataUrl(file, maxBytes, cb) {
    if (!file) { cb(null); return; }
    if (file.size > maxBytes) {
      App.showToast('File exceeds local storage preview limit (' + Math.round(maxBytes / 1024) + ' KB). Metadata reference stored instead.', 'warning');
      cb(null);
      return;
    }
    var reader = new FileReader();
    reader.onload = function (ev) { cb(ev.target.result); };
    reader.onerror = function () { cb(null); };
    reader.readAsDataURL(file);
  }

  // =========================================================================
  // 1. VIRTUAL INSPECTION & PANEL MANAGEMENT
  // =========================================================================
  function initVirtualInspection() {
    var session = App.initShell({
      portalType: 'admin',
      activePage: 'virtual-inspection',
      pageTitle: 'Virtual Inspection & Panel Management',
      breadcrumbs: ['Virtual Inspection']
    });
    if (!session) return;

    var isPanelMember = session.simulatedRole === 'Panel Member';
    var assignedRevId = session.assignedReviewerId || '';
    var selectedInspectionId = '';

    var scheduleModalEl = document.getElementById('viScheduleModal');
    var scheduleModal = scheduleModalEl ? new bootstrap.Modal(scheduleModalEl) : null;
    var recModalEl = document.getElementById('viRecordingModal');
    var recModal = recModalEl ? new bootstrap.Modal(recModalEl) : null;

    var btnNewVi = document.getElementById('btnOpenViScheduleModal');
    var btnNewRec = document.getElementById('btnOpenViRecModal');
    if (isPanelMember) {
      if (btnNewVi) btnNewVi.classList.add('d-none');
      if (btnNewRec) btnNewRec.classList.add('d-none');
    }

    function getVisibleInspections(data) {
      var list = data.virtualInspections || [];
      if (isPanelMember && assignedRevId) {
        return list.filter(function (v) {
          return (v.panelMemberIds || []).indexOf(assignedRevId) !== -1;
        });
      }
      return list;
    }

    function getVisibleRecordings(data) {
      var recs = data.inspectionRecordings || [];
      if (isPanelMember && assignedRevId) {
        var allowedIds = getVisibleInspections(data).map(function (v) { return v.id; });
        return recs.filter(function (r) {
          return allowedIds.indexOf(r.inspectionId) !== -1 && r.accessScope !== 'Admin Only';
        });
      }
      return recs;
    }

    function populateScheduleSelectors(selectedInstId, selectedAppId, selectedMembers) {
      var data = Storage.getData();
      var instSel = document.getElementById('viInstId');
      var appSel = document.getElementById('viAppId');
      var panelBox = document.getElementById('viPanelMembersBox');
      if (instSel) {
        instSel.innerHTML = (data.institutions || []).map(function (inst) {
          return '<option value="' + App.escapeHtml(inst.id) + '">' + App.escapeHtml(inst.name + ' (' + (inst.country || '') + ')') + '</option>';
        }).join('');
        if (selectedInstId) instSel.value = selectedInstId;
      }
      function refreshApps() {
        if (!appSel || !instSel) return;
        var apps = (data.applications || []).filter(function (a) { return a.institutionId === instSel.value; });
        if (!apps.length) {
          appSel.innerHTML = '<option value="">No active application (General Audit)</option>';
        } else {
          appSel.innerHTML = apps.map(function (a) {
            return '<option value="' + App.escapeHtml(a.id) + '">' + App.escapeHtml(a.id + ' - ' + a.applicationType + ' (' + a.status + ')') + '</option>';
          }).join('');
          if (selectedAppId) appSel.value = selectedAppId;
        }
      }
      refreshApps();
      if (instSel) instSel.onchange = refreshApps;
      if (panelBox) {
        var picked = selectedMembers || [];
        panelBox.innerHTML = (data.reviewers || []).map(function (rev) {
          var chk = picked.indexOf(rev.id) !== -1 ? 'checked' : '';
          return '<div class="col-md-6"><label class="form-check small border rounded p-2 d-flex align-items-start gap-2 mb-0 bg-light">' +
            '<input type="checkbox" class="form-check-input mt-1 vi-panel-chk" value="' + App.escapeHtml(rev.id) + '" ' + chk + '>' +
            '<span><strong>' + App.escapeHtml(rev.name) + '</strong><br><span class="text-muted">' + App.escapeHtml(rev.expertise) + '</span></span>' +
            '</label></div>';
        }).join('');
      }
    }

    function updateModeFields() {
      var modeVal = document.getElementById('viMode') ? document.getElementById('viMode').value : 'Online';
      var instId = document.getElementById('viInstId') ? document.getElementById('viInstId').value : '';
      var venueEl = document.getElementById('viVenue');
      var linkEl = document.getElementById('viMeetingLink');
      var linkGroup = document.getElementById('viMeetingLinkGroup');
      if (linkGroup) linkGroup.style.opacity = modeVal === 'On Campus' ? '0.6' : '1';
      if (linkEl) linkEl.required = modeVal !== 'On Campus';
      if (venueEl && !venueEl.value.trim()) {
        var d = Storage.getData();
        var inst = (d.institutions || []).find(function (i) { return i.id === instId; });
        venueEl.value = modeVal === 'Online'
          ? 'ACBSP Online Meeting Room'
          : ((inst && inst.address) ? inst.address + ' (Campus Board Room)' : 'Institution Campus Executive Hall');
      }
    }

    function openScheduleModal(viId) {
      var data = Storage.getData();
      var form = document.getElementById('viScheduleForm');
      if (form) form.reset();
      var vi = viId ? (data.virtualInspections || []).find(function (x) { return x.id === viId; }) : null;
      document.getElementById('viScheduleModalTitle').textContent = vi ? 'Edit Inspection Schedule' : 'Schedule Inspection (On Campus / Online)';
      document.getElementById('viEditId').value = vi ? vi.id : '';
      document.getElementById('viTitle').value = vi ? vi.title : '';
      if (document.getElementById('viMode')) document.getElementById('viMode').value = vi ? (vi.mode || 'Online') : 'Online';
      document.getElementById('viCoordinator').value = vi ? vi.coordinator : 'Dr. Priya Sharma';
      document.getElementById('viDate').value = vi ? vi.date : '2027-01-18';
      document.getElementById('viStartTime').value = vi ? vi.startTime : '09:00';
      document.getElementById('viEndTime').value = vi ? vi.endTime : '16:30';
      document.getElementById('viTimezone').value = vi ? vi.timezone : 'Asia/Kolkata (IST)';
      if (document.getElementById('viVenue')) document.getElementById('viVenue').value = vi ? (vi.venue || '') : '';
      document.getElementById('viMeetingLink').value = vi ? (vi.meetingLink || '') : 'https://meet.acbsp-portal.example/room-' + Math.floor(1000 + Math.random() * 9000);
      document.getElementById('viStatus').value = vi ? vi.status : 'Scheduled';
      populateScheduleSelectors(
        vi ? vi.institutionId : ((data.institutions[0] && data.institutions[0].id) || ''),
        vi ? vi.applicationId : '',
        vi ? vi.panelMemberIds : ['REV-001', 'REV-002']
      );
      if (document.getElementById('viMode')) document.getElementById('viMode').onchange = function () {
        if (document.getElementById('viVenue')) document.getElementById('viVenue').value = '';
        updateModeFields();
      };
      updateModeFields();
      if (scheduleModal) scheduleModal.show();
    }

    function openRecordingModal(recId) {
      var data = Storage.getData();
      var visible = getVisibleInspections(data);
      var viSel = document.getElementById('recInspectionId');
      if (viSel) {
        viSel.innerHTML = visible.map(function (v) {
          return '<option value="' + App.escapeHtml(v.id) + '" data-inst="' + App.escapeHtml(v.institutionId) + '">' + App.escapeHtml(v.id + ' - ' + v.title) + '</option>';
        }).join('');
      }
      var rec = recId ? (data.inspectionRecordings || []).find(function (r) { return r.id === recId; }) : null;
      document.getElementById('viRecordingModalTitle').textContent = rec ? 'Edit Inspection Recording' : 'Add Inspection Recording Reference';
      document.getElementById('recEditId').value = rec ? rec.id : '';
      document.getElementById('recTitle').value = rec ? rec.title : '';
      if (viSel && rec) viSel.value = rec.inspectionId;
      document.getElementById('recSessionName').value = rec ? rec.sessionName : 'Panel Q&A & Evidence Walkthrough';
      document.getElementById('recDate').value = rec ? rec.recordingDate : '2026-12-19';
      document.getElementById('recDuration').value = rec ? rec.duration : '00:55:00';
      document.getElementById('recRecordedBy').value = rec ? rec.recordedBy : session.displayName;
      document.getElementById('recUrlRef').value = rec ? rec.urlRef : 'sim-recording://acbsp-archive/' + Date.now() + '.mp4';
      document.getElementById('recAccessScope').value = rec ? rec.accessScope : 'Panel & Admin';
      document.getElementById('recNotes').value = rec ? (rec.notes || '') : '';
      if (recModal) recModal.show();
    }

    function renderWorkspace() {
      var data = Storage.getData();
      var visible = getVisibleInspections(data);
      var wsSel = document.getElementById('viWorkspaceSelect');
      var wsBody = document.getElementById('viWorkspaceContent');
      if (!wsSel || !wsBody) return;

      if (!visible.length) {
        wsSel.innerHTML = '<option value="">No inspections available</option>';
        wsBody.innerHTML = '<div class="empty-state py-5"><i class="bi bi-camera-video-fill"></i><p>No virtual inspections assigned.</p></div>';
        return;
      }

      if (!selectedInspectionId || !visible.some(function (v) { return v.id === selectedInspectionId; })) {
        selectedInspectionId = visible[0].id;
      }

      wsSel.innerHTML = visible.map(function (v) {
        return '<option value="' + App.escapeHtml(v.id) + '">' + App.escapeHtml(v.id + ' | ' + v.title + ' (' + getInstName(data, v.institutionId) + ')') + '</option>';
      }).join('');
      wsSel.value = selectedInspectionId;
      wsSel.onchange = function () {
        selectedInspectionId = wsSel.value;
        renderWorkspace();
      };

      var vi = visible.find(function (v) { return v.id === selectedInspectionId; });
      var inst = (data.institutions || []).find(function (i) { return i.id === vi.institutionId; }) || {};
      var appRec = (data.applications || []).find(function (a) { return a.id === vi.applicationId; }) || {};
      var fw = (data.frameworks || []).find(function (f) { return f.id === (appRec.frameworkId || inst.currentFrameworkId || 'FW-V2'); }) || data.frameworks[0] || { standards: [], criteria: [] };
      var docs = (data.documents || []).filter(function (d) { return d.institutionId === vi.institutionId; });

      var panelBadges = (vi.panelMemberIds || []).map(function (rid) {
        var r = (data.reviewers || []).find(function (x) { return x.id === rid; });
        return '<span class="badge bg-primary-subtle text-primary me-1 mb-1">' + App.escapeHtml(r ? (r.name + ' (' + r.expertise + ')') : rid) + '</span>';
      }).join('');

      var agendaRows = (vi.agenda || []).map(function (ag, idx) {
        return '<tr>' +
          '<td class="fw-semibold text-nowrap">' + App.escapeHtml(ag.time) + '</td>' +
          '<td>' + App.escapeHtml(ag.session) + '</td>' +
          '<td>' + App.escapeHtml(ag.lead) + '</td>' +
          '<td class="text-nowrap">' + App.statusBadge(ag.status || 'Scheduled') + '</td>' +
          '<td class="text-end text-nowrap">' +
            '<button type="button" class="btn btn-xs btn-outline-teal vi-toggle-agenda" data-idx="' + idx + '">' +
              '<i class="bi ' + (ag.status === 'Completed' ? 'bi-arrow-counterclockwise' : 'bi-check-circle-fill') + '"></i>' +
              (ag.status === 'Completed' ? 'Reopen' : 'Mark Done') +
            '</button>' +
          '</td>' +
        '</tr>';
      }).join('');

      var obsMap = vi.criteriaObservations || {};
      var criteriaHtml = (fw.criteria || []).slice(0, 12).map(function (cr) {
        var obs = obsMap[cr.id] || {};
        var matchingDocs = docs.filter(function (d) { return d.criterionId === cr.id; });
        var docChips = matchingDocs.length ? matchingDocs.map(function (d) {
          return '<button type="button" class="evidence-chip vi-preview-doc me-1 mb-1" data-docid="' + App.escapeHtml(d.id) + '">' +
            '<i class="bi bi-file-earmark-text-fill text-teal"></i>' + App.escapeHtml(d.name) + '</button>';
        }).join('') : '<span class="text-muted small">No direct file mapped</span>';

        return '<div class="workspace-section-box mb-2 bg-white">' +
          '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">' +
            '<div><span class="badge bg-navy text-white me-2">' + App.escapeHtml(cr.code) + '</span><strong>' + App.escapeHtml(cr.name) + '</strong></div>' +
            '<div class="d-flex align-items-center gap-2">' +
              '<label class="small text-muted mb-0">Panel Score (/ ' + (cr.maxScore || 100) + '):</label>' +
              '<input type="number" min="0" max="' + (cr.maxScore || 100) + '" step="0.5" class="form-control form-control-sm vi-cr-score" style="width:90px" data-crid="' + App.escapeHtml(cr.id) + '" value="' + (obs.score !== undefined ? obs.score : '') + '">' +
            '</div>' +
          '</div>' +
          '<div class="mb-2">' + docChips + '</div>' +
          '<div class="row g-2">' +
            '<div class="col-md-6"><textarea class="form-control form-control-sm vi-cr-obs" rows="2" placeholder="Record inspection observation & interviews summary..." data-crid="' + App.escapeHtml(cr.id) + '">' + App.escapeHtml(obs.observation || '') + '</textarea></div>' +
            '<div class="col-md-6"><textarea class="form-control form-control-sm vi-cr-rec" rows="2" placeholder="Recommendation / follow-up note..." data-crid="' + App.escapeHtml(cr.id) + '">' + App.escapeHtml(obs.recommendation || '') + '</textarea></div>' +
          '</div>' +
          '<div class="d-flex justify-content-between align-items-center mt-2">' +
            '<small class="text-muted">' + (obs.updatedAt ? ('Saved by ' + App.escapeHtml(obs.updatedBy) + ' on ' + App.escapeHtml(obs.updatedAt)) : 'Not yet evaluated in this virtual visit') + '</small>' +
            '<button type="button" class="btn btn-sm btn-teal vi-save-cr" data-crid="' + App.escapeHtml(cr.id) + '"><i class="bi bi-check-circle-fill me-1"></i>Save Criterion</button>' +
          '</div>' +
        '</div>';
      }).join('');

      var evidenceListHtml = (vi.evidenceUploads || []).length ? (vi.evidenceUploads || []).map(function (ev, i) {
        return '<div class="d-flex justify-content-between align-items-center border-bottom py-2 gap-2">' +
          '<div class="min-w-0"><div class="fw-semibold small text-truncate">' + App.escapeHtml(ev.name) + '</div>' +
          '<div class="text-muted" style="font-size:0.75rem">' + App.escapeHtml(ev.uploadedBy) + ' &bull; ' + App.escapeHtml(ev.date) + (ev.note ? ' &bull; ' + App.escapeHtml(ev.note) : '') + '</div></div>' +
          '<button type="button" class="btn btn-xs btn-outline-primary flex-shrink-0 vi-view-ev" data-idx="' + i + '" title="Preview Evidence"><i class="bi bi-eye-fill"></i></button>' +
        '</div>';
      }).join('') : '<p class="text-muted small mb-0">No panel session evidence uploaded yet.</p>';

      var logsHtml = (vi.activityLogs || []).slice().reverse().map(function (l) {
        return '<div class="mb-2 pb-2 border-bottom">' +
          '<div class="small fw-semibold">' + App.escapeHtml(l.action) + '</div>' +
          '<div class="text-muted" style="font-size:0.75rem">' + App.escapeHtml(l.actor) + ' &bull; ' + App.escapeHtml(l.date) + '</div>' +
        '</div>';
      }).join('');

      var viMode = vi.mode || 'Online';
      var modeBadgeCls = viMode === 'On Campus' ? 'bg-navy text-white' : (viMode === 'Hybrid' ? 'bg-primary-subtle text-primary' : 'bg-teal-soft');
      var locLine = [inst.city, inst.state].filter(Boolean).join(', ');
      wsBody.innerHTML =
        '<div class="row g-3 mb-3">' +
          '<div class="col-lg-4">' +
            '<div class="enterprise-card h-100"><div class="card-header"><i class="bi bi-building-fill text-navy me-2"></i>Institution &amp; Application Context</div><div class="card-body d-flex flex-column justify-content-between">' +
              '<div>' +
                '<h6 class="fw-bold text-navy mb-1">' + App.escapeHtml(inst.name || vi.institutionId) + '</h6>' +
                '<div class="small text-muted mb-2">' + App.escapeHtml(locLine) + (locLine && inst.country ? ' &bull; ' : '') + App.escapeHtml(inst.country || '') + '</div>' +
                '<div class="small mb-1"><strong>Application:</strong> ' + App.escapeHtml(appRec.id || vi.applicationId || 'General') + ' (' + App.escapeHtml(appRec.applicationType || 'Accreditation') + ')</div>' +
                '<div class="small mb-1"><strong>Framework:</strong> ' + App.escapeHtml(fw.name || '') + '</div>' +
                '<div class="small mb-2"><strong>Coordinator:</strong> ' + App.escapeHtml(vi.coordinator) + '</div>' +
                '<div class="mb-2"><strong class="small d-block mb-1">Assigned Panel:</strong>' + panelBadges + '</div>' +
              '</div>' +
              '<div class="d-flex align-items-center gap-2 pt-2 border-top mt-2">' +
                '<select id="viWsStatusSelect" class="form-select form-select-sm">' +
                  ['Scheduled', 'In Progress', 'Completed', 'Report Submitted'].map(function (st) {
                    return '<option value="' + st + '" ' + (vi.status === st ? 'selected' : '') + '>' + st + '</option>';
                  }).join('') +
                '</select>' +
                '<button type="button" id="btnViUpdateStatus" class="btn btn-sm btn-navy text-nowrap">Update</button>' +
              '</div>' +
            '</div></div>' +
          '</div>' +
          '<div class="col-lg-4">' +
            '<div class="enterprise-card h-100"><div class="card-header d-flex justify-content-between align-items-center gap-2"><span><i class="bi ' + (viMode === 'On Campus' ? 'bi-building-fill-check' : 'bi-camera-video-fill') + ' text-teal me-2"></i>Meeting Access</span><span class="badge ' + modeBadgeCls + '">' + App.escapeHtml(viMode) + '</span></div><div class="card-body d-flex flex-column justify-content-between">' +
              '<div>' +
                '<div class="d-flex justify-content-between align-items-center mb-2">' +
                  '<span class="small text-muted">Visit Status</span>' + App.statusBadge(vi.status) +
                '</div>' +
                '<div class="small mb-1"><i class="bi bi-calendar-event-fill text-teal me-1"></i><strong>Date:</strong> ' + App.escapeHtml(vi.date) + '</div>' +
                '<div class="small mb-1"><i class="bi bi-clock-fill text-teal me-1"></i><strong>Window:</strong> ' + App.escapeHtml(vi.startTime + ' - ' + vi.endTime + ' (' + vi.timezone + ')') + '</div>' +
                (vi.venue ? '<div class="small mb-1"><i class="bi bi-geo-alt-fill text-navy me-1"></i><strong>Venue:</strong> ' + App.escapeHtml(vi.venue) + '</div>' : '') +
                (viMode !== 'On Campus' && vi.meetingLink ? '<div class="small mb-2"><i class="bi bi-link-45deg text-teal me-1"></i><strong>Room URL:</strong> <span class="text-break text-primary">' + App.escapeHtml(vi.meetingLink) + '</span></div>' : '') +
                '<div class="alert alert-light border small py-2 mb-2 mt-2"><i class="bi bi-info-circle-fill me-1 text-info"></i>' + (viMode === 'On Campus' ? 'Physical on-campus inspection briefing & schedule check-in.' : 'Online meeting room access (simulated prototype bridge).') + '</div>' +
              '</div>' +
              '<div class="d-flex gap-2">' +
                '<button type="button" id="btnJoinSimulatedMeeting" class="btn btn-sm btn-teal flex-grow-1"><i class="bi ' + (viMode === 'On Campus' ? 'bi-geo-alt-fill' : 'bi-camera-video-fill') + ' me-1"></i>' + (viMode === 'On Campus' ? 'Campus Visit Check-In' : 'Join Meeting Room') + '</button>' +
                (vi.meetingLink ? '<button type="button" id="btnCopyMeetingLink" class="btn btn-sm btn-outline-secondary" title="Copy Meeting / Venue Info"><i class="bi bi-clipboard-fill"></i></button>' : '') +
              '</div>' +
            '</div></div>' +
          '</div>' +
          '<div class="col-lg-4">' +
            '<div class="enterprise-card h-100"><div class="card-header"><i class="bi bi-folder-fill text-primary me-2"></i>Panel Evidence Uploads</div><div class="card-body d-flex flex-column justify-content-between">' +
              '<div class="mb-2" style="max-height:135px;overflow-y:auto;">' + evidenceListHtml + '</div>' +
              '<div class="border-top pt-2 mt-2">' +
                '<input type="file" id="viEvidenceFile" class="form-control form-control-sm mb-2">' +
                '<div class="input-group input-group-sm">' +
                  '<input type="text" id="viEvidenceNote" class="form-control" placeholder="Evidence note (optional)">' +
                  '<button type="button" id="btnViUploadEvidence" class="btn btn-outline-teal">Attach</button>' +
                '</div>' +
              '</div>' +
            '</div></div>' +
          '</div>' +
        '</div>' +
        '<div class="enterprise-card mb-3">' +
          '<div class="card-header d-flex justify-content-between align-items-center flex-wrap gap-2">' +
            '<span><i class="bi bi-calendar-fill text-navy me-2"></i>Inspection Agenda &amp; Session Schedule</span>' +
            (!isPanelMember ? '<div class="d-flex flex-wrap gap-2"><input type="text" id="viNewAgendaTime" class="form-control form-control-sm" style="width:115px" placeholder="14:00-15:00"><input type="text" id="viNewAgendaSession" class="form-control form-control-sm" style="width:200px" placeholder="Session title"><input type="text" id="viNewAgendaLead" class="form-control form-control-sm" style="width:140px" placeholder="Lead"><button type="button" id="btnViAddAgenda" class="btn btn-sm btn-outline-navy"><i class="bi bi-plus-circle-fill me-1"></i>Add Session</button></div>' : '') +
          '</div>' +
          '<div class="card-body p-0"><div class="table-responsive"><table class="table table-hover align-middle mb-0">' +
            '<thead><tr><th>Time</th><th>Session</th><th>Lead</th><th>Status</th><th class="text-end">Action</th></tr></thead>' +
            '<tbody>' + (agendaRows || '<tr><td colspan="5" class="text-center text-muted py-3">No sessions added yet.</td></tr>') + '</tbody>' +
          '</table></div></div>' +
        '</div>' +
        '<div class="row g-3">' +
          '<div class="col-lg-8">' +
            '<div class="enterprise-card mb-3"><div class="card-header"><i class="bi bi-check-square-fill text-teal me-2"></i>Criteria-Wise Inspection Evaluation &amp; Submitted Documents</div><div class="card-body bg-light" style="max-height:540px;overflow-y:auto;">' + criteriaHtml + '</div></div>' +
          '</div>' +
          '<div class="col-lg-4">' +
            '<div class="enterprise-card mb-3"><div class="card-header"><i class="bi bi-clipboard2-check-fill text-navy me-2"></i>Inspection Findings &amp; Report</div><div class="card-body">' +
              '<label class="form-label small fw-semibold">Key Findings</label>' +
              '<textarea id="viFindingsInput" class="form-control form-control-sm mb-2" rows="4">' + App.escapeHtml(vi.findings || '') + '</textarea>' +
              '<label class="form-label small fw-semibold">Panel Recommendations</label>' +
              '<textarea id="viRecommendationsInput" class="form-control form-control-sm mb-3" rows="3">' + App.escapeHtml(vi.recommendations || '') + '</textarea>' +
              '<div class="d-flex gap-2">' +
                '<button type="button" id="btnViSaveFindings" class="btn btn-sm btn-outline-navy flex-grow-1">Save Draft</button>' +
                '<button type="button" id="btnViSubmitReport" class="btn btn-sm btn-navy flex-grow-1"><i class="bi bi-send-check-fill me-1"></i>Submit Report</button>' +
              '</div>' +
            '</div></div>' +
            '<div class="enterprise-card"><div class="card-header"><i class="bi bi-clock-history text-teal me-2"></i>Inspection Activity Log</div><div class="card-body" style="max-height:240px;overflow-y:auto;">' + (logsHtml || '<p class="text-muted small mb-0">No activity recorded yet.</p>') + '</div></div>' +
          '</div>' +
        '</div>';

      var btnStatus = document.getElementById('btnViUpdateStatus');
      if (btnStatus) {
        btnStatus.onclick = function () {
          var newStatus = document.getElementById('viWsStatusSelect').value;
          Storage.update(function (d) {
            var item = (d.virtualInspections || []).find(function (x) { return x.id === vi.id; });
            if (item) {
              item.status = newStatus;
              item.activityLogs = item.activityLogs || [];
              item.activityLogs.push({ date: new Date().toISOString().slice(0, 16).replace('T', ' '), actor: session.displayName, action: 'Status updated to ' + newStatus });
            }
          });
          App.showToast('Inspection status updated to ' + newStatus, 'success');
          renderAll();
        };
      }

      var btnJoin = document.getElementById('btnJoinSimulatedMeeting');
      if (btnJoin) {
        btnJoin.onclick = function () {
          Storage.update(function (d) {
            var item = (d.virtualInspections || []).find(function (x) { return x.id === vi.id; });
            if (item) {
              if (item.status === 'Scheduled') item.status = 'In Progress';
              item.activityLogs = item.activityLogs || [];
              item.activityLogs.push({ date: new Date().toISOString().slice(0, 16).replace('T', ' '), actor: session.displayName, action: 'Entered simulated virtual meeting room' });
            }
          });
          App.openDetailModal('Simulated Virtual Meeting Room — ' + vi.id,
            '<div class="text-center py-3">' +
              '<div class="rounded bg-navy text-white p-4 mb-3">' +
                '<i class="bi bi-camera-video-fill fs-1 text-teal mb-2 d-block"></i>' +
                '<h5 class="mb-1">' + App.escapeHtml(vi.title) + '</h5>' +
                '<p class="small text-white-50 mb-3">' + App.escapeHtml(inst.name || vi.institutionId) + ' &bull; ' + App.escapeHtml(vi.meetingLink) + '</p>' +
                '<div class="d-flex justify-content-center gap-2 flex-wrap">' +
                  '<span class="badge bg-success"><i class="bi bi-mic-fill me-1"></i>Audio Ready (Sim)</span>' +
                  '<span class="badge bg-info text-dark"><i class="bi bi-record-circle-fill me-1"></i>Recording Indicator Active (Sim)</span>' +
                  '<span class="badge bg-secondary"><i class="bi bi-people-fill me-1"></i>' + (vi.panelMemberIds || []).length + ' Panelists Linked</span>' +
                '</div>' +
              '</div>' +
              '<p class="small text-muted mb-0">Prototype Notice: Actual WebRTC video conferencing, audio streaming, and cloud recording are simulated. All session attendance and observations are saved locally.</p>' +
            '</div>'
          );
          renderAll();
        };
      }

      var btnCopy = document.getElementById('btnCopyMeetingLink');
      if (btnCopy) {
        btnCopy.onclick = function () {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(vi.meetingLink).catch(function () {});
          }
          App.showToast('Meeting link copied: ' + vi.meetingLink, 'info');
        };
      }

      var btnAddAg = document.getElementById('btnViAddAgenda');
      if (btnAddAg) {
        btnAddAg.onclick = function () {
          var t = document.getElementById('viNewAgendaTime').value.trim();
          var s = document.getElementById('viNewAgendaSession').value.trim();
          var l = document.getElementById('viNewAgendaLead').value.trim() || vi.coordinator;
          if (!t || !s) { App.showToast('Enter session time and title.', 'warning'); return; }
          Storage.update(function (d) {
            var item = (d.virtualInspections || []).find(function (x) { return x.id === vi.id; });
            if (item) {
              item.agenda = item.agenda || [];
              item.agenda.push({ time: t, session: s, lead: l, status: 'Scheduled' });
            }
          });
          App.showToast('Agenda session added.', 'success');
          renderWorkspace();
        };
      }

      wsBody.querySelectorAll('.vi-toggle-agenda').forEach(function (btn) {
        btn.onclick = function () {
          var idx = parseInt(btn.getAttribute('data-idx'), 10);
          Storage.update(function (d) {
            var item = (d.virtualInspections || []).find(function (x) { return x.id === vi.id; });
            if (item && item.agenda && item.agenda[idx]) {
              item.agenda[idx].status = item.agenda[idx].status === 'Completed' ? 'Scheduled' : 'Completed';
            }
          });
          renderWorkspace();
        };
      });

      wsBody.querySelectorAll('.vi-save-cr').forEach(function (btn) {
        btn.onclick = function () {
          var crId = btn.getAttribute('data-crid');
          var scoreEl = wsBody.querySelector('.vi-cr-score[data-crid="' + crId + '"]');
          var obsEl = wsBody.querySelector('.vi-cr-obs[data-crid="' + crId + '"]');
          var recEl = wsBody.querySelector('.vi-cr-rec[data-crid="' + crId + '"]');
          var scoreVal = scoreEl && scoreEl.value !== '' ? parseFloat(scoreEl.value) : '';
          Storage.update(function (d) {
            var item = (d.virtualInspections || []).find(function (x) { return x.id === vi.id; });
            if (item) {
              item.criteriaObservations = item.criteriaObservations || {};
              item.criteriaObservations[crId] = {
                score: scoreVal,
                observation: obsEl ? obsEl.value.trim() : '',
                recommendation: recEl ? recEl.value.trim() : '',
                updatedBy: session.displayName,
                updatedAt: new Date().toISOString().slice(0, 10)
              };
              item.activityLogs = item.activityLogs || [];
              item.activityLogs.push({ date: new Date().toISOString().slice(0, 16).replace('T', ' '), actor: session.displayName, action: 'Saved observation for criterion ' + crId });
            }
          });
          App.showToast('Criterion observation & score saved.', 'success');
          renderWorkspace();
        };
      });

      wsBody.querySelectorAll('.vi-preview-doc').forEach(function (btn) {
        btn.onclick = function () {
          var docId = btn.getAttribute('data-docid');
          var d = docs.find(function (x) { return x.id === docId; });
          if (!d) return;
          App.openDetailModal('Submitted Evidence: ' + d.name,
            '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 p-2 bg-light border rounded mb-3 small">' +
              '<div><strong>Institution:</strong> ' + App.escapeHtml(inst.name || d.institutionId) + '<br><strong>Uploaded By:</strong> ' + App.escapeHtml(d.uploadedBy) + ' &bull; <strong>Date:</strong> ' + App.escapeHtml(d.uploadDate) + ' &bull; <strong>Version:</strong> ' + App.escapeHtml(d.version) + '</div>' +
              '<button type="button" class="btn btn-sm btn-teal" id="viPreviewDocDlBtn"><i class="bi bi-cloud-arrow-down-fill me-1"></i>Download Evidence</button>' +
            '</div>' +
            '<p class="small text-muted mb-2"><strong>Status:</strong> ' + App.statusBadge(d.status || 'Approved') + ' &bull; <strong>Cycle:</strong> ' + App.escapeHtml(d.academicYear || '2026-2027') + '</p>' +
            '<p class="small">' + App.escapeHtml(d.description || 'Official accreditation evidence document.') + '</p>' +
            '<div class="p-3 bg-light border rounded small" style="white-space:pre-wrap;">' + App.escapeHtml(d.previewText || 'Document evidence attached in portal repository.') + '</div>'
          );
          var dlBtn = document.getElementById('viPreviewDocDlBtn');
          if (dlBtn && DocMgr) {
            dlBtn.onclick = function () { DocMgr.downloadDocument(d); };
          }
        };
      });

      var btnEv = document.getElementById('btnViUploadEvidence');
      if (btnEv) {
        btnEv.onclick = function () {
          var fileInput = document.getElementById('viEvidenceFile');
          var noteInput = document.getElementById('viEvidenceNote');
          var file = fileInput && fileInput.files && fileInput.files[0];
          if (!file) { App.showToast('Please select a file to attach.', 'warning'); return; }
          readSmallFileAsDataUrl(file, 300 * 1024, function (dataUrl) {
            Storage.update(function (d) {
              var item = (d.virtualInspections || []).find(function (x) { return x.id === vi.id; });
              if (item) {
                item.evidenceUploads = item.evidenceUploads || [];
                item.evidenceUploads.push({
                  id: 'VIEV-' + Date.now(),
                  name: file.name,
                  uploadedBy: session.displayName,
                  date: new Date().toISOString().slice(0, 10),
                  note: noteInput ? noteInput.value.trim() : '',
                  dataUrl: dataUrl || ''
                });
                item.activityLogs = item.activityLogs || [];
                item.activityLogs.push({ date: new Date().toISOString().slice(0, 16).replace('T', ' '), actor: session.displayName, action: 'Attached visit evidence: ' + file.name });
              }
            });
            App.showToast('Supporting evidence attached.', 'success');
            renderWorkspace();
          });
        };
      }

      wsBody.querySelectorAll('.vi-view-ev').forEach(function (btn) {
        btn.onclick = function () {
          var idx = parseInt(btn.getAttribute('data-idx'), 10);
          var ev = (vi.evidenceUploads || [])[idx];
          if (!ev) return;
          App.openDetailModal('Panel Evidence: ' + ev.name,
            '<div class="p-2 bg-light border rounded small mb-3">' +
              '<div><strong>Virtual Inspection:</strong> ' + App.escapeHtml(vi.title) + ' (' + App.escapeHtml(vi.id) + ')</div>' +
              '<div><strong>Institution:</strong> ' + App.escapeHtml(inst.name || vi.institutionId) + '</div>' +
              '<div><strong>Uploaded By:</strong> ' + App.escapeHtml(ev.uploadedBy) + ' (' + App.escapeHtml(ev.date) + ')</div>' +
            '</div>' +
            '<p class="small mb-3"><strong>Evidence Notes:</strong> ' + App.escapeHtml(ev.note || 'Session supporting documentation verified during virtual site inspection.') + '</p>' +
            '<button type="button" class="btn btn-sm btn-teal" id="viPanelEvDlBtn"><i class="bi bi-cloud-arrow-down-fill me-1"></i>Download Attachment</button>'
          );
          var dlBtn = document.getElementById('viPanelEvDlBtn');
          if (dlBtn && DocMgr) {
            dlBtn.onclick = function () {
              DocMgr.downloadAttachment({
                filename: ev.name,
                dataUrl: ev.dataUrl || '',
                title: 'Virtual Inspection Panel Evidence — ' + ev.name,
                institutionName: inst.name || vi.institutionId,
                referenceId: vi.id,
                category: 'Virtual Inspection Evidence',
                metaPairs: [
                  { label: 'Institution', value: inst.name || vi.institutionId },
                  { label: 'Inspection Session', value: vi.title + ' (' + vi.id + ')' },
                  { label: 'Uploaded By', value: ev.uploadedBy },
                  { label: 'Upload Date', value: ev.date }
                ],
                bodyLines: [
                  'Evidence File: ' + ev.name,
                  'Panel Coordinator: ' + (vi.coordinator || '-'),
                  'Visit Date & Window: ' + vi.date + ' ' + vi.startTime + '-' + vi.endTime,
                  'Reviewer Note: ' + (ev.note || 'Supporting evidence packet submitted during virtual site inspection.'),
                  'Inspection Findings Context: ' + (vi.findings || 'Review in progress.')
                ],
                status: vi.status
              });
            };
          }
        };
      });

      var btnSaveF = document.getElementById('btnViSaveFindings');
      if (btnSaveF) {
        btnSaveF.onclick = function () {
          var findings = document.getElementById('viFindingsInput').value.trim();
          var recs = document.getElementById('viRecommendationsInput').value.trim();
          Storage.update(function (d) {
            var item = (d.virtualInspections || []).find(function (x) { return x.id === vi.id; });
            if (item) {
              item.findings = findings;
              item.recommendations = recs;
            }
          });
          App.showToast('Inspection findings draft saved.', 'success');
        };
      }

      var btnSubR = document.getElementById('btnViSubmitReport');
      if (btnSubR) {
        btnSubR.onclick = function () {
          var findings = document.getElementById('viFindingsInput').value.trim();
          var recs = document.getElementById('viRecommendationsInput').value.trim();
          App.confirmAction('Submit Final Inspection Report', 'Mark virtual inspection "' + vi.title + '" as Completed and submit panel findings?', function () {
            Storage.update(function (d) {
              var item = (d.virtualInspections || []).find(function (x) { return x.id === vi.id; });
              if (item) {
                item.findings = findings;
                item.recommendations = recs;
                item.status = 'Completed';
                item.activityLogs = item.activityLogs || [];
                item.activityLogs.push({ date: new Date().toISOString().slice(0, 16).replace('T', ' '), actor: session.displayName, action: 'Submitted final virtual inspection report' });
              }
            });
            Storage.logAudit(session.displayName, 'Virtual Inspection', 'Submitted inspection report for ' + vi.id);
            App.showToast('Final inspection report submitted.', 'success');
            renderAll();
          }, 'btn-navy');
        };
      }
    }

    function renderAll() {
      var data = Storage.getData();
      var inspections = getVisibleInspections(data);
      var recordings = getVisibleRecordings(data);

      var sched = inspections.filter(function (v) { return v.status === 'Scheduled' || v.status === 'In Progress'; }).length;
      var comp = inspections.filter(function (v) { return v.status === 'Completed' || v.status === 'Report Submitted'; }).length;
      renderKpiCards(document.getElementById('viKpiRow'), 'col-12 col-sm-6 col-xl-3', [
        { label: 'Total Virtual Visits', val: inspections.length, icon: 'bi-camera-video-fill', bg: 'bg-navy-soft' },
        { label: 'Scheduled / Live', val: sched, icon: 'bi-calendar-check-fill', bg: 'bg-info-subtle text-info-emphasis' },
        { label: 'Completed Reports', val: comp, icon: 'bi-check-circle-fill', bg: 'bg-success-subtle text-success' },
        { label: 'Archived Recordings', val: recordings.length, icon: 'bi-camera-reels-fill', bg: 'bg-teal-soft' }
      ]);

      var q = (document.getElementById('viSearchInput') ? document.getElementById('viSearchInput').value.toLowerCase() : '');
      var modeF = (document.getElementById('viModeFilter') ? document.getElementById('viModeFilter').value : '');
      var stF = (document.getElementById('viStatusFilter') ? document.getElementById('viStatusFilter').value : '');
      var filtered = inspections.filter(function (v) {
        var vMode = v.mode || 'Online';
        var matchMode = !modeF || vMode === modeF;
        var matchSt = !stF || v.status === stF;
        var text = (v.id + ' ' + v.title + ' ' + getInstName(data, v.institutionId) + ' ' + v.coordinator + ' ' + (v.venue || '')).toLowerCase();
        return matchMode && matchSt && (!q || text.indexOf(q) !== -1);
      });

      var tbody = document.getElementById('viScheduleTableBody');
      if (tbody) {
        tbody.innerHTML = filtered.length ? filtered.map(function (v) {
          var revNames = (v.panelMemberIds || []).map(function (rid) { return getReviewerName(data, rid); }).join(', ');
          var vMode = v.mode || 'Online';
          var mCls = vMode === 'On Campus' ? 'bg-navy text-white' : (vMode === 'Hybrid' ? 'bg-primary-subtle text-primary' : 'bg-teal-soft');
          return '<tr>' +
            '<td class="fw-semibold text-navy text-nowrap">' + App.escapeHtml(v.id) + '</td>' +
            '<td><div class="fw-semibold">' + App.escapeHtml(v.title) + '</div><small class="text-muted">App: ' + App.escapeHtml(v.applicationId || 'N/A') + '</small></td>' +
            '<td>' + App.escapeHtml(getInstName(data, v.institutionId)) + '</td>' +
            '<td><span class="badge ' + mCls + '">' + App.escapeHtml(vMode) + '</span><div class="small text-muted mt-1">' + App.escapeHtml(v.venue || (vMode === 'Online' ? 'Online Room' : 'Campus Venue')) + '</div></td>' +
            '<td class="text-nowrap"><div>' + App.escapeHtml(v.date) + '</div><small class="text-muted">' + App.escapeHtml(v.startTime + ' - ' + v.endTime) + '</small></td>' +
            '<td><div class="small fw-semibold">' + App.escapeHtml(v.coordinator) + '</div><small class="text-muted">' + App.escapeHtml(revNames) + '</small></td>' +
            '<td class="text-nowrap">' + App.statusBadge(v.status) + '</td>' +
            '<td class="text-end text-nowrap"><div class="table-action-group">' +
              '<button type="button" class="btn btn-xs btn-teal vi-open-ws" data-id="' + App.escapeHtml(v.id) + '"><i class="bi bi-door-open-fill"></i>Workspace</button>' +
              (!isPanelMember ? '<button type="button" class="btn btn-xs btn-outline-primary vi-edit-btn" data-id="' + App.escapeHtml(v.id) + '" title="Edit"><i class="bi bi-pencil-fill"></i></button>' +
              '<button type="button" class="btn btn-xs btn-outline-danger vi-del-btn" data-id="' + App.escapeHtml(v.id) + '" title="Delete"><i class="bi bi-trash-fill"></i></button>' : '') +
            '</div></td>' +
          '</tr>';
        }).join('') : '<tr><td colspan="8" class="text-center text-muted py-4">No inspections match the filter.</td></tr>';

        tbody.querySelectorAll('.vi-open-ws').forEach(function (btn) {
          btn.onclick = function () {
            selectedInspectionId = btn.getAttribute('data-id');
            var wsTabBtn = document.querySelector('[data-bs-target="#viTabWorkspace"]');
            if (wsTabBtn) bootstrap.Tab.getOrCreateInstance(wsTabBtn).show();
            renderWorkspace();
          };
        });
        tbody.querySelectorAll('.vi-edit-btn').forEach(function (btn) {
          btn.onclick = function () { openScheduleModal(btn.getAttribute('data-id')); };
        });
        tbody.querySelectorAll('.vi-del-btn').forEach(function (btn) {
          btn.onclick = function () {
            var id = btn.getAttribute('data-id');
            App.confirmAction('Delete Virtual Inspection', 'Delete inspection schedule ' + id + ' and its logs?', function () {
              Storage.update(function (d) {
                d.virtualInspections = (d.virtualInspections || []).filter(function (x) { return x.id !== id; });
              });
              App.showToast('Virtual inspection deleted.', 'info');
              renderAll();
            });
          };
        });
      }

      var recBody = document.getElementById('viRecordingsTableBody');
      if (recBody) {
        recBody.innerHTML = recordings.length ? recordings.map(function (r) {
          return '<tr>' +
            '<td class="fw-semibold">' + App.escapeHtml(r.title) + '<div class="small text-muted">' + App.escapeHtml(r.id) + '</div></td>' +
            '<td>' + App.escapeHtml(getInstName(data, r.institutionId)) + '</td>' +
            '<td>' + App.escapeHtml(r.sessionName) + '</td>' +
            '<td class="text-nowrap">' + App.escapeHtml(r.recordingDate) + '<div class="small text-muted">' + App.escapeHtml(r.duration) + '</div></td>' +
            '<td>' + App.escapeHtml(r.recordedBy) + '</td>' +
            '<td class="text-nowrap"><span class="badge bg-info-subtle text-info-emphasis">' + App.escapeHtml(r.accessScope) + '</span></td>' +
            '<td class="text-end text-nowrap"><div class="table-action-group">' +
              '<button type="button" class="btn btn-xs btn-outline-primary rec-view-btn" data-id="' + App.escapeHtml(r.id) + '" title="Play Preview"><i class="bi bi-play-circle-fill"></i></button>' +
              '<button type="button" class="btn btn-xs btn-outline-teal rec-dl-btn" data-id="' + App.escapeHtml(r.id) + '" title="Download Manifest"><i class="bi bi-cloud-arrow-down-fill"></i></button>' +
              (!isPanelMember ? '<button type="button" class="btn btn-xs btn-outline-secondary rec-edit-btn" data-id="' + App.escapeHtml(r.id) + '" title="Edit"><i class="bi bi-pencil-fill"></i></button>' +
              '<button type="button" class="btn btn-xs btn-outline-danger rec-del-btn" data-id="' + App.escapeHtml(r.id) + '" title="Delete"><i class="bi bi-trash-fill"></i></button>' : '') +
            '</div></td>' +
          '</tr>';
        }).join('') : '<tr><td colspan="7" class="text-center text-muted py-4">No inspection recordings available.</td></tr>';

        recBody.querySelectorAll('.rec-view-btn').forEach(function (btn) {
          btn.onclick = function () {
            var r = (data.inspectionRecordings || []).find(function (x) { return x.id === btn.getAttribute('data-id'); });
            if (!r) return;
            var parentVi = (data.virtualInspections || []).find(function (v) { return v.id === r.inspectionId; });
            var instLabel = getInstName(data, r.institutionId);
            App.openDetailModal('Simulated Recording Player — ' + r.title,
              '<div class="bg-dark text-white rounded p-4 text-center mb-3">' +
                '<i class="bi bi-play-btn-fill fs-1 text-teal d-block mb-2"></i>' +
                '<div class="fw-semibold">' + App.escapeHtml(r.sessionName) + '</div>' +
                '<div class="small text-white-50 mb-2">Duration: ' + App.escapeHtml(r.duration) + ' &bull; Recorded: ' + App.escapeHtml(r.recordingDate) + '</div>' +
                '<div class="small text-info">' + App.escapeHtml(r.urlRef) + '</div>' +
              '</div>' +
              '<div class="row g-2 small p-2 bg-light border rounded mb-3">' +
                '<div class="col-md-6"><strong>Institution:</strong> ' + App.escapeHtml(instLabel) + '</div>' +
                '<div class="col-md-6"><strong>Inspection ID:</strong> ' + App.escapeHtml(r.inspectionId || '-') + '</div>' +
                '<div class="col-md-6"><strong>Recorded By:</strong> ' + App.escapeHtml(r.recordedBy) + '</div>' +
                '<div class="col-md-6"><strong>Access Control:</strong> ' + App.escapeHtml(r.accessScope) + '</div>' +
                '<div class="col-12"><strong>Session Summary / Notes:</strong> ' + App.escapeHtml(r.notes || 'Archived virtual inspection session reference.') + '</div>' +
                (parentVi && parentVi.findings ? '<div class="col-12"><strong>Inspection Findings:</strong> ' + App.escapeHtml(parentVi.findings) + '</div>' : '') +
              '</div>' +
              '<button type="button" class="btn btn-sm btn-teal" id="recModalDlPdfBtn"><i class="bi bi-file-earmark-pdf-fill me-1"></i>Download Session Summary (PDF)</button>'
            );
            var dlPdf = document.getElementById('recModalDlPdfBtn');
            if (dlPdf && DocMgr) {
              dlPdf.onclick = function () {
                DocMgr.downloadAttachment({
                  filename: r.id + '_Session_Summary.pdf',
                  title: r.title,
                  institutionName: instLabel,
                  referenceId: r.id,
                  category: 'Virtual Inspection Recording Summary',
                  metaPairs: [
                    { label: 'Institution', value: instLabel },
                    { label: 'Inspection ID', value: r.inspectionId || '-' },
                    { label: 'Session Name', value: r.sessionName },
                    { label: 'Date & Duration', value: r.recordingDate + ' (' + r.duration + ')' },
                    { label: 'Recorded By', value: r.recordedBy },
                    { label: 'Access Control', value: r.accessScope }
                  ],
                  bodyLines: [
                    'Archive Reference URL: ' + r.urlRef,
                    'Recording Notes: ' + (r.notes || 'Archived virtual inspection session summary.'),
                    'Inspection Coordinator: ' + ((parentVi && parentVi.coordinator) || r.recordedBy),
                    'Panel Findings: ' + ((parentVi && parentVi.findings) || 'Recorded during scheduled peer inspection.'),
                    'Recommendations: ' + ((parentVi && parentVi.recommendations) || 'Refer to final panel evaluation report.')
                  ],
                  status: (parentVi && parentVi.status) || 'Archived'
                });
              };
            }
          };
        });
        recBody.querySelectorAll('.rec-dl-btn').forEach(function (btn) {
          btn.onclick = function () {
            var r = (data.inspectionRecordings || []).find(function (x) { return x.id === btn.getAttribute('data-id'); });
            if (!r) return;
            var parentVi = (data.virtualInspections || []).find(function (v) { return v.id === r.inspectionId; });
            var instLabel = getInstName(data, r.institutionId);
            if (DocMgr) {
              DocMgr.downloadAttachment({
                filename: r.id + '_Recording_Summary.pdf',
                title: r.title,
                institutionName: instLabel,
                referenceId: r.id,
                category: 'Virtual Inspection Recording Manifest (Simulated)',
                metaPairs: [
                  { label: 'Institution', value: instLabel },
                  { label: 'Inspection ID', value: r.inspectionId || '-' },
                  { label: 'Session', value: r.sessionName },
                  { label: 'Date & Duration', value: r.recordingDate + ' / ' + r.duration },
                  { label: 'Recorded By', value: r.recordedBy },
                  { label: 'Access Control', value: r.accessScope }
                ],
                bodyLines: [
                  'Simulated Recording Reference: ' + r.urlRef,
                  'Session Notes: ' + (r.notes || 'Archived virtual inspection session.'),
                  'Findings: ' + ((parentVi && parentVi.findings) || 'Session findings logged in Virtual Inspection Workspace.'),
                  'Recommendations: ' + ((parentVi && parentVi.recommendations) || 'Pending final panel sign-off.')
                ],
                status: (parentVi && parentVi.status) || 'Archived'
              });
            }
          };
        });
        recBody.querySelectorAll('.rec-edit-btn').forEach(function (btn) {
          btn.onclick = function () { openRecordingModal(btn.getAttribute('data-id')); };
        });
        recBody.querySelectorAll('.rec-del-btn').forEach(function (btn) {
          btn.onclick = function () {
            var id = btn.getAttribute('data-id');
            App.confirmAction('Delete Recording Reference', 'Remove recording ' + id + ' from archive?', function () {
              Storage.update(function (d) {
                d.inspectionRecordings = (d.inspectionRecordings || []).filter(function (x) { return x.id !== id; });
              });
              App.showToast('Recording reference removed.', 'info');
              renderAll();
            });
          };
        });
      }

      renderWorkspace();
    }

    if (btnNewVi) btnNewVi.onclick = function () { openScheduleModal(''); };
    if (btnNewRec) btnNewRec.onclick = function () { openRecordingModal(''); };

    var schedForm = document.getElementById('viScheduleForm');
    if (schedForm) {
      schedForm.onsubmit = function (e) {
        e.preventDefault();
        var editId = document.getElementById('viEditId').value;
        var memberIds = [];
        document.querySelectorAll('.vi-panel-chk:checked').forEach(function (chk) { memberIds.push(chk.value); });
        if (!memberIds.length) { App.showToast('Select at least one panel member.', 'warning'); return; }
        var instId = document.getElementById('viInstId').value;
        var appId = document.getElementById('viAppId').value;
        var recId = editId || ('VI-' + String(Math.floor(100 + Math.random() * 899)));

        Storage.update(function (d) {
          d.virtualInspections = d.virtualInspections || [];
          var payload = {
            id: recId,
            title: document.getElementById('viTitle').value.trim(),
            institutionId: instId,
            applicationId: appId,
            mode: document.getElementById('viMode') ? document.getElementById('viMode').value : 'Online',
            venue: document.getElementById('viVenue') ? document.getElementById('viVenue').value.trim() : '',
            coordinator: document.getElementById('viCoordinator').value.trim(),
            panelMemberIds: memberIds,
            date: document.getElementById('viDate').value,
            startTime: document.getElementById('viStartTime').value,
            endTime: document.getElementById('viEndTime').value,
            timezone: document.getElementById('viTimezone').value,
            meetingLink: document.getElementById('viMeetingLink').value.trim(),
            status: document.getElementById('viStatus').value
          };
          if (editId) {
            var existing = d.virtualInspections.find(function (x) { return x.id === editId; });
            if (existing) {
              Object.assign(existing, payload);
              existing.activityLogs = existing.activityLogs || [];
              existing.activityLogs.push({ date: new Date().toISOString().slice(0, 16).replace('T', ' '), actor: session.displayName, action: 'Updated schedule details' });
            }
          } else {
            payload.agenda = [
              { time: payload.startTime, session: 'Opening Leadership Briefing', lead: payload.coordinator, status: 'Scheduled' },
              { time: '11:00', session: 'Faculty & Curriculum Assurance Review', lead: getReviewerName(d, memberIds[0]), status: 'Scheduled' }
            ];
            payload.criteriaObservations = {};
            payload.evidenceUploads = [];
            payload.findings = '';
            payload.recommendations = '';
            payload.activityLogs = [{ date: new Date().toISOString().slice(0, 16).replace('T', ' '), actor: session.displayName, action: 'Created virtual inspection schedule' }];
            d.virtualInspections.unshift(payload);
          }
        });
        selectedInspectionId = recId;
        if (scheduleModal) scheduleModal.hide();
        App.showToast('Virtual inspection schedule saved.', 'success');
        renderAll();
      };
    }

    var recForm = document.getElementById('viRecordingForm');
    if (recForm) {
      recForm.onsubmit = function (e) {
        e.preventDefault();
        var editId = document.getElementById('recEditId').value;
        var viSel = document.getElementById('recInspectionId');
        var viId = viSel ? viSel.value : '';
        var instId = viSel && viSel.selectedOptions[0] ? viSel.selectedOptions[0].getAttribute('data-inst') : '';
        Storage.update(function (d) {
          d.inspectionRecordings = d.inspectionRecordings || [];
          var payload = {
            id: editId || ('REC-' + String(Math.floor(100 + Math.random() * 899))),
            title: document.getElementById('recTitle').value.trim(),
            inspectionId: viId,
            institutionId: instId,
            sessionName: document.getElementById('recSessionName').value.trim(),
            recordingDate: document.getElementById('recDate').value,
            duration: document.getElementById('recDuration').value.trim(),
            recordedBy: document.getElementById('recRecordedBy').value.trim(),
            urlRef: document.getElementById('recUrlRef').value.trim(),
            accessScope: document.getElementById('recAccessScope').value,
            notes: document.getElementById('recNotes').value.trim()
          };
          if (editId) {
            var existing = d.inspectionRecordings.find(function (x) { return x.id === editId; });
            if (existing) Object.assign(existing, payload);
          } else {
            d.inspectionRecordings.unshift(payload);
          }
        });
        if (recModal) recModal.hide();
        App.showToast('Inspection recording reference saved.', 'success');
        renderAll();
      };
    }

    var sIn = document.getElementById('viSearchInput');
    var modeSel = document.getElementById('viModeFilter');
    var stSel = document.getElementById('viStatusFilter');
    if (sIn) sIn.addEventListener('input', renderAll);
    if (modeSel) modeSel.addEventListener('change', renderAll);
    if (stSel) stSel.addEventListener('change', renderAll);

    var viCsvBtn = document.getElementById('viExportCsvBtn');
    if (viCsvBtn) {
      viCsvBtn.onclick = function () {
        var data = Storage.getData();
        var rows = getVisibleInspections(data).map(function (v) {
          return [v.id, v.title, getInstName(data, v.institutionId), v.applicationId || '', v.date, v.startTime + '-' + v.endTime, v.coordinator, v.status];
        });
        App.exportToCSV('ACBSP_Virtual_Inspections.csv', ['ID', 'Title', 'Institution', 'Application', 'Date', 'Window', 'Coordinator', 'Status'], rows);
      };
    }

    renderAll();
  }

  // =========================================================================
  // 2. COUNTRY-WIDE ACCREDITED INSTITUTIONS DASHBOARD
  // =========================================================================
  function initNationalDashboard() {
    var session = App.initShell({
      portalType: 'admin',
      activePage: 'national-dashboard',
      pageTitle: 'Country-Wide Accredited Institutions Dashboard',
      breadcrumbs: ['National Accreditation Dashboard']
    });
    if (!session) return;

    var countryInput = document.getElementById('natFilterCountry');
    var stateSel = document.getElementById('natFilterState');
    var statusSel = document.getElementById('natFilterStatus');
    var typeSel = document.getElementById('natFilterType');
    var yearSel = document.getElementById('natFilterYear');
    var qInput = document.getElementById('natSearchInput');

    function populateFilterOptions(data) {
      var insts = data.institutions || [];
      var states = {};
      var types = {};
      var years = {};
      insts.forEach(function (i) {
        if (i.state) states[i.state] = true;
        if (i.type) types[i.type] = true;
        if (i.accreditationStartDate) years[i.accreditationStartDate.slice(0, 4)] = true;
        if (i.registrationDate) years[i.registrationDate.slice(0, 4)] = true;
      });
      if (stateSel) {
        stateSel.innerHTML = '<option value="">All States / Provinces</option>' +
          Object.keys(states).sort().map(function (s) { return '<option value="' + App.escapeHtml(s) + '">' + App.escapeHtml(s) + '</option>'; }).join('');
      }
      if (typeSel) {
        typeSel.innerHTML = '<option value="">All Institution Types</option>' +
          Object.keys(types).sort().map(function (t) { return '<option value="' + App.escapeHtml(t) + '">' + App.escapeHtml(t) + '</option>'; }).join('');
      }
      if (yearSel) {
        yearSel.innerHTML = '<option value="">All Years</option>' +
          Object.keys(years).sort().reverse().map(function (y) { return '<option value="' + y + '">' + y + '</option>'; }).join('');
      }
    }

    function getFilteredInstitutions(data) {
      var c = countryInput ? countryInput.value.trim().toLowerCase() : '';
      var s = stateSel ? stateSel.value : '';
      var st = statusSel ? statusSel.value : '';
      var t = typeSel ? typeSel.value : '';
      var y = yearSel ? yearSel.value : '';
      var q = qInput ? qInput.value.trim().toLowerCase() : '';
      return (data.institutions || []).filter(function (inst) {
        if (c && (inst.country || '').toLowerCase().indexOf(c) === -1) return false;
        if (s && inst.state !== s) return false;
        if (st && inst.accreditationStatus !== st) return false;
        if (t && inst.type !== t) return false;
        if (y) {
          var ay = (inst.accreditationStartDate || inst.registrationDate || '').slice(0, 4);
          if (ay !== y) return false;
        }
        if (q && (inst.name + ' ' + inst.code + ' ' + (inst.city || '') + ' ' + (inst.state || '')).toLowerCase().indexOf(q) === -1) return false;
        return true;
      });
    }

    function refreshDashboard() {
      var data = Storage.getData();
      var list = getFilteredInstitutions(data);
      var todayRef = new Date('2026-12-31');
      var soonLimit = new Date('2027-12-31');

      var accredited = list.filter(function (i) { return i.accreditationStatus === 'Accredited'; }).length;
      var underEval = list.filter(function (i) { return i.accreditationStatus === 'Under Review'; }).length;
      var pending = list.filter(function (i) { return i.accreditationStatus === 'Pending'; }).length;
      var expired = list.filter(function (i) { return i.accreditationStatus === 'Expired'; }).length;
      var expiringSoon = list.filter(function (i) {
        if (i.accreditationStatus !== 'Accredited' || !i.accreditationExpiryDate) return false;
        var exp = new Date(i.accreditationExpiryDate);
        return exp >= todayRef && exp <= soonLimit;
      }).length;

      renderKpiCards(document.getElementById('natKpiRow'), 'col-12 col-sm-6 col-lg-4', [
        { label: 'Total Registered Institutions', val: list.length, icon: 'bi-building-fill', bg: 'bg-navy-soft' },
        { label: 'Total Accredited Institutions', val: accredited, icon: 'bi-patch-check-fill', bg: 'bg-success-subtle text-success' },
        { label: 'Under Evaluation', val: underEval, icon: 'bi-hourglass-split', bg: 'bg-info-subtle text-info-emphasis' },
        { label: 'Applications Pending', val: pending, icon: 'bi-clock-fill', bg: 'bg-warning-subtle text-warning-emphasis' },
        { label: 'Accreditation Expiring Soon', val: expiringSoon, icon: 'bi-exclamation-triangle-fill', bg: 'bg-teal-soft' },
        { label: 'Accreditation Expired', val: expired, icon: 'bi-x-octagon-fill', bg: 'bg-danger-subtle text-danger' }
      ]);

      var countryCounts = {};
      list.forEach(function (i) {
        var key = i.country || 'Unspecified';
        if (!countryCounts[key]) countryCounts[key] = { acc: 0, total: 0 };
        countryCounts[key].total++;
        if (i.accreditationStatus === 'Accredited') countryCounts[key].acc++;
      });
      var cLabels = Object.keys(countryCounts);
      renderChart('natChartCountry', {
        type: 'bar',
        data: {
          labels: cLabels,
          datasets: [
            { label: 'Accredited', data: cLabels.map(function (k) { return countryCounts[k].acc; }), backgroundColor: '#12B8AD', borderRadius: 6 },
            { label: 'Total Registered', data: cLabels.map(function (k) { return countryCounts[k].total; }), backgroundColor: '#071B32', borderRadius: 6 }
          ]
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
      });

      var stateCounts = {};
      list.forEach(function (i) {
        var key = (i.state || 'Other') + (i.country ? ' (' + i.country.slice(0, 2).toUpperCase() + ')' : '');
        stateCounts[key] = (stateCounts[key] || 0) + 1;
      });
      var sLabels = Object.keys(stateCounts);
      renderChart('natChartState', {
        type: 'bar',
        data: {
          labels: sLabels,
          datasets: [{ label: 'Institutions', data: sLabels.map(function (k) { return stateCounts[k]; }), backgroundColor: '#087EAA', borderRadius: 5 }]
        },
        options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, scales: { x: { beginAtZero: true, ticks: { stepSize: 1 } } } }
      });

      var stCounts = {};
      list.forEach(function (i) { stCounts[i.accreditationStatus] = (stCounts[i.accreditationStatus] || 0) + 1; });
      var stLabels = Object.keys(stCounts);
      renderChart('natChartStatus', {
        type: 'doughnut',
        data: {
          labels: stLabels,
          datasets: [{ data: stLabels.map(function (k) { return stCounts[k]; }), backgroundColor: ['#10B981', '#087EAA', '#F59E0B', '#EF4444', '#64748B'] }]
        },
        options: { responsive: true, maintainAspectRatio: false }
      });

      var tpCounts = {};
      list.forEach(function (i) { tpCounts[i.type] = (tpCounts[i.type] || 0) + 1; });
      var tpLabels = Object.keys(tpCounts);
      renderChart('natChartType', {
        type: 'pie',
        data: {
          labels: tpLabels,
          datasets: [{ data: tpLabels.map(function (k) { return tpCounts[k]; }), backgroundColor: ['#071B32', '#12B8AD', '#3B82F6', '#8B5CF6', '#EC4899'] }]
        },
        options: { responsive: true, maintainAspectRatio: false }
      });

      var yrMap = {};
      ['2022', '2023', '2024', '2025', '2026'].forEach(function (y) { yrMap[y] = { reg: 0, newAcc: 0 }; });
      list.forEach(function (i) {
        var rYr = (i.registrationDate || '').slice(0, 4);
        if (rYr && yrMap[rYr] !== undefined) yrMap[rYr].reg++;
        if (i.accreditationStatus === 'Accredited' && i.accreditationStartDate) {
          var aYr = i.accreditationStartDate.slice(0, 4);
          if (yrMap[aYr] !== undefined) yrMap[aYr].newAcc++;
        }
      });
      var yLabels = Object.keys(yrMap).sort();
      var cum = 0;
      var cumData = yLabels.map(function (y) { cum += yrMap[y].reg; return cum; });
      renderChart('natChartGrowth', {
        type: 'line',
        data: {
          labels: yLabels,
          datasets: [{ label: 'Cumulative Registered Institutions', data: cumData, borderColor: '#071B32', backgroundColor: 'rgba(18,184,173,0.18)', fill: true, tension: 0.3 }]
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
      });
      renderChart('natChartNewTrend', {
        type: 'bar',
        data: {
          labels: yLabels,
          datasets: [{ label: 'Newly Accredited Institutions', data: yLabels.map(function (y) { return yrMap[y].newAcc; }), backgroundColor: '#12B8AD', borderRadius: 6 }]
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
      });

      var tbody = document.getElementById('natTableBody');
      if (tbody) {
        tbody.innerHTML = list.length ? list.map(function (i) {
          return '<tr>' +
            '<td class="fw-semibold text-navy text-nowrap">' + App.escapeHtml(i.code) + '</td>' +
            '<td><div class="fw-semibold">' + App.escapeHtml(i.name) + '</div><small class="text-muted">' + App.escapeHtml(i.website || '') + '</small></td>' +
            '<td><div class="fw-semibold">' + App.escapeHtml(i.country || '-') + '</div><small class="text-muted">' + App.escapeHtml((i.city || '') + (i.state ? ', ' + i.state : '') + (i.postalCode ? ' ' + i.postalCode : '')) + '</small></td>' +
            '<td>' + App.escapeHtml(i.type) + '</td>' +
            '<td>' + App.escapeHtml(i.accreditationCategory || 'Standard Business') + '</td>' +
            '<td class="text-nowrap small">' + (i.accreditationStartDate ? App.escapeHtml(i.accreditationStartDate + ' to ' + i.accreditationExpiryDate) : '<span class="text-muted">Not awarded</span>') + '</td>' +
            '<td class="text-nowrap">' + App.statusBadge(i.accreditationStatus) + '</td>' +
            '<td class="text-end text-nowrap"><div class="table-action-group"><button type="button" class="btn btn-xs btn-outline-primary nat-view-inst" data-id="' + App.escapeHtml(i.id) + '"><i class="bi bi-eye-fill"></i>Details</button></div></td>' +
          '</tr>';
        }).join('') : '<tr><td colspan="8" class="text-center text-muted py-4">No institutions match the selected geographic or accreditation filters.</td></tr>';

        tbody.querySelectorAll('.nat-view-inst').forEach(function (btn) {
          btn.onclick = function () {
            var inst = list.find(function (x) { return x.id === btn.getAttribute('data-id'); });
            if (!inst) return;
            var histRows = (inst.accreditationHistory || []).length
              ? (inst.accreditationHistory || []).map(function (h) {
                  return '<tr><td>' + App.escapeHtml(h.cycle) + '</td><td>' + App.escapeHtml(h.framework) + '</td><td>' + App.statusBadge(h.status) + '</td><td class="fw-bold">' + (h.score || '-') + '%</td><td>' + App.escapeHtml(h.validUntil || '-') + '</td></tr>';
                }).join('')
              : '<tr><td colspan="5" class="text-muted text-center">No prior accreditation cycle recorded.</td></tr>';
            App.openDetailModal(inst.name + ' (' + inst.code + ')',
              '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 p-2 bg-light border rounded mb-3 small">' +
                '<div><strong>' + App.escapeHtml(inst.type) + '</strong> &bull; ' + App.escapeHtml(inst.accreditationCategory || 'Business Accreditation') + '</div>' +
                '<div>' + App.statusBadge(inst.accreditationStatus) + '</div>' +
              '</div>' +
              '<div class="row g-2 small mb-3">' +
                '<div class="col-md-6"><strong>Country:</strong> ' + App.escapeHtml(inst.country || '-') + '</div>' +
                '<div class="col-md-6"><strong>State / Province:</strong> ' + App.escapeHtml(inst.state || '-') + '</div>' +
                '<div class="col-md-6"><strong>City &amp; Postal:</strong> ' + App.escapeHtml((inst.city || '-') + ' ' + (inst.postalCode || '')) + '</div>' +
                '<div class="col-md-6"><strong>Established:</strong> ' + App.escapeHtml(inst.establishedYear || '-') + '</div>' +
                '<div class="col-12"><strong>Address:</strong> ' + App.escapeHtml(inst.address || inst.location || '-') + '</div>' +
                '<div class="col-md-6"><strong>Contact Person:</strong> ' + App.escapeHtml(inst.contactPerson || '-') + '</div>' +
                '<div class="col-md-6"><strong>Coordinator:</strong> ' + App.escapeHtml(inst.coordinator || '-') + '</div>' +
                '<div class="col-md-6"><strong>Email / Phone:</strong> ' + App.escapeHtml((inst.email || '-') + ' | ' + (inst.phone || '-')) + '</div>' +
                '<div class="col-md-6"><strong>Website:</strong> ' + App.escapeHtml(inst.website || '-') + '</div>' +
                '<div class="col-md-6"><strong>Students / Faculty:</strong> ' + App.escapeHtml((inst.studentStrength || 0) + ' / ' + (inst.facultyStrength || 0)) + '</div>' +
                '<div class="col-md-6"><strong>Validity:</strong> ' + App.escapeHtml((inst.accreditationStartDate || '-') + ' to ' + (inst.accreditationExpiryDate || '-')) + '</div>' +
                '<div class="col-12"><strong>Programs Offered:</strong> ' + App.escapeHtml((inst.programsOffered || []).join(', ') || '-') + '</div>' +
              '</div>' +
              '<h6 class="fw-bold text-navy small mb-2">Accreditation Cycle History</h6>' +
              '<div class="table-responsive"><table class="table table-sm table-bordered mb-0"><thead><tr><th>Cycle</th><th>Framework</th><th>Status</th><th>Score</th><th>Valid Until</th></tr></thead><tbody>' + histRows + '</tbody></table></div>'
            );
          };
        });
      }
    }

    var initData = Storage.getData();
    populateFilterOptions(initData);
    if (countryInput) App.initSearchableCountry(countryInput, refreshDashboard);
    if (qInput) qInput.addEventListener('input', refreshDashboard);
    [stateSel, statusSel, typeSel, yearSel].forEach(function (el) {
      if (el) el.addEventListener('change', refreshDashboard);
    });
    var resetBtn = document.getElementById('natFilterResetBtn');
    if (resetBtn) {
      resetBtn.onclick = function () {
        if (countryInput) countryInput.value = '';
        if (qInput) qInput.value = '';
        if (stateSel) stateSel.value = '';
        if (statusSel) statusSel.value = '';
        if (typeSel) typeSel.value = '';
        if (yearSel) yearSel.value = '';
        refreshDashboard();
      };
    }
    var csvBtn = document.getElementById('natExportCsvBtn');
    if (csvBtn) {
      csvBtn.onclick = function () {
        var rows = getFilteredInstitutions(Storage.getData()).map(function (i) {
          return [i.code, i.name, i.country || '', i.state || '', i.city || '', i.postalCode || '', i.type, i.accreditationCategory || '', i.accreditationStatus, i.accreditationStartDate || '', i.accreditationExpiryDate || '', i.website || ''];
        });
        App.exportToCSV('ACBSP_National_Institutions.csv', ['Code', 'Institution', 'Country', 'State', 'City', 'Postal Code', 'Type', 'Category', 'Status', 'Start Date', 'Expiry Date', 'Website'], rows);
      };
    }
    refreshDashboard();
  }

  // =========================================================================
  // 3. COMMUNICATION & BROADCAST MANAGEMENT
  // =========================================================================
  function initCommunication() {
    var session = App.initShell({
      portalType: 'admin',
      activePage: 'communication',
      pageTitle: 'Communication & Broadcast Management',
      breadcrumbs: ['Communication Management']
    });
    if (!session) return;

    var tplModalEl = document.getElementById('commTemplateModal');
    var tplModal = tplModalEl ? new bootstrap.Modal(tplModalEl) : null;

    var targetTypeSel = document.getElementById('commSelectionType');
    var subFilterBox = document.getElementById('commTargetSubFilter');
    var matchedBox = document.getElementById('commMatchedPreview');
    var tplSelect = document.getElementById('commTemplateSelect');

    function computeMatchedInstitutions(data) {
      var insts = data.institutions || [];
      var apps = data.applications || [];
      var subs = data.subscriptions || [];
      var mode = targetTypeSel ? targetTypeSel.value : 'institution';

      if (mode === 'institution') {
        var scope = document.getElementById('commInstScope') ? document.getElementById('commInstScope').value : 'all';
        if (scope === 'all') return { label: 'All Registered Institutions', list: insts };
        if (scope === 'selected') {
          var chosen = [];
          document.querySelectorAll('.comm-inst-chk:checked').forEach(function (chk) { chosen.push(chk.value); });
          return { label: chosen.length + ' Selected Institution(s)', list: insts.filter(function (i) { return chosen.indexOf(i.id) !== -1; }) };
        }
        if (scope === 'country') {
          var countryVal = (document.getElementById('commSubCountry') ? document.getElementById('commSubCountry').value.trim().toLowerCase() : '');
          return { label: 'Country: ' + (countryVal || 'All'), list: insts.filter(function (i) { return !countryVal || (i.country || '').toLowerCase().indexOf(countryVal) !== -1; }) };
        }
        if (scope === 'state') {
          var stVal = (document.getElementById('commSubState') ? document.getElementById('commSubState').value : '');
          return { label: 'State: ' + (stVal || 'All'), list: insts.filter(function (i) { return !stVal || i.state === stVal; }) };
        }
        if (scope === 'category') {
          var catVal = (document.getElementById('commSubCategory') ? document.getElementById('commSubCategory').value : '');
          return { label: 'Category: ' + (catVal || 'All'), list: insts.filter(function (i) { return !catVal || i.type === catVal; }) };
        }
      } else if (mode === 'stage') {
        var stage = document.getElementById('commAppStageSelect') ? document.getElementById('commAppStageSelect').value : '';
        var matched = insts.filter(function (inst) {
          if (stage === 'Newly Registered') return !apps.some(function (a) { return a.institutionId === inst.id; });
          if (stage === 'Application Draft') return apps.some(function (a) { return a.institutionId === inst.id && a.status === 'Draft'; });
          if (stage === 'Application Submitted') return apps.some(function (a) { return a.institutionId === inst.id && a.status === 'Submitted'; });
          if (stage === 'Under Initial Review') return apps.some(function (a) { return a.institutionId === inst.id && (a.status === 'Admin Verification' || a.status === 'Documentation Review'); });
          if (stage === 'Under Evaluation') return apps.some(function (a) { return a.institutionId === inst.id && (a.status === 'Self-Assessment' || a.status === 'Panel Review') || inst.accreditationStatus === 'Under Review'; });
          if (stage === 'Inspection Scheduled') return (data.virtualInspections || []).some(function (v) { return v.institutionId === inst.id && (v.status === 'Scheduled' || v.status === 'In Progress'); });
          if (stage === 'Inspection Completed') return (data.virtualInspections || []).some(function (v) { return v.institutionId === inst.id && v.status === 'Completed'; });
          if (stage === 'Awaiting Final Decision') return apps.some(function (a) { return a.institutionId === inst.id && a.status === 'Final Evaluation'; });
          if (stage === 'Accredited') return inst.accreditationStatus === 'Accredited';
          if (stage === 'Renewal Due') return inst.accreditationStatus === 'Expired' || subs.some(function (s) { return s.institutionId === inst.id && s.status === 'Renewal Due'; });
          return false;
        });
        return { label: 'Stage: ' + stage, list: matched };
      } else if (mode === 'membership') {
        var mStatus = document.getElementById('commMembershipSelect') ? document.getElementById('commMembershipSelect').value : '';
        var mMatched = insts.filter(function (inst) {
          if (inst.membershipStatus === mStatus) return true;
          return subs.some(function (s) {
            if (s.institutionId !== inst.id) return false;
            if (mStatus === 'Active Membership') return s.status === 'Active';
            if (mStatus === 'Pending Membership') return s.status === 'Pending Payment' || s.status === 'New';
            if (mStatus === 'Expired Membership') return s.status === 'Expired';
            if (mStatus === 'Membership Renewal Due') return s.status === 'Renewal Due';
            return false;
          });
        });
        return { label: 'Membership: ' + mStatus, list: mMatched };
      }
      return { label: 'All Registered Institutions', list: insts };
    }

    function updateMatchedBadge() {
      if (!matchedBox) return;
      var data = Storage.getData();
      var res = computeMatchedInstitutions(data);
      matchedBox.innerHTML = '<div class="small fw-semibold text-navy mb-1">Matched Recipients: <span class="badge bg-teal text-white">' + res.list.length + ' Institution(s)</span></div>' +
        '<div class="small text-muted">' + (res.list.length ? res.list.map(function (i) { return App.escapeHtml(i.name); }).join(' &bull; ') : 'No institutions match this audience rule.') + '</div>';
    }

    function renderTargetSubFilters() {
      if (!subFilterBox) return;
      var data = Storage.getData();
      var insts = data.institutions || [];
      var mode = targetTypeSel ? targetTypeSel.value : 'institution';
      if (mode === 'institution') {
        var states = {};
        var types = {};
        insts.forEach(function (i) { if (i.state) states[i.state] = true; if (i.type) types[i.type] = true; });
        subFilterBox.innerHTML =
          '<select id="commInstScope" class="form-select form-select-sm mb-2">' +
            '<option value="all">All Registered Institutions</option>' +
            '<option value="selected">Selected Institutions (Checklist)</option>' +
            '<option value="country">Filter by Country</option>' +
            '<option value="state">Filter by State / Province</option>' +
            '<option value="category">Filter by Institution Category</option>' +
          '</select>' +
          '<div id="commInstScopeExtra"></div>';
        var scopeSel = document.getElementById('commInstScope');
        var extra = document.getElementById('commInstScopeExtra');
        function drawExtra() {
          var v = scopeSel.value;
          if (v === 'selected') {
            extra.innerHTML = '<div class="border rounded p-2 bg-light" style="max-height:130px;overflow-y:auto;">' + insts.map(function (i) {
              return '<label class="form-check small mb-1"><input type="checkbox" class="form-check-input comm-inst-chk" value="' + App.escapeHtml(i.id) + '" checked> ' + App.escapeHtml(i.name) + '</label>';
            }).join('') + '</div>';
            extra.querySelectorAll('.comm-inst-chk').forEach(function (c) { c.onchange = updateMatchedBadge; });
          } else if (v === 'country') {
            extra.innerHTML = '<input type="text" id="commSubCountry" class="form-control form-control-sm" placeholder="Search country (e.g. United States, India)">';
            App.initSearchableCountry(document.getElementById('commSubCountry'), updateMatchedBadge);
          } else if (v === 'state') {
            extra.innerHTML = '<select id="commSubState" class="form-select form-select-sm"><option value="">All States</option>' +
              Object.keys(states).sort().map(function (s) { return '<option value="' + App.escapeHtml(s) + '">' + App.escapeHtml(s) + '</option>'; }).join('') + '</select>';
            document.getElementById('commSubState').onchange = updateMatchedBadge;
          } else if (v === 'category') {
            extra.innerHTML = '<select id="commSubCategory" class="form-select form-select-sm"><option value="">All Categories</option>' +
              Object.keys(types).sort().map(function (t) { return '<option value="' + App.escapeHtml(t) + '">' + App.escapeHtml(t) + '</option>'; }).join('') + '</select>';
            document.getElementById('commSubCategory').onchange = updateMatchedBadge;
          } else {
            extra.innerHTML = '';
          }
          updateMatchedBadge();
        }
        scopeSel.onchange = drawExtra;
        drawExtra();
      } else if (mode === 'stage') {
        var stages = ['Newly Registered', 'Application Draft', 'Application Submitted', 'Under Initial Review', 'Under Evaluation', 'Inspection Scheduled', 'Inspection Completed', 'Awaiting Final Decision', 'Accredited', 'Renewal Due'];
        subFilterBox.innerHTML = '<select id="commAppStageSelect" class="form-select form-select-sm">' +
          stages.map(function (s) { return '<option value="' + App.escapeHtml(s) + '">' + App.escapeHtml(s) + '</option>'; }).join('') +
        '</select>';
        document.getElementById('commAppStageSelect').onchange = updateMatchedBadge;
        updateMatchedBadge();
      } else {
        var mList = ['Active Membership', 'Pending Membership', 'Expired Membership', 'Membership Renewal Due'];
        subFilterBox.innerHTML = '<select id="commMembershipSelect" class="form-select form-select-sm">' +
          mList.map(function (m) { return '<option value="' + App.escapeHtml(m) + '">' + App.escapeHtml(m) + '</option>'; }).join('') +
        '</select>';
        document.getElementById('commMembershipSelect').onchange = updateMatchedBadge;
        updateMatchedBadge();
      }
    }

    function refreshTemplateDropdown(data) {
      if (!tplSelect) return;
      tplSelect.innerHTML = '<option value="">-- Select Reusable Template --</option>' +
        (data.commTemplates || []).map(function (t) {
          return '<option value="' + App.escapeHtml(t.id) + '">' + App.escapeHtml(t.name + ' [' + t.channel + ']') + '</option>';
        }).join('');
    }

    function getFilteredHistory(data) {
      var comms = data.communications || [];
      var chF = document.getElementById('commHistoryChannel') ? document.getElementById('commHistoryChannel').value : '';
      var stF = document.getElementById('commHistoryStatus') ? document.getElementById('commHistoryStatus').value : '';
      var qF = document.getElementById('commSearchInput') ? document.getElementById('commSearchInput').value.trim().toLowerCase() : '';
      return comms.filter(function (c) {
        if (chF && c.channel !== chF) return false;
        if (stF && c.status !== stF) return false;
        if (qF && (c.id + ' ' + c.subject + ' ' + c.targetLabel).toLowerCase().indexOf(qF) === -1) return false;
        return true;
      });
    }

    function renderAll() {
      var data = Storage.getData();
      var comms = data.communications || [];
      refreshTemplateDropdown(data);

      var sms = comms.filter(function (c) { return c.channel === 'SMS'; }).length;
      var wa = comms.filter(function (c) { return c.channel === 'WhatsApp'; }).length;
      var em = comms.filter(function (c) { return c.channel === 'Email'; }).length;
      var deliv = comms.reduce(function (s, c) { return s + (c.deliveredCount || 0); }, 0);
      var fail = comms.reduce(function (s, c) { return s + (c.failedCount || 0); }, 0);
      var sched = comms.filter(function (c) { return c.status === 'Scheduled'; }).length;

      renderKpiCards(document.getElementById('commKpiRow'), 'col-12 col-sm-6 col-lg-4', [
        { label: 'Total Campaigns', val: comms.length, icon: 'bi-megaphone-fill', bg: 'bg-navy-soft' },
        { label: 'SMS Sent', val: sms, icon: 'bi-chat-dots-fill', bg: 'bg-primary-subtle text-primary' },
        { label: 'WhatsApp Sent', val: wa, icon: 'bi-whatsapp', bg: 'bg-success-subtle text-success' },
        { label: 'Emails Sent', val: em, icon: 'bi-envelope-fill', bg: 'bg-info-subtle text-info-emphasis' },
        { label: 'Delivered / Failed', val: deliv + ' / ' + fail, icon: 'bi-check-circle-fill', bg: 'bg-teal-soft' },
        { label: 'Scheduled Campaigns', val: sched, icon: 'bi-clock-fill', bg: 'bg-warning-subtle text-warning-emphasis' }
      ]);

      var filtered = getFilteredHistory(data);
      var tbody = document.getElementById('commHistoryBody');
      if (tbody) {
        tbody.innerHTML = filtered.length ? filtered.map(function (c) {
          return '<tr>' +
            '<td class="fw-semibold text-navy text-nowrap">' + App.escapeHtml(c.id) + '</td>' +
            '<td class="text-nowrap"><span class="badge bg-primary-subtle text-primary">' + App.escapeHtml(c.channel) + '</span></td>' +
            '<td><div class="fw-semibold">' + App.escapeHtml(c.targetLabel) + '</div><small class="text-muted">' + c.recipientCount + ' recipients</small></td>' +
            '<td>' + App.escapeHtml(c.subject) + '</td>' +
            '<td class="text-nowrap small">' + App.escapeHtml(c.scheduledAt) + '</td>' +
            '<td class="small text-nowrap"><span class="text-success fw-semibold">' + (c.deliveredCount || 0) + ' ok</span> / <span class="text-warning">' + (c.pendingCount || 0) + ' pend</span> / <span class="text-danger">' + (c.failedCount || 0) + ' fail</span></td>' +
            '<td class="text-nowrap">' + App.statusBadge(c.status) + '</td>' +
            '<td class="text-end text-nowrap"><div class="table-action-group">' +
              '<button type="button" class="btn btn-xs btn-outline-primary comm-view-btn" data-id="' + App.escapeHtml(c.id) + '" title="View Message"><i class="bi bi-eye-fill"></i></button>' +
              (c.status !== 'Delivered' ? '<button type="button" class="btn btn-xs btn-outline-teal comm-dispatch-btn" data-id="' + App.escapeHtml(c.id) + '" title="Dispatch / Retry Now"><i class="bi bi-send-fill"></i></button>' : '') +
              '<button type="button" class="btn btn-xs btn-outline-danger comm-del-btn" data-id="' + App.escapeHtml(c.id) + '" title="Delete"><i class="bi bi-trash-fill"></i></button>' +
            '</div></td>' +
          '</tr>';
        }).join('') : '<tr><td colspan="8" class="text-center text-muted py-4">No communications match your filter.</td></tr>';

        tbody.querySelectorAll('.comm-view-btn').forEach(function (btn) {
          btn.onclick = function () {
            var c = comms.find(function (x) { return x.id === btn.getAttribute('data-id'); });
            if (!c) return;
            var recNames = (c.recipientIds || []).map(function (rid) { return getInstName(data, rid); });
            App.openDetailModal('Campaign Detail — ' + c.id,
              '<div class="row g-2 small p-2 bg-light border rounded mb-3">' +
                '<div class="col-md-6"><strong>Channel:</strong> ' + App.escapeHtml(c.channel) + ' &bull; ' + App.statusBadge(c.status) + '</div>' +
                '<div class="col-md-6"><strong>Created By:</strong> ' + App.escapeHtml(c.createdBy || 'Administrator') + '</div>' +
                '<div class="col-md-6"><strong>Target Audience:</strong> ' + App.escapeHtml(c.targetLabel) + '</div>' +
                '<div class="col-md-6"><strong>Scheduled / Sent:</strong> ' + App.escapeHtml(c.scheduledAt) + '</div>' +
                '<div class="col-12"><strong>Delivery Summary:</strong> <span class="text-success fw-semibold">' + (c.deliveredCount || 0) + ' Delivered</span> &bull; <span class="text-warning">' + (c.pendingCount || 0) + ' Pending</span> &bull; <span class="text-danger">' + (c.failedCount || 0) + ' Failed</span></div>' +
                '<div class="col-12"><strong>Recipients (' + recNames.length + '):</strong> ' + (recNames.length ? recNames.map(function (n) { return '<span class="badge bg-white text-dark border me-1">' + App.escapeHtml(n) + '</span>'; }).join('') : 'All Institutions') + '</div>' +
              '</div>' +
              '<p class="fw-semibold mb-1">' + App.escapeHtml(c.subject) + '</p>' +
              '<div class="p-3 bg-light border rounded small" style="white-space:pre-wrap;">' + App.escapeHtml(c.message) + '</div>'
            );
          };
        });
        tbody.querySelectorAll('.comm-dispatch-btn').forEach(function (btn) {
          btn.onclick = function () {
            var id = btn.getAttribute('data-id');
            Storage.update(function (d) {
              var c = (d.communications || []).find(function (x) { return x.id === id; });
              if (c) {
                c.status = 'Delivered';
                c.deliveredCount = c.recipientCount || 1;
                c.pendingCount = 0;
                c.failedCount = 0;
              }
            });
            App.showToast('Simulated dispatch completed for campaign ' + id + '.', 'success');
            renderAll();
          };
        });
        tbody.querySelectorAll('.comm-del-btn').forEach(function (btn) {
          btn.onclick = function () {
            var id = btn.getAttribute('data-id');
            App.confirmAction('Delete Communication Log', 'Delete campaign ' + id + ' from history?', function () {
              Storage.update(function (d) {
                d.communications = (d.communications || []).filter(function (x) { return x.id !== id; });
              });
              App.showToast('Campaign deleted.', 'info');
              renderAll();
            });
          };
        });
      }

      var tplListEl = document.getElementById('commTemplateList');
      if (tplListEl) {
        tplListEl.innerHTML = (data.commTemplates || []).map(function (t) {
          return '<div class="d-flex justify-content-between align-items-center border-bottom py-2">' +
            '<div><div class="fw-semibold small">' + App.escapeHtml(t.name) + ' <span class="badge bg-secondary-subtle text-secondary">' + App.escapeHtml(t.channel) + '</span></div>' +
            '<div class="text-muted" style="font-size:0.75rem">' + App.escapeHtml(t.subject) + '</div></div>' +
            '<button type="button" class="btn btn-xs btn-outline-danger tpl-del-btn" data-id="' + App.escapeHtml(t.id) + '"><i class="bi bi-trash-fill"></i></button>' +
          '</div>';
        }).join('');
        tplListEl.querySelectorAll('.tpl-del-btn').forEach(function (btn) {
          btn.onclick = function () {
            var tid = btn.getAttribute('data-id');
            Storage.update(function (d) {
              d.commTemplates = (d.commTemplates || []).filter(function (x) { return x.id !== tid; });
            });
            renderAll();
          };
        });
      }
    }

    if (targetTypeSel) targetTypeSel.addEventListener('change', renderTargetSubFilters);
    if (tplSelect) {
      tplSelect.addEventListener('change', function () {
        var data = Storage.getData();
        var t = (data.commTemplates || []).find(function (x) { return x.id === tplSelect.value; });
        if (!t) return;
        document.getElementById('commChannel').value = t.channel;
        document.getElementById('commSubject').value = t.subject;
        document.getElementById('commMessage').value = t.body;
        App.showToast('Template loaded: ' + t.name, 'info');
      });
    }

    var previewBtn = document.getElementById('btnCommPreview');
    if (previewBtn) {
      previewBtn.onclick = function () {
        var data = Storage.getData();
        var res = computeMatchedInstitutions(data);
        var ch = document.getElementById('commChannel').value;
        var subj = document.getElementById('commSubject').value.trim() || '(No Subject)';
        var body = document.getElementById('commMessage').value.trim() || '(No Message)';
        App.openDetailModal('Communication Preview (' + ch + ')',
          '<div class="mb-2 small"><strong>Audience:</strong> ' + App.escapeHtml(res.label) + ' (' + res.list.length + ' recipients)</div>' +
          '<div class="border rounded p-3 bg-light">' +
            '<div class="fw-bold text-navy border-bottom pb-2 mb-2">' + App.escapeHtml(subj) + '</div>' +
            '<div style="white-space:pre-wrap;" class="small">' + App.escapeHtml(body) + '</div>' +
          '</div>' +
          '<p class="small text-muted mt-2 mb-0"><i class="bi bi-info-circle-fill me-1"></i>Prototype simulation: Actual ' + App.escapeHtml(ch) + ' delivery requires external provider integration.</p>'
        );
      };
    }

    var campForm = document.getElementById('commCampaignForm');
    if (campForm) {
      campForm.onsubmit = function (e) {
        e.preventDefault();
        var data = Storage.getData();
        var res = computeMatchedInstitutions(data);
        if (!res.list.length) { App.showToast('Select a target group with at least 1 recipient.', 'warning'); return; }
        var channel = document.getElementById('commChannel').value;
        var subject = document.getElementById('commSubject').value.trim();
        var message = document.getElementById('commMessage').value.trim();
        var schedDate = document.getElementById('commScheduleDate').value;
        var isScheduled = document.getElementById('commSendMode').value === 'scheduled';

        App.confirmAction(isScheduled ? 'Schedule Campaign' : 'Send Simulated Broadcast',
          (isScheduled ? 'Schedule ' : 'Dispatch simulated ') + channel + ' message "' + subject + '" to ' + res.list.length + ' institution(s)?',
          function () {
            Storage.update(function (d) {
              d.communications = d.communications || [];
              d.communications.unshift({
                id: 'COM-' + String(Math.floor(1000 + Math.random() * 8999)),
                channel: channel,
                subject: subject,
                message: message,
                selectionType: targetTypeSel.value,
                targetLabel: res.label,
                recipientIds: res.list.map(function (i) { return i.id; }),
                recipientCount: res.list.length,
                scheduledAt: isScheduled && schedDate ? schedDate.replace('T', ' ') : new Date().toISOString().slice(0, 16).replace('T', ' '),
                status: isScheduled ? 'Scheduled' : 'Delivered',
                deliveredCount: isScheduled ? 0 : res.list.length,
                pendingCount: isScheduled ? res.list.length : 0,
                failedCount: 0,
                createdBy: session.displayName
              });
            });
            Storage.logAudit(session.displayName, 'Communication', (isScheduled ? 'Scheduled ' : 'Broadcasted ') + channel + ' campaign: ' + subject);
            App.showToast(isScheduled ? 'Campaign scheduled successfully.' : 'Simulated broadcast delivered to ' + res.list.length + ' institution(s).', 'success');
            renderAll();
          }, 'btn-teal'
        );
      };
    }

    var btnOpenTpls = document.getElementById('btnOpenCommTemplates');
    if (btnOpenTpls && tplModal) btnOpenTpls.onclick = function () { tplModal.show(); };

    var tplForm = document.getElementById('commNewTemplateForm');
    if (tplForm) {
      tplForm.onsubmit = function (e) {
        e.preventDefault();
        Storage.update(function (d) {
          d.commTemplates = d.commTemplates || [];
          d.commTemplates.push({
            id: 'TPL-' + String(Math.floor(100 + Math.random() * 899)),
            name: document.getElementById('tplName').value.trim(),
            channel: document.getElementById('tplChannel').value,
            subject: document.getElementById('tplSubject').value.trim(),
            body: document.getElementById('tplBody').value.trim()
          });
        });
        tplForm.reset();
        App.showToast('Reusable communication template saved.', 'success');
        renderAll();
      };
    }

    var chH = document.getElementById('commHistoryChannel');
    var stH = document.getElementById('commHistoryStatus');
    var qH = document.getElementById('commSearchInput');
    if (chH) chH.addEventListener('change', renderAll);
    if (stH) stH.addEventListener('change', renderAll);
    if (qH) qH.addEventListener('input', renderAll);

    var commCsvBtn = document.getElementById('commExportCsvBtn');
    if (commCsvBtn) {
      commCsvBtn.onclick = function () {
        var rows = getFilteredHistory(Storage.getData()).map(function (c) {
          return [c.id, c.channel, c.targetLabel, c.recipientCount, c.subject, c.scheduledAt, c.deliveredCount, c.pendingCount, c.failedCount, c.status];
        });
        App.exportToCSV('ACBSP_Communication_History.csv', ['ID', 'Channel', 'Audience', 'Recipients', 'Subject', 'Date', 'Delivered', 'Pending', 'Failed', 'Status'], rows);
      };
    }

    renderTargetSubFilters();
    renderAll();
  }

  // =========================================================================
  // 4. SOCIAL MEDIA & ACCREDITATION PUBLICITY DASHBOARD
  // =========================================================================
  function initSocialMedia() {
    var session = App.initShell({
      portalType: 'admin',
      activePage: 'social-media',
      pageTitle: 'Social Media & Accreditation Publicity',
      breadcrumbs: ['Social Media Management']
    });
    if (!session) return;

    var previewMode = 'website';
    var uploadedLogoData = '';
    var uploadedImageData = '';

    var instSel = document.getElementById('socInstSelect');

    function populateInstitutions(data) {
      if (!instSel) return;
      var accredited = (data.institutions || []).filter(function (i) { return i.accreditationStatus === 'Accredited'; });
      var list = accredited.length ? accredited : (data.institutions || []);
      instSel.innerHTML = list.map(function (i) {
        return '<option value="' + App.escapeHtml(i.id) + '">' + App.escapeHtml(i.name + ' (' + (i.country || '') + ')') + '</option>';
      }).join('');
    }

    function autoFillFromInstitution(instId) {
      var data = Storage.getData();
      var inst = (data.institutions || []).find(function (i) { return i.id === instId; });
      if (!inst) return;
      document.getElementById('socCountry').value = inst.country || '';
      document.getElementById('socCategory').value = inst.accreditationCategory || 'Business School Accreditation';
      document.getElementById('socAwardDate').value = inst.accreditationStartDate || '2026-12-01';
      document.getElementById('socValidity').value = (inst.accreditationStartDate && inst.accreditationExpiryDate) ? (inst.accreditationStartDate.slice(0, 4) + ' - ' + inst.accreditationExpiryDate.slice(0, 4)) : '2026 - 2031';
      document.getElementById('socWebsite').value = inst.website || '';
      if (!document.getElementById('socEditId').value) {
        document.getElementById('socDescription').value = 'Awarded ACBSP institutional accreditation in recognition of excellence in business education and assurance of learning.';
        document.getElementById('socContent').value = 'Congratulations to ' + inst.name + ' (' + (inst.country || 'International') + ') on achieving ACBSP accreditation! #ACBSP #BusinessEducation #QualityAssurance';
      }
      updateLivePreview();
    }

    function getCheckedChannels() {
      var arr = [];
      document.querySelectorAll('.soc-channel-chk:checked').forEach(function (c) { arr.push(c.value); });
      return arr;
    }

    function updateLivePreview() {
      var box = document.getElementById('socLivePreviewBox');
      if (!box) return;
      var data = Storage.getData();
      var instId = instSel ? instSel.value : '';
      var inst = (data.institutions || []).find(function (i) { return i.id === instId; }) || { name: 'Institution Name' };
      var country = document.getElementById('socCountry').value || 'Country';
      var cat = document.getElementById('socCategory').value || 'Accredited Category';
      var validity = document.getElementById('socValidity').value || '5-Year Cycle';
      var awardDate = document.getElementById('socAwardDate').value || '2026-12-01';
      var website = document.getElementById('socWebsite').value || 'https://institution.edu';
      var desc = document.getElementById('socDescription').value || '';
      var content = document.getElementById('socContent').value || '';
      var channels = getCheckedChannels();

      var logoBadge = uploadedLogoData
        ? '<img src="' + uploadedLogoData + '" alt="Logo" class="rounded" style="width:48px;height:48px;object-fit:cover;">'
        : '<div class="rounded d-flex align-items-center justify-content-center fw-bold text-white flex-shrink-0" style="width:48px;height:48px;background:#071B32;">' + App.escapeHtml((inst.name || 'AC').slice(0, 3).toUpperCase()) + '</div>';

      var bannerHtml = uploadedImageData
        ? '<img src="' + uploadedImageData + '" alt="Banner" class="img-fluid rounded mb-2" style="max-height:150px;width:100%;object-fit:cover;">'
        : '<div class="rounded mb-2 p-3 text-white" style="background:linear-gradient(135deg,#071B32,#12B8AD);"><div class="small text-uppercase opacity-75">Official Accreditation Recognition</div><div class="fw-bold fs-6">' + App.escapeHtml(inst.name) + '</div><div class="small">' + App.escapeHtml(cat) + ' &bull; ' + App.escapeHtml(validity) + '</div></div>';

      if (previewMode === 'website') {
        box.innerHTML =
          '<div class="border rounded p-3 bg-white shadow-sm">' +
            bannerHtml +
            '<div class="d-flex align-items-center gap-2 mb-2">' + logoBadge +
              '<div class="min-w-0"><div class="fw-bold text-navy">' + App.escapeHtml(inst.name) + '</div><div class="small text-muted">' + App.escapeHtml(country) + ' &bull; Awarded ' + App.escapeHtml(awardDate) + '</div></div>' +
            '</div>' +
            '<p class="small mb-2">' + App.escapeHtml(desc) + '</p>' +
            '<div class="d-flex justify-content-between align-items-center border-top pt-2 small gap-2 flex-wrap">' +
              '<span class="text-teal fw-semibold text-truncate">' + App.escapeHtml(website) + '</span>' +
              '<span class="badge bg-success-subtle text-success">ACBSP Accredited</span>' +
            '</div>' +
          '</div>';
      } else {
        box.innerHTML =
          '<div class="border rounded p-3 bg-white shadow-sm">' +
            '<div class="d-flex justify-content-between align-items-center mb-2 gap-2">' +
              '<div class="d-flex align-items-center gap-2 min-w-0">' + logoBadge +
                '<div class="min-w-0"><div class="fw-bold small">ACBSP Accreditation Portal</div><div class="text-muted text-truncate" style="font-size:0.72rem">' + (previewMode === 'linkedin' ? 'LinkedIn Official Showcase' : 'Social Feed (' + channels.join(', ') + ')') + '</div></div>' +
              '</div>' +
              '<span class="badge bg-primary-subtle text-primary flex-shrink-0">Public Showcase</span>' +
            '</div>' +
            '<p class="small mb-2" style="white-space:pre-wrap;">' + App.escapeHtml(content) + '</p>' +
            bannerHtml +
            '<div class="d-flex justify-content-between text-muted small border-top pt-2">' +
              '<span><i class="bi bi-hand-thumbs-up-fill me-1"></i>Congratulate</span>' +
              '<span><i class="bi bi-share-fill me-1"></i>Share</span>' +
              '<span><i class="bi bi-globe-americas me-1"></i>' + App.escapeHtml(country) + '</span>' +
            '</div>' +
          '</div>';
      }
    }

    function saveAnnouncement(targetStatus) {
      var data = Storage.getData();
      var instId = instSel ? instSel.value : '';
      var inst = (data.institutions || []).find(function (i) { return i.id === instId; }) || { name: 'Institution' };
      var channels = getCheckedChannels();
      if (!channels.length) { App.showToast('Select at least one publishing channel.', 'warning'); return; }
      var schedDate = document.getElementById('socScheduleDate').value;
      if (targetStatus === 'Scheduled' && !schedDate) { App.showToast('Select a scheduled publication date.', 'warning'); return; }

      var commit = function () {
        var editId = document.getElementById('socEditId').value;
        Storage.update(function (d) {
          d.socialAnnouncements = d.socialAnnouncements || [];
          var payload = {
            id: editId || ('SOC-' + String(Math.floor(100 + Math.random() * 899))),
            institutionId: instId,
            institutionName: inst.name,
            country: document.getElementById('socCountry').value.trim(),
            logoText: inst.name.slice(0, 3).toUpperCase(),
            logoColor: '#071B32',
            logoDataUrl: uploadedLogoData,
            imageDataUrl: uploadedImageData,
            category: document.getElementById('socCategory').value.trim(),
            validity: document.getElementById('socValidity').value.trim(),
            awardDate: document.getElementById('socAwardDate').value,
            description: document.getElementById('socDescription').value.trim(),
            website: document.getElementById('socWebsite').value.trim(),
            imageLabel: inst.name + ' Recognition Banner',
            channels: channels,
            content: document.getElementById('socContent').value.trim(),
            status: targetStatus,
            scheduledDate: targetStatus === 'Scheduled' ? schedDate : '',
            publishedAt: targetStatus === 'Published' ? new Date().toISOString().slice(0, 10) : ''
          };
          if (editId) {
            var existing = d.socialAnnouncements.find(function (x) { return x.id === editId; });
            if (existing) Object.assign(existing, payload);
          } else {
            d.socialAnnouncements.unshift(payload);
          }
        });
        document.getElementById('socEditId').value = '';
        App.showToast('Announcement saved as ' + targetStatus + (targetStatus === 'Published' ? ' (Simulated)' : '') + '.', 'success');
        renderAll();
      };

      if (targetStatus === 'Published') {
        App.confirmAction('Simulate Public Publication', 'Publish accreditation announcement for ' + inst.name + ' to ' + channels.join(', ') + ' (simulated)?', commit, 'btn-teal');
      } else {
        commit();
      }
    }

    function renderAll() {
      var data = Storage.getData();
      var list = data.socialAnnouncements || [];
      var accreditedCount = (data.institutions || []).filter(function (i) { return i.accreditationStatus === 'Accredited'; }).length;
      var pubCount = list.filter(function (a) { return a.status === 'Published'; }).length;
      var draftCount = list.filter(function (a) { return a.status === 'Draft'; }).length;
      var schedCount = list.filter(function (a) { return a.status === 'Scheduled'; }).length;

      renderKpiCards(document.getElementById('socKpiRow'), 'col-12 col-sm-6 col-xl-3', [
        { label: 'Accredited Institutions', val: accreditedCount, icon: 'bi-award-fill', bg: 'bg-navy-soft' },
        { label: 'Published Announcements', val: pubCount, icon: 'bi-megaphone-fill', bg: 'bg-success-subtle text-success' },
        { label: 'Draft Announcements', val: draftCount, icon: 'bi-file-earmark-text-fill', bg: 'bg-secondary-subtle text-secondary' },
        { label: 'Scheduled Posts', val: schedCount, icon: 'bi-calendar2-week-fill', bg: 'bg-info-subtle text-info-emphasis' }
      ]);

      var showcaseEl = document.getElementById('socRecentShowcase');
      if (showcaseEl) {
        var pubList = list.filter(function (a) { return a.status === 'Published'; });
        showcaseEl.innerHTML = pubList.length ? pubList.map(function (a) {
          return '<div class="col-md-4"><div class="border rounded p-3 bg-light h-100 d-flex flex-column justify-content-between">' +
            '<div>' +
              '<div class="d-flex justify-content-between align-items-start gap-2 mb-1"><strong class="text-navy small">' + App.escapeHtml(a.institutionName) + '</strong>' + App.statusBadge(a.status) + '</div>' +
              '<div class="small text-muted mb-2">' + App.escapeHtml(a.country + ' • ' + a.category) + '</div>' +
              '<div class="small mb-2">' + App.escapeHtml(a.description.slice(0, 110)) + '</div>' +
            '</div>' +
            '<div>' + (a.channels || []).map(function (ch) { return '<span class="badge bg-primary-subtle text-primary me-1 mb-1">' + App.escapeHtml(ch) + '</span>'; }).join('') + '</div>' +
          '</div></div>';
        }).join('') : '<div class="col-12 text-muted small">No published announcements yet.</div>';
      }

      var stFilter = document.getElementById('socHistoryStatusFilter') ? document.getElementById('socHistoryStatusFilter').value : '';
      var qFilter = document.getElementById('socSearchInput') ? document.getElementById('socSearchInput').value.trim().toLowerCase() : '';
      var filtered = list.filter(function (a) {
        if (stFilter && a.status !== stFilter) return false;
        if (qFilter && (a.institutionName + ' ' + a.country + ' ' + a.category).toLowerCase().indexOf(qFilter) === -1) return false;
        return true;
      });
      var tbody = document.getElementById('socHistoryBody');
      if (tbody) {
        tbody.innerHTML = filtered.length ? filtered.map(function (a) {
          return '<tr>' +
            '<td class="fw-semibold">' + App.escapeHtml(a.institutionName) + '<div class="small text-muted">' + App.escapeHtml(a.country) + '</div></td>' +
            '<td>' + App.escapeHtml(a.category) + '<div class="small text-muted">' + App.escapeHtml(a.validity) + '</div></td>' +
            '<td>' + (a.channels || []).map(function (ch) { return '<span class="badge bg-info-subtle text-info-emphasis me-1 mb-1">' + App.escapeHtml(ch) + '</span>'; }).join('') + '</td>' +
            '<td class="text-nowrap small">' + App.escapeHtml(a.publishedAt || a.scheduledDate || a.awardDate) + '</td>' +
            '<td class="text-nowrap">' + App.statusBadge(a.status) + '</td>' +
            '<td class="text-end text-nowrap"><div class="table-action-group">' +
              '<button type="button" class="btn btn-xs btn-outline-primary soc-edit-btn" data-id="' + App.escapeHtml(a.id) + '" title="Edit"><i class="bi bi-pencil-fill"></i></button>' +
              (a.status !== 'Published' ? '<button type="button" class="btn btn-xs btn-outline-teal soc-pub-btn" data-id="' + App.escapeHtml(a.id) + '" title="Publish Now"><i class="bi bi-send-fill"></i></button>' : '') +
              '<button type="button" class="btn btn-xs btn-outline-danger soc-del-btn" data-id="' + App.escapeHtml(a.id) + '" title="Delete"><i class="bi bi-trash-fill"></i></button>' +
            '</div></td>' +
          '</tr>';
        }).join('') : '<tr><td colspan="6" class="text-center text-muted py-4">No announcements found.</td></tr>';

        tbody.querySelectorAll('.soc-edit-btn').forEach(function (btn) {
          btn.onclick = function () {
            var a = list.find(function (x) { return x.id === btn.getAttribute('data-id'); });
            if (!a) return;
            document.getElementById('socEditId').value = a.id;
            if (instSel) instSel.value = a.institutionId;
            document.getElementById('socCountry').value = a.country;
            document.getElementById('socCategory').value = a.category;
            document.getElementById('socAwardDate').value = a.awardDate;
            document.getElementById('socValidity').value = a.validity;
            document.getElementById('socWebsite').value = a.website;
            document.getElementById('socDescription').value = a.description;
            document.getElementById('socContent').value = a.content;
            document.getElementById('socScheduleDate').value = a.scheduledDate || '';
            uploadedLogoData = a.logoDataUrl || '';
            uploadedImageData = a.imageDataUrl || '';
            document.querySelectorAll('.soc-channel-chk').forEach(function (chk) {
              chk.checked = (a.channels || []).indexOf(chk.value) !== -1;
            });
            updateLivePreview();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          };
        });
        tbody.querySelectorAll('.soc-pub-btn').forEach(function (btn) {
          btn.onclick = function () {
            var id = btn.getAttribute('data-id');
            App.confirmAction('Publish Announcement', 'Simulate publishing this announcement now?', function () {
              Storage.update(function (d) {
                var a = (d.socialAnnouncements || []).find(function (x) { return x.id === id; });
                if (a) { a.status = 'Published'; a.publishedAt = new Date().toISOString().slice(0, 10); }
              });
              App.showToast('Announcement published (simulated).', 'success');
              renderAll();
            }, 'btn-teal');
          };
        });
        tbody.querySelectorAll('.soc-del-btn').forEach(function (btn) {
          btn.onclick = function () {
            var id = btn.getAttribute('data-id');
            App.confirmAction('Delete Announcement', 'Delete social announcement ' + id + '?', function () {
              Storage.update(function (d) {
                d.socialAnnouncements = (d.socialAnnouncements || []).filter(function (x) { return x.id !== id; });
              });
              App.showToast('Announcement deleted.', 'info');
              renderAll();
            });
          };
        });
      }
    }

    populateInstitutions(Storage.getData());
    if (instSel) {
      instSel.addEventListener('change', function () { autoFillFromInstitution(instSel.value); });
      if (instSel.value) autoFillFromInstitution(instSel.value);
    }

    ['socCountry', 'socCategory', 'socValidity', 'socAwardDate', 'socWebsite', 'socDescription', 'socContent'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('input', updateLivePreview);
    });
    document.querySelectorAll('.soc-channel-chk').forEach(function (chk) { chk.addEventListener('change', updateLivePreview); });

    document.querySelectorAll('[data-soc-preview]').forEach(function (btn) {
      btn.onclick = function () {
        previewMode = btn.getAttribute('data-soc-preview');
        document.querySelectorAll('[data-soc-preview]').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        updateLivePreview();
      };
    });

    var logoIn = document.getElementById('socLogoUpload');
    if (logoIn) {
      logoIn.onchange = function () {
        readSmallFileAsDataUrl(logoIn.files[0], 250 * 1024, function (dUrl) {
          uploadedLogoData = dUrl || '';
          updateLivePreview();
        });
      };
    }
    var imgIn = document.getElementById('socImageUpload');
    if (imgIn) {
      imgIn.onchange = function () {
        readSmallFileAsDataUrl(imgIn.files[0], 350 * 1024, function (dUrl) {
          uploadedImageData = dUrl || '';
          updateLivePreview();
        });
      };
    }

    var btnDraft = document.getElementById('btnSocDraft');
    var btnSched = document.getElementById('btnSocSchedule');
    var btnPub = document.getElementById('btnSocPublish');
    if (btnDraft) btnDraft.onclick = function () { saveAnnouncement('Draft'); };
    if (btnSched) btnSched.onclick = function () { saveAnnouncement('Scheduled'); };
    if (btnPub) btnPub.onclick = function () { saveAnnouncement('Published'); };

    var stF = document.getElementById('socHistoryStatusFilter');
    var qF = document.getElementById('socSearchInput');
    if (stF) stF.addEventListener('change', renderAll);
    if (qF) qF.addEventListener('input', renderAll);

    var socCsvBtn = document.getElementById('socExportCsvBtn');
    if (socCsvBtn) {
      socCsvBtn.onclick = function () {
        var rows = (Storage.getData().socialAnnouncements || []).map(function (a) {
          return [a.id, a.institutionName, a.country, a.category, a.validity, (a.channels || []).join('; '), a.publishedAt || a.scheduledDate || a.awardDate, a.status];
        });
        App.exportToCSV('ACBSP_Social_Announcements.csv', ['ID', 'Institution', 'Country', 'Category', 'Validity', 'Channels', 'Date', 'Status'], rows);
      };
    }

    renderAll();
  }

  // =========================================================================
  // 5. COLLEGE: COMMUNICATIONS & PUBLISHED ANNOUNCEMENTS VIEW
  // =========================================================================
  function initCollegeComms() {
    var session = App.initShell({
      portalType: 'college',
      activePage: 'communications',
      pageTitle: 'Communications & Accreditation Publicity',
      breadcrumbs: ['Communications & Publicity']
    });
    if (!session) return;

    var data = Storage.getData();
    var instId = session.institutionId;
    var allComms = (data.communications || []).filter(function (c) {
      return (c.recipientIds || []).indexOf(instId) !== -1 || c.targetLabel === 'All Registered Institutions';
    });
    var published = (data.socialAnnouncements || []).filter(function (a) { return a.status === 'Published'; });
    published.sort(function (a, b) {
      return (b.institutionId === instId ? 1 : 0) - (a.institutionId === instId ? 1 : 0);
    });

    var emCount = allComms.filter(function (c) { return c.channel === 'Email'; }).length;
    var msgCount = allComms.filter(function (c) { return c.channel === 'SMS' || c.channel === 'WhatsApp'; }).length;
    renderKpiCards(document.getElementById('collegeCommKpiRow'), 'col-12 col-sm-6 col-xl-3', [
      { label: 'Total Communications', val: allComms.length, icon: 'bi-envelope-fill', bg: 'bg-navy-soft' },
      { label: 'Email Notices', val: emCount, icon: 'bi-send-check-fill', bg: 'bg-primary-subtle text-primary' },
      { label: 'SMS / WhatsApp Alerts', val: msgCount, icon: 'bi-chat-dots-fill', bg: 'bg-success-subtle text-success' },
      { label: 'Published Announcements', val: published.length, icon: 'bi-megaphone-fill', bg: 'bg-teal-soft' }
    ]);

    function renderCommTable() {
      var q = document.getElementById('colCommSearchInput') ? document.getElementById('colCommSearchInput').value.trim().toLowerCase() : '';
      var ch = document.getElementById('colCommChannelFilter') ? document.getElementById('colCommChannelFilter').value : '';
      var comms = allComms.filter(function (c) {
        if (ch && c.channel !== ch) return false;
        if (q && (c.subject + ' ' + c.targetLabel + ' ' + c.message).toLowerCase().indexOf(q) === -1) return false;
        return true;
      });
      var commBody = document.getElementById('collegeCommTableBody');
      if (!commBody) return;
      commBody.innerHTML = comms.length ? comms.map(function (c) {
        return '<tr>' +
          '<td class="text-nowrap"><span class="badge bg-primary-subtle text-primary">' + App.escapeHtml(c.channel) + '</span></td>' +
          '<td><div class="fw-semibold">' + App.escapeHtml(c.subject) + '</div><small class="text-muted">' + App.escapeHtml(c.targetLabel) + '</small></td>' +
          '<td class="text-nowrap small">' + App.escapeHtml(c.scheduledAt) + '</td>' +
          '<td class="text-nowrap">' + App.statusBadge(c.status) + '</td>' +
          '<td class="text-end text-nowrap"><div class="table-action-group"><button type="button" class="btn btn-xs btn-outline-primary col-comm-view" data-id="' + App.escapeHtml(c.id) + '"><i class="bi bi-eye-fill"></i>Read</button></div></td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="5" class="text-center text-muted py-4">No official communications match your filter.</td></tr>';

      commBody.querySelectorAll('.col-comm-view').forEach(function (btn) {
        btn.onclick = function () {
          var c = allComms.find(function (x) { return x.id === btn.getAttribute('data-id'); });
          if (!c) return;
          App.openDetailModal(c.subject,
            '<p class="small text-muted">Channel: ' + App.escapeHtml(c.channel) + ' &bull; Date: ' + App.escapeHtml(c.scheduledAt) + '</p>' +
            '<div class="p-3 bg-light border rounded small" style="white-space:pre-wrap;">' + App.escapeHtml(c.message) + '</div>'
          );
        };
      });
    }

    var sIn = document.getElementById('colCommSearchInput');
    var chSel = document.getElementById('colCommChannelFilter');
    if (sIn) sIn.addEventListener('input', renderCommTable);
    if (chSel) chSel.addEventListener('change', renderCommTable);
    renderCommTable();

    var pubCntEl = document.getElementById('collegePubCountBadge');
    if (pubCntEl) pubCntEl.textContent = published.length + ' Published Showcase(s)';

    var pubGrid = document.getElementById('collegePublishedAnnouncementsGrid');
    if (pubGrid) {
      pubGrid.innerHTML = published.length ? published.map(function (a) {
        var isOwn = a.institutionId === instId;
        return '<div class="col-12 col-lg-6"><div class="enterprise-card h-100 ' + (isOwn ? 'border-teal' : '') + '">' +
          '<div class="card-header d-flex justify-content-between align-items-center gap-2">' +
            '<span class="fw-bold text-navy text-truncate min-w-0">' + App.escapeHtml(a.institutionName) + '</span>' +
            '<span class="flex-shrink-0">' + App.statusBadge(a.status) + '</span>' +
          '</div>' +
          '<div class="card-body d-flex flex-column justify-content-between gap-2">' +
            '<div>' +
              '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 small text-muted mb-2">' +
                '<span>' + App.escapeHtml(a.country + ' • ' + a.category + ' • Validity: ' + a.validity) + '</span>' +
                (isOwn ? '<span class="badge bg-teal text-white">Your Institution</span>' : '') +
              '</div>' +
              '<p class="small mb-2">' + App.escapeHtml(a.description) + '</p>' +
            '</div>' +
            '<div class="p-2 bg-light border rounded small">' + App.escapeHtml(a.content) + '</div>' +
          '</div>' +
          '<div class="card-footer d-flex flex-wrap justify-content-between align-items-center gap-2">' +
            '<div>' + (a.channels || []).map(function (ch) { return '<span class="badge bg-primary-subtle text-primary me-1">' + App.escapeHtml(ch) + '</span>'; }).join('') + '</div>' +
            '<small class="text-teal fw-semibold text-truncate">' + App.escapeHtml(a.website || '') + '</small>' +
          '</div>' +
        '</div></div>';
      }).join('') : '<div class="col-12 text-muted small">No published announcements available.</div>';
    }
  }

  window.AccredPortal = window.AccredPortal || {};
  window.AccredPortal.EnterpriseOps = {
    initVirtualInspection: initVirtualInspection,
    initNationalDashboard: initNationalDashboard,
    initCommunication: initCommunication,
    initSocialMedia: initSocialMedia,
    initCollegeComms: initCollegeComms
  };
})();
