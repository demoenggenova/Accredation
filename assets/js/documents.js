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

    buildAcbspReportPdfBlob: function (spec) {
      spec = spec || {};
      var PAGE_W = 612;
      var PAGE_H = 792;
      var ML = 40;
      var MR = 40;
      var CW = PAGE_W - ML - MR; // 532pt
      var BOTTOM_LIMIT = 56;

      function esc(str) {
        return String(str === null || str === undefined ? '-' : str)
          .replace(/\u2014|\u2013/g, '-')
          .replace(/\u2022/g, '*')
          .replace(/[^\x20-\x7E]/g, ' ')
          .replace(/\\/g, '\\\\')
          .replace(/\(/g, '\\(')
          .replace(/\)/g, '\\)');
      }

      function cleanText(str) {
        return String(str === null || str === undefined ? '-' : str)
          .replace(/\u2014|\u2013/g, '-')
          .replace(/\u2022/g, '*')
          .replace(/[^\x20-\x7E]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
      }

      function wrap(str, maxPts, fontSize, isBold) {
        var text = cleanText(str);
        if (!text) return ['-'];
        var charW = fontSize * (isBold ? 0.56 : 0.50);
        var maxChars = Math.max(6, Math.floor(maxPts / charW));
        var words = text.split(' ');
        var lines = [];
        var cur = '';
        words.forEach(function (w) {
          if (w.length > maxChars) {
            if (cur) { lines.push(cur); cur = ''; }
            while (w.length > maxChars) {
              lines.push(w.slice(0, maxChars - 1) + '-');
              w = w.slice(maxChars - 1);
            }
            cur = w;
          } else if (!cur) {
            cur = w;
          } else if ((cur + ' ' + w).length <= maxChars) {
            cur += ' ' + w;
          } else {
            lines.push(cur);
            cur = w;
          }
        });
        if (cur) lines.push(cur);
        return lines.length ? lines : ['-'];
      }

      var pages = [];
      var ops = [];
      var y = PAGE_H - 40;

      function fillRect(x, yy, w, h, rgb) {
        ops.push(rgb + ' rg ' + x.toFixed(1) + ' ' + yy.toFixed(1) + ' ' + w.toFixed(1) + ' ' + h.toFixed(1) + ' re f');
      }
      function strokeRect(x, yy, w, h, rgb, lw) {
        ops.push((lw || 0.6) + ' w ' + rgb + ' RG ' + x.toFixed(1) + ' ' + yy.toFixed(1) + ' ' + w.toFixed(1) + ' ' + h.toFixed(1) + ' re S');
      }
      function drawLine(x1, y1, x2, y2, rgb, lw) {
        ops.push((lw || 0.6) + ' w ' + rgb + ' RG ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' m ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + ' l S');
      }
      function drawText(x, yy, str, size, fontKey, rgb) {
        ops.push('BT /' + (fontKey || 'F1') + ' ' + size + ' Tf ' + (rgb || '0.06 0.16 0.29') + ' rg ' + x.toFixed(1) + ' ' + yy.toFixed(1) + ' Td (' + esc(str) + ') Tj ET');
      }
      function drawRightText(xRight, yy, str, size, fontKey, rgb) {
        var estW = cleanText(str).length * size * (fontKey === 'F2' ? 0.56 : 0.50);
        drawText(Math.max(ML, xRight - estW), yy, str, size, fontKey, rgb);
      }

      var NAVY = '0.027 0.106 0.196';
      var NAVY_MID = '0.067 0.208 0.322';
      var TEAL = '0.051 0.580 0.533';
      var GOLD = '0.961 0.620 0.043';
      var WHITE = '1 1 1';
      var DARK = '0.08 0.12 0.18';
      var MUTED = '0.39 0.45 0.55';
      var SURFACE = '0.957 0.973 0.988';
      var ZEBRA = '0.976 0.986 0.996';
      var BORDER = '0.796 0.835 0.882';
      var SUCCESS_BG = '0.925 0.992 0.961';

      function startNewPage() {
        if (ops.length) pages.push(ops);
        ops = [];
        // Running header on subsequent pages
        fillRect(0, PAGE_H - 36, PAGE_W, 36, NAVY);
        fillRect(0, PAGE_H - 39, PAGE_W, 3, TEAL);
        drawText(ML, PAGE_H - 23, 'ACBSP ACCREDITATION COUNCIL - EVALUATION & QUALITY ASSURANCE REPORT', 9, 'F2', WHITE);
        drawRightText(PAGE_W - MR, PAGE_H - 23, spec.reportCode || 'ACBSP-QA-RPT', 8.5, 'F1', '0.65 0.92 0.89');
        y = PAGE_H - 58;
      }

      function ensureSpace(neededH, onBreak) {
        if (y - neededH < BOTTOM_LIMIT) {
          startNewPage();
          if (typeof onBreak === 'function') onBreak();
          return true;
        }
        return false;
      }

      function drawSectionHeader(title) {
        ensureSpace(34);
        y -= 6;
        fillRect(ML, y - 14, 4, 14, TEAL);
        drawText(ML + 10, y - 11, title, 11, 'F2', NAVY);
        drawLine(ML, y - 18, PAGE_W - MR, y - 18, BORDER, 0.7);
        y -= 26;
      }

      // ---- PAGE 1 OFFICIAL ACBSP LETTERHEAD ----
      fillRect(0, PAGE_H - 96, PAGE_W, 96, NAVY);
      fillRect(0, PAGE_H - 101, PAGE_W, 5, TEAL);
      // Left emblem box
      fillRect(ML, PAGE_H - 76, 44, 50, NAVY_MID);
      strokeRect(ML, PAGE_H - 76, 44, 50, GOLD, 1.3);
      drawText(ML + 8, PAGE_H - 46, 'ACBSP', 9.5, 'F2', WHITE);
      drawText(ML + 7, PAGE_H - 60, 'SEAL', 8.5, 'F2', GOLD);
      // Official header copy
      drawText(ML + 58, PAGE_H - 36, 'ACCREDITATION COUNCIL FOR BUSINESS SCHOOLS AND PROGRAMS', 10, 'F2', '0.45 0.92 0.86');
      var headLines = wrap(spec.reportTitle || 'INSTITUTIONAL ACCREDITATION EVALUATION REPORT', CW - 66, 13.5, true);
      headLines.slice(0, 2).forEach(function (hl, idx) {
        drawText(ML + 58, PAGE_H - 54 - idx * 16, hl, 13, 'F2', WHITE);
      });
      drawText(ML + 58, PAGE_H - 86, spec.reportSubtitle || 'Official Quality Assurance & Accreditation Assessment Summary', 8.5, 'F3', '0.82 0.88 0.95');

      y = PAGE_H - 116;

      // ---- METADATA GRID ----
      var metaPairs = spec.metaPairs || [];
      if (metaPairs.length) {
        var rowsNeeded = Math.ceil(metaPairs.length / 2);
        var boxH = rowsNeeded * 20 + 16;
        fillRect(ML, y - boxH, CW, boxH, SURFACE);
        strokeRect(ML, y - boxH, CW, boxH, BORDER, 0.8);
        var halfW = CW / 2;
        metaPairs.forEach(function (mp, i) {
          var col = i % 2;
          var r = Math.floor(i / 2);
          var rx = ML + 10 + col * halfW;
          var ry = y - 18 - r * 20;
          drawText(rx, ry, cleanText(mp.label) + ':', 8.5, 'F2', NAVY);
          var valLines = wrap(mp.value, halfW - 96, 8.5, false);
          drawText(rx + 88, ry, valLines[0], 8.5, 'F1', DARK);
        });
        y -= (boxH + 12);
      }

      // ---- KPI SCORE CARDS ----
      var kpis = spec.kpis || [];
      if (kpis.length) {
        var count = Math.min(4, kpis.length);
        var gap = 8;
        var cardW = (CW - gap * (count - 1)) / count;
        var cardH = 44;
        ensureSpace(cardH + 10);
        kpis.slice(0, count).forEach(function (k, i) {
          var cx = ML + i * (cardW + gap);
          fillRect(cx, y - cardH, cardW, cardH, i === count - 1 ? SUCCESS_BG : WHITE);
          strokeRect(cx, y - cardH, cardW, cardH, i === count - 1 ? TEAL : BORDER, 0.8);
          fillRect(cx, y - 3, cardW, 3, i === count - 1 ? TEAL : NAVY);
          drawText(cx + 8, y - 22, cleanText(k.value), 12.5, 'F2', i === count - 1 ? TEAL : NAVY);
          drawText(cx + 8, y - 36, cleanText(k.label).slice(0, 26), 7.5, 'F1', MUTED);
        });
        y -= (cardH + 14);
      }

      // ---- SECTIONS ----
      (spec.sections || []).forEach(function (sec) {
        drawSectionHeader(sec.title || 'Evaluation Section');

        if (sec.type === 'table') {
          var headers = sec.headers || [];
          var rows = sec.rows || [];
          var nCols = headers.length || 1;
          var widths = (sec.colWidths && sec.colWidths.length === nCols)
            ? sec.colWidths.map(function (f) { return f * CW; })
            : headers.map(function () { return CW / nCols; });

          function drawTableHeader() {
            var thH = 22;
            fillRect(ML, y - thH, CW, thH, NAVY);
            var cx = ML;
            headers.forEach(function (h, ci) {
              var hLines = wrap(h, widths[ci] - 8, 8, true);
              drawText(cx + 4, y - 14, hLines[0], 8, 'F2', WHITE);
              cx += widths[ci];
            });
            y -= thH;
          }

          ensureSpace(44);
          drawTableHeader();

          var allRows = rows.slice();
          if (sec.summaryRow) allRows.push({ __summary: true, cells: sec.summaryRow });

          if (!allRows.length) {
            fillRect(ML, y - 22, CW, 22, ZEBRA);
            strokeRect(ML, y - 22, CW, 22, BORDER, 0.5);
            drawText(ML + 8, y - 14, 'No records recorded in this category.', 8.5, 'F3', MUTED);
            y -= 22;
          } else {
            allRows.forEach(function (rObj, rIdx) {
              var isSum = !!(rObj && rObj.__summary);
              var cells = isSum ? rObj.cells : rObj;
              var wrappedCells = cells.map(function (cell, ci) {
                return wrap(cell, widths[ci] - 8, 8, isSum);
              });
              var maxLines = Math.max.apply(null, wrappedCells.map(function (wc) { return wc.length; }).concat([1]));
              var rowH = maxLines * 11 + 8;

              if (ensureSpace(rowH + 4, drawTableHeader)) {
                // Header redrawn cleanly via onBreak
              }

              var bg = isSum ? SURFACE : (rIdx % 2 === 1 ? ZEBRA : WHITE);
              fillRect(ML, y - rowH, CW, rowH, bg);
              strokeRect(ML, y - rowH, CW, rowH, BORDER, 0.5);
              var cx = ML;
              wrappedCells.forEach(function (linesArr, ci) {
                if (ci > 0) drawLine(cx, y, cx, y - rowH, BORDER, 0.4);
                linesArr.forEach(function (ln, li) {
                  drawText(cx + 4, y - 11 - li * 11, ln, 8, isSum ? 'F2' : 'F1', isSum ? NAVY : DARK);
                });
                cx += widths[ci];
              });
              y -= rowH;
            });
          }
          y -= 10;
        } else if (sec.type === 'cards') {
          (sec.items || []).forEach(function (item) {
            var metaLines = item.subtitle ? wrap(item.subtitle, CW - 16, 8, true) : [];
            var bodyLines = wrap(item.body || '-', CW - 16, 8.3, false);
            var extraLines = item.footer ? wrap(item.footer, CW - 16, 8, true) : [];
            var cardH = 22 + metaLines.length * 10 + bodyLines.length * 11 + (extraLines.length ? extraLines.length * 10 + 4 : 0);

            ensureSpace(cardH + 8);
            fillRect(ML, y - cardH, CW, cardH, SURFACE);
            strokeRect(ML, y - cardH, CW, cardH, BORDER, 0.6);
            fillRect(ML, y - cardH, 3, cardH, NAVY_MID);

            var cy = y - 13;
            drawText(ML + 9, cy, cleanText(item.heading || '').slice(0, 72), 9, 'F2', NAVY);
            if (item.badge) drawRightText(PAGE_W - MR - 8, cy, cleanText(item.badge), 8.2, 'F2', TEAL);
            cy -= 12;
            metaLines.forEach(function (ml) {
              drawText(ML + 9, cy, ml, 8, 'F2', TEAL);
              cy -= 10;
            });
            bodyLines.forEach(function (bl) {
              drawText(ML + 9, cy, bl, 8.3, 'F1', DARK);
              cy -= 11;
            });
            if (extraLines.length) {
              cy -= 2;
              extraLines.forEach(function (el) {
                drawText(ML + 9, cy, el, 8, 'F3', MUTED);
                cy -= 10;
              });
            }
            y -= (cardH + 7);
          });
          y -= 4;
        } else if (sec.type === 'bullets') {
          (sec.items || []).forEach(function (b) {
            var bLines = wrap('* ' + b, CW - 12, 8.5, false);
            ensureSpace(bLines.length * 12 + 4);
            bLines.forEach(function (bl, bi) {
              drawText(ML + (bi === 0 ? 4 : 12), y - 10, bl, 8.5, 'F1', DARK);
              y -= 12;
            });
          });
          y -= 8;
        }
      });

      // ---- SIGN-OFF & BOARD ATTESTATION BLOCK ----
      ensureSpace(86);
      y -= 4;
      fillRect(ML, y - 72, CW, 72, SURFACE);
      strokeRect(ML, y - 72, CW, 72, NAVY_MID, 0.8);
      drawText(ML + 12, y - 16, 'OFFICIAL ACCREDITATION EVALUATION SIGN-OFF', 9, 'F2', NAVY);
      drawLine(ML + 12, y - 44, ML + 230, y - 44, BORDER, 0.8);
      drawText(ML + 12, y - 55, cleanText(spec.signatory || 'Lead Peer Evaluator / Accreditation Chair'), 8, 'F2', DARK);
      drawText(ML + 260, y - 34, 'Decision / Status: ' + cleanText(spec.decisionStatus || 'Under Accreditation Cycle Review'), 8.5, 'F2', TEAL);
      drawText(ML + 260, y - 48, 'Issued Date: ' + (spec.issuedDate || new Date().toISOString().slice(0, 10)) + '   |   Ref: ' + (spec.reportCode || 'ACBSP-QA-RPT'), 8, 'F1', MUTED);
      drawText(ML + 12, y - 66, 'Note: Generated by ACBSP Accreditation Management Portal (Frontend Demonstration Prototype).', 7.3, 'F3', MUTED);

      pages.push(ops);

      // Add footer page numbers on every page
      var totalPages = pages.length;
      pages.forEach(function (pOps, pIdx) {
        ops = pOps;
        drawLine(ML, 40, PAGE_W - MR, 40, BORDER, 0.6);
        drawText(ML, 28, 'ACBSP Accreditation Management Portal  |  Simulated Official Report Format', 7.5, 'F1', MUTED);
        drawRightText(PAGE_W - MR, 28, 'Page ' + (pIdx + 1) + ' of ' + totalPages, 7.5, 'F2', NAVY);
      });

      // Assemble valid multi-page PDF-1.4
      var objects = [];
      // 1: Catalog, 2: Pages, 3: F1, 4: F2, 5: F3, then alternating Page + Content Stream
      var pageObjNums = [];
      var nextObjNum = 6;
      pages.forEach(function () {
        pageObjNums.push(nextObjNum);
        nextObjNum += 2;
      });

      objects.push('1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n');
      objects.push('2 0 obj << /Type /Pages /Kids [' + pageObjNums.map(function (n) { return n + ' 0 R'; }).join(' ') + '] /Count ' + totalPages + ' >> endobj\n');
      objects.push('3 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n');
      objects.push('4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj\n');
      objects.push('5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique >> endobj\n');

      pages.forEach(function (pOps, idx) {
        var pageNum = pageObjNums[idx];
        var contentNum = pageNum + 1;
        var stream = pOps.join('\n');
        objects.push(pageNum + ' 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ' + contentNum + ' 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> >> endobj\n');
        objects.push(contentNum + ' 0 obj << /Length ' + stream.length + ' >> stream\n' + stream + '\nendstream endobj\n');
      });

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
