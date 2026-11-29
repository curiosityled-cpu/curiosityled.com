/**
 * The review record as a PDF. It writes the same record object the detail
 * panel shows, so a download can never contain more than the viewer was
 * allowed to read on screen.
 */
import { jsPDF } from "jspdf";

const INK = [26, 26, 26];
const MUTED = [110, 106, 100];
const ACCENT = [230, 132, 60];
const RULE = [231, 220, 205];

const slug = (value) =>
  String(value || "review")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export function downloadReviewPdf(record) {
  if (!record) return;

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const margin = 48;
  const maxWidth = width - margin * 2;
  let y = margin;

  const breakPage = (needed = 20) => {
    if (y + needed > height - margin) {
      doc.addPage();
      y = margin;
    }
  };

  const write = (value, { size = 10, style = "normal", color = INK, gap = 3 } = {}) => {
    const text = String(value ?? "").trim();
    if (!text) return;
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
    doc.splitTextToSize(text, maxWidth).forEach((line) => {
      breakPage(size + gap);
      doc.text(line, margin, y);
      y += size + 2.5;
    });
    y += gap;
  };

  const rule = () => {
    breakPage(14);
    doc.setDrawColor(RULE[0], RULE[1], RULE[2]);
    doc.setLineWidth(0.8);
    doc.line(margin, y, width - margin, y);
    y += 14;
  };

  // ── Masthead ──
  doc.setFillColor(ACCENT[0], ACCENT[1], ACCENT[2]);
  doc.rect(margin, y, 34, 3, "F");
  y += 18;
  write("PERFORMANCE REVIEW", { size: 8, style: "bold", color: MUTED, gap: 6 });
  write(record.heading, { size: 19, style: "bold", gap: 6 });
  if (record.person) write(record.person, { size: 12, style: "bold", gap: 4 });
  const meta = [record.period, record.status?.label].filter(Boolean).join("  ·  ");
  if (meta) write(meta, { size: 9.5, color: MUTED, gap: 10 });
  rule();

  // ── Where the review stands ──
  write("STAGES", { size: 8, style: "bold", color: MUTED, gap: 5 });
  record.stages.forEach((stage) => {
    const marker = stage.state === "done" ? "[x]" : stage.state === "current" ? "[>]" : "[ ]";
    write(`${marker}  ${stage.label}`, {
      size: 10,
      style: stage.state === "current" ? "bold" : "normal",
      color: stage.state === "upcoming" ? MUTED : INK,
      gap: 1,
    });
  });
  y += 10;

  // ── The record itself ──
  record.sections.forEach((section) => {
    breakPage(40);
    write(section.heading.toUpperCase(), { size: 8, style: "bold", color: MUTED, gap: 5 });
    section.entries.forEach((entry) => {
      write(entry.label, { size: 9, style: "bold", color: INK, gap: 1 });
      write(entry.value, { size: 10, color: [70, 66, 60], gap: 6 });
    });
    rule();
  });

  // ── Footer on every page ──
  const pages = doc.internal.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    doc.text("Curiosity Led · Performance review", margin, height - 26);
    doc.text(`${page} / ${pages}`, width - margin, height - 26, { align: "right" });
  }

  const name = slug(record.person || record.heading);
  doc.save(`review-${name}.pdf`);
}