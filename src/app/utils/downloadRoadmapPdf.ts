// Generates a printable HTML view of the user's roadmap and triggers the browser
// print dialog so they can save it as PDF (every modern browser exposes "Save as PDF"
// from the print dialog). Keeping the implementation native avoids adding a heavy
// PDF dependency for what is essentially a one-page document.

interface Course {
  id: string;
  code: string;
  name: string;
  units: number;
  category: 'GE' | 'Major Prep' | 'Elective';
  type: 'ASSIST' | 'CalGETC' | 'Regular';
}

interface Semester {
  id: string;
  name: string;
  courses: Course[];
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function totalUnits(semesters: Semester[]): number {
  return semesters.reduce((sum, s) => sum + s.courses.reduce((u, c) => u + c.units, 0), 0);
}

export function downloadRoadmapPdf(semesters: Semester[], options?: { studentName?: string }) {
  const printWindow = window.open('', '_blank', 'width=900,height=1000');
  if (!printWindow) {
    alert('Please allow pop-ups to download your roadmap as a PDF.');
    return;
  }

  const generatedAt = new Date().toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const heading = options?.studentName
    ? `${escapeHtml(options.studentName)}'s Transfer Roadmap`
    : 'Your Transfer Roadmap';

  const semesterMarkup = semesters
    .map((semester) => {
      const semesterUnits = semester.courses.reduce((u, c) => u + c.units, 0);
      const rows = semester.courses.length
        ? semester.courses
            .map(
              (course) => `
              <tr>
                <td>${escapeHtml(course.code)}</td>
                <td>${escapeHtml(course.name)}</td>
                <td>${escapeHtml(course.category)}</td>
                <td>${escapeHtml(course.type)}</td>
                <td class="num">${course.units}</td>
              </tr>`,
            )
            .join('')
        : `<tr><td colspan="5" class="empty">No courses planned</td></tr>`;

      return `
        <section class="semester">
          <header>
            <h2>${escapeHtml(semester.name)}</h2>
            <span class="units">${semesterUnits} units</span>
          </header>
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Course</th>
                <th>Category</th>
                <th>Type</th>
                <th class="num">Units</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </section>`;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Transfer Roadmap</title>
  <style>
    @page { size: Letter; margin: 0.75in; }
    * { box-sizing: border-box; }
    body { font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; color: #111827; margin: 0; padding: 24px; }
    .doc-header { border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 24px; }
    .doc-header h1 { margin: 0; font-size: 24px; color: #1d4ed8; }
    .doc-header .meta { color: #6b7280; font-size: 12px; margin-top: 4px; }
    .summary { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 12px 16px; margin-bottom: 20px; font-size: 13px; color: #1e3a8a; }
    .semester { margin-bottom: 18px; page-break-inside: avoid; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; }
    .semester header { display: flex; justify-content: space-between; align-items: center; background: #f9fafb; padding: 10px 14px; border-bottom: 1px solid #e5e7eb; }
    .semester header h2 { margin: 0; font-size: 16px; color: #111827; }
    .semester header .units { font-size: 12px; color: #4b5563; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 8px 14px; border-bottom: 1px solid #f3f4f6; }
    th { background: #fff; font-weight: 600; color: #6b7280; font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; }
    tr:last-child td { border-bottom: none; }
    .num { text-align: right; }
    .empty { color: #9ca3af; font-style: italic; text-align: center; }
    footer { margin-top: 24px; padding-top: 12px; border-top: 1px solid #e5e7eb; font-size: 11px; color: #6b7280; display: flex; justify-content: space-between; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="doc-header">
    <h1>${heading}</h1>
    <div class="meta">Generated ${escapeHtml(generatedAt)} &middot; TransferAI</div>
  </div>
  <div class="summary">
    <strong>${semesters.length}</strong> semester${semesters.length === 1 ? '' : 's'} planned &middot;
    <strong>${totalUnits(semesters)}</strong> total units
  </div>
  ${semesterMarkup}
  <footer>
    <span>TransferAI Roadmap</span>
    <span>Save as PDF from the print dialog</span>
  </footer>
</body>
</html>`;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();

  // Wait for the new window to lay out before invoking print.
  printWindow.onload = () => {
    printWindow.focus();
    printWindow.print();
  };
}
