/* ==========================================================================
   Accreditation Management Portal - Document Management & Browser File Handler
   ========================================================================== */

(function (global) {
  'use strict';

  var ALLOWED_EXT = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'png', 'jpg', 'jpeg', 'webp'];
  var MAX_DATAURL_BYTES = 500 * 1024; // 500 KB safe inline storage cap for LocalStorage

  var DocumentManager = {
    getExtension: function (filename) {
      var parts = (filename || '').split('.');
      return parts.length > 1 ? parts.pop().toLowerCase() : '';
    },

    isAllowedFile: function (filename) {
      return ALLOWED_EXT.indexOf(this.getExtension(filename)) !== -1;
    },

    formatSize: function (bytes) {
      if (!bytes) return '0 KB';
      if (bytes < 1024) return bytes + ' B';
      if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
      return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    },

    getFileIconClass: function (filename) {
      var ext = this.getExtension(filename);
      if (ext === 'pdf') return 'bi-file-earmark-pdf-fill text-danger';
      if (ext === 'doc' || ext === 'docx') return 'bi-file-earmark-word-fill text-primary';
      if (ext === 'xls' || ext === 'xlsx') return 'bi-file-earmark-excel-fill text-success';
      if (ext === 'ppt' || ext === 'pptx') return 'bi-file-earmark-ppt-fill text-warning';
      if (['png', 'jpg', 'jpeg', 'webp'].indexOf(ext) !== -1) return 'bi-file-earmark-image-fill text-info';
      return 'bi-file-earmark-text-fill text-secondary';
    },

    readFileForStorage: function (file, callback) {
      if (!this.isAllowedFile(file.name)) {
        callback(new Error('Unsupported file format: ' + file.name + '. Allowed: ' + ALLOWED_EXT.join(', ').toUpperCase()));
        return;
      }

      if (file.size > MAX_DATAURL_BYTES) {
        // Store metadata safely without blowing LocalStorage quota
        callback(null, {
          name: file.name,
          fileType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          dataUrl: null,
          largeBinaryNotice: true,
          previewText: 'Binary file (' + file.name + ', ' + this.formatSize(file.size) + '). Metadata persisted in LocalStorage; full binary content omitted because large files (>500 KB) may exceed browser LocalStorage quotas.'
        });
        return;
      }

      var reader = new FileReader();
      reader.onload = function (e) {
        callback(null, {
          name: file.name,
          fileType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          dataUrl: e.target.result,
          largeBinaryNotice: false,
          previewText: 'Uploaded file stored locally in browser session (' + file.name + ').'
        });
      };
      reader.onerror = function () {
        callback(new Error('Could not read file ' + file.name));
      };
      reader.readAsDataURL(file);
    },

    buildSimplePdfBlob: function (title, lines) {
      function pdfEsc(str) {
        return String(str || '').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)').replace(/[^\x20-\x7E]/g, ' ');
      }
      var y = 750;
      var textOps = ['BT', '/F1 14 Tf', '50 ' + y + ' Td', '(' + pdfEsc(title) + ') Tj', '/F1 10 Tf'];
      (lines || []).forEach(function (ln) {
        textOps.push('0 -18 Td');
        textOps.push('(' + pdfEsc(ln.slice(0, 88)) + ') Tj');
      });
      textOps.push('ET');
      var stream = textOps.join('\n');
      var objects = [
        '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n',
        '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n',
        '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n',
        '4 0 obj << /Length ' + stream.length + ' >> stream\n' + stream + '\nendstream endobj\n',
        '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n'
      ];
      var pdf = '%PDF-1.4\n';
      var offsets = [];
      objects.forEach(function (obj) {
        offsets.push(pdf.length);
        pdf += obj;
      });
      var xrefPos = pdf.length;
      pdf += 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n';
      offsets.forEach(function (off) {
        pdf += String(off).padStart(10, '0') + ' 00000 n \n';
      });
      pdf += 'trailer << /Size ' + (objects.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF';
      return new Blob([pdf], { type: 'application/pdf' });
    },

    downloadDocument: function (doc) {
      if (doc.dataUrl) {
        var a = document.createElement('a');
        a.href = doc.dataUrl;
        a.download = doc.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        if (global.AccredPortal.App) global.AccredPortal.App.showToast('Downloaded ' + doc.name, 'success');
        return;
      }

      var ext = this.getExtension(doc.name);
      var blob;
      var downloadName = doc.name;

      if (ext === 'pdf') {
        var pdfLines = [
          'Document: ' + doc.name + ' (' + (doc.version || 'v1.0') + ')',
          'Academic Year: ' + (doc.academicYear || '-'),
          'Uploaded By: ' + (doc.uploadedBy || '-') + ' | Date: ' + (doc.uploadDate || '-'),
          'Status: ' + (doc.status || '-'),
          'Description: ' + (doc.description || '-'),
          '----------------------------------------------------------------------'
        ].concat(String(doc.previewText || 'Sample accreditation evidence document.').split('\n'));
        blob = this.buildSimplePdfBlob('ACBSP Accreditation Portal - Evidence Document', pdfLines);
      } else {
        var content = 'ACBSP ACCREDITATION PORTAL - DOCUMENT EXPORT\n' +
          '============================================\n' +
          'Document Name: ' + doc.name + '\n' +
          'Version: ' + doc.version + '\n' +
          'Academic Year: ' + doc.academicYear + '\n' +
          'Uploaded By: ' + doc.uploadedBy + ' on ' + doc.uploadDate + '\n' +
          'Status: ' + doc.status + '\n' +
          'Description: ' + (doc.description || '-') + '\n\n' +
          'Preview / Summary:\n' + (doc.previewText || 'Sample accreditation artifact.');
        blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      }

      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = downloadName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      if (global.AccredPortal.App) global.AccredPortal.App.showToast('Downloaded ' + downloadName, 'success');
    },

    identifyMissingDocuments: function (data, institutionId, academicYear, frameworkId) {
      var fw = (data.frameworks || []).find(function (f) { return f.id === frameworkId; });
      if (!fw) return [];
      var docs = (data.documents || []).filter(function (d) {
        return d.institutionId === institutionId && d.academicYear === academicYear;
      });

      var missing = [];
      (fw.criteria || []).filter(function (c) { return !c.isSupplementary; }).forEach(function (c) {
        var mapped = docs.filter(function (d) { return d.criterionId === c.id; });
        (c.requiredEvidence || []).forEach(function (reqName) {
          var reqKey = reqName.toLowerCase().replace(/\.[a-z0-9]+$/, '').split(' ')[0];
          var hasMatch = mapped.some(function (d) {
            return (d.name || '').toLowerCase().indexOf(reqKey) !== -1;
          });
          if (!hasMatch && mapped.length === 0) {
            missing.push({
              criterionId: c.id,
              criterionCode: c.code,
              criterionName: c.name,
              requiredDocument: reqName,
              mandatory: c.mandatory
            });
          }
        });
      });
      return missing;
    }
  };

  global.AccredPortal = global.AccredPortal || {};
  global.AccredPortal.DocumentManager = DocumentManager;
})(window);
