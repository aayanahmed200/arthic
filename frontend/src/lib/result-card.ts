/**
 * Shareable result card for a mock, readiness check or saved progress.
 * Draws one 1200x630 PNG so a student can post it in a WhatsApp group.
 */
export interface ResultWeakSubject {
  label: string;
  accuracy: number;
  detail?: string;
}

export interface ResultCardInput {
  examName: string;
  /** Short label shown on the card, such as "Timed mock result". */
  kindLabel: string;
  correct: number;
  total: number;
  weakSubjects: ResultWeakSubject[];
  /** Full address shown at the bottom of the card. */
  linkUrl: string;
  linkLabel: string;
  /** Text sent with the image when the phone share sheet is used. */
  shareText: string;
  title?: string;
}

/** Three plain score bands, the same wording used by the readiness check. */
export function scoreBand(percent: number): string {
  if (!Number.isFinite(percent)) return "Getting started";
  if (percent >= 80) return "Strong";
  if (percent >= 50) return "Getting there";
  return "Needs work";
}

function bandColor(band: string): string {
  if (band === "Strong") return "#7ddc9f";
  if (band === "Getting there") return "#ffb347";
  return "#ff7a5c";
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let clipped = text;
  while (clipped.length > 1 && ctx.measureText(clipped + "…").width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return clipped.trimEnd() + "…";
}

export function buildResultCardCanvas(input: ResultCardInput): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const percent = input.total > 0 ? Math.round((input.correct / input.total) * 100) : 0;
  const band = scoreBand(percent);
  const accent = "#ff5f2e";
  const cream = "#f7f4ee";
  const muted = "#a9a49b";
  const font = 'system-ui, -apple-system, "Segoe UI", sans-serif';

  ctx.fillStyle = "#08080a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Brand mark and name.
  ctx.fillStyle = accent;
  ctx.fillRect(84, 68, 56, 8);
  ctx.fillStyle = cream;
  ctx.font = "700 42px " + font;
  ctx.fillText("Arthic.", 84, 148);

  // Result type and exam, right aligned.
  ctx.fillStyle = muted;
  ctx.font = "500 28px " + font;
  const kind = fitText(ctx, input.examName + " · " + input.kindLabel, 720);
  ctx.textAlign = "right";
  ctx.fillText(kind, 1116, 146);
  ctx.textAlign = "left";

  // Big score.
  const scoreText = input.correct + " / " + input.total;
  ctx.fillStyle = cream;
  ctx.font = "700 156px " + font;
  ctx.fillText(scoreText, 76, 342);
  const scoreWidth = ctx.measureText(scoreText).width;

  // Band and percentage beside the score.
  ctx.fillStyle = bandColor(band);
  ctx.font = "700 42px " + font;
  const bandText = band + " · " + percent + "%";
  const bandX = Math.min(76 + scoreWidth + 34, 1116 - ctx.measureText(bandText).width);
  ctx.fillText(bandText, bandX, 338);

  // Weak subjects, lowest accuracy first.
  const weak = input.weakSubjects
    .filter((subject) => subject.label && subject.accuracy < 100)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 3);
  ctx.fillStyle = muted;
  ctx.font = "500 24px " + font;
  ctx.fillText(weak.length ? "Weakest subjects" : "Subject check", 84, 420);
  ctx.fillStyle = cream;
  ctx.font = "600 32px " + font;
  const weakText = weak.length
    ? weak.map((subject) => subject.label + " " + subject.accuracy + "%").join("  ·  ")
    : "All subjects strong";
  ctx.fillText(fitText(ctx, weakText, 1032), 84, 470);

  // Readiness link.
  ctx.fillStyle = "#2a2a2e";
  ctx.fillRect(84, 516, 1032, 2);
  ctx.fillStyle = accent;
  ctx.font = "700 30px " + font;
  ctx.fillText(fitText(ctx, input.linkLabel, 1032), 84, 562);
  ctx.fillStyle = muted;
  ctx.font = "500 22px " + font;
  const displayLink = input.linkUrl.replace(/^https?:\/\//, "");
  ctx.fillText(fitText(ctx, displayLink, 1032), 84, 600);

  return canvas;
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    if (typeof canvas.toBlob !== "function") {
      resolve(null);
      return;
    }
    canvas.toBlob(resolve, "image/png");
  });
}

export type ShareCardOutcome = "shared" | "saved" | "cancelled" | "error";

/**
 * Share the card as an image when the browser supports file sharing.
 * Otherwise download the PNG and tell the student to attach it.
 */
export async function shareOrSaveResultCard(
  input: ResultCardInput,
  onStatus: (message: string) => void,
): Promise<ShareCardOutcome> {
  const canvas = buildResultCardCanvas(input);
  const blob = await canvasToBlob(canvas);
  if (!blob) {
    onStatus("The result card could not be built. Try again.");
    return "error";
  }

  const safeExam = input.examName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const safeKind = input.kindLabel.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const filename = "arthic-" + (safeExam || "exam") + "-" + (safeKind || "result") + ".png";

  if (typeof File === "function" && typeof navigator !== "undefined") {
    const file = new File([blob], filename, { type: "image/png" });
    const nav = navigator as Navigator & { canShare?: (data?: ShareData) => boolean };
    if (typeof nav.share === "function" && nav.canShare?.({ files: [file] })) {
      try {
        await nav.share({
          title: input.title || "Arthic result card",
          text: input.shareText,
          files: [file],
        });
        onStatus("Result card shared.");
        return "shared";
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          onStatus("");
          return "cancelled";
        }
      }
    }
  }

  try {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  } catch {
    onStatus("The result card could not be saved. Try again.");
    return "error";
  }
  onStatus("Result card saved. Attach it to your WhatsApp group.");
  return "saved";
}
