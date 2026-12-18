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

    downloadDocument: function (doc) {
      if (doc.dataUrl) {
        var a = document.createElement('a');
        a.href = doc.dataUrl;
        a.download = doc.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        return;
      }

      // Simulated download of metadata/preview summary for pre-seeded or large binary files
      var content = 'ACBSP ACCREDITATION PORTAL - DOCUMENT EXPORT\n' +
        '============================================\n' +
        'Document Name: ' + doc.name + '\n' +
        'Version: ' + doc.version + '\n' +
        'Academic Year: ' + doc.academicYear + '\n' +
        'Uploaded By: ' + doc.uploadedBy + ' on ' + doc.uploadDate + '\n' +
        'Status: ' + doc.status + '\n' +
        'Description: ' + (doc.description || '-') + '\n\n' +
        'Preview / Summary:\n' + (doc.previewText || 'Sample accreditation artifact.');
      var blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = doc.name + '.txt';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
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
