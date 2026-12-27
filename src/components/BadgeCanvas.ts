import type { PilgrimageGroup } from "@/types/pilgrimage";
import { getTheme, type ThemeId } from "@/lib/themes";

export type BadgeFormat = "story" | "square";
export type BadgeTier = "gold" | "silver" | "mixed";

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawMandala(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;

  const rings = [1, 0.88, 0.72, 0.56, 0.38];
  rings.forEach((r, idx) => {
    ctx.beginPath();
    ctx.lineWidth = idx === 0 ? 2.5 : 1.3;
    ctx.arc(0, 0, radius * r, 0, Math.PI * 2);
    ctx.stroke();
  });

  for (let i = 0; i < 16; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 16);
    ctx.beginPath();
    ctx.lineWidth = 1.6;
    ctx.moveTo(0, -radius * 0.42);
    ctx.bezierCurveTo(
      radius * 0.14,
      -radius * 0.65,
      radius * 0.14,
      -radius * 0.88,
      0,
      -radius * 1.0
    );
    ctx.bezierCurveTo(
      -radius * 0.14,
      -radius * 0.88,
      -radius * 0.14,
      -radius * 0.65,
      0,
      -radius * 0.42
    );
    ctx.stroke();
    ctx.restore();
  }

  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 12);
    ctx.beginPath();
    ctx.lineWidth = 1.2;
    ctx.moveTo(0, -radius * 0.25);
    ctx.lineTo(radius * 0.12, -radius * 0.55);
    ctx.lineTo(0, -radius * 0.68);
    ctx.lineTo(-radius * 0.12, -radius * 0.55);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawCornerFlourish(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  sx: number,
  sy: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, size);
  ctx.lineTo(0, 0);
  ctx.lineTo(size, 0);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(14, size * 0.72);
  ctx.lineTo(14, 14);
  ctx.lineTo(size * 0.72, 14);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(14, 14, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(" ");
  let line = "";
  let cy = y;
  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + " ";
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, cy);
      line = words[n] + " ";
      cy += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line.trim(), x, cy);
  return cy;
}

export async function renderBadgeCanvas(
  canvas: HTMLCanvasElement,
  params: {
    group: PilgrimageGroup;
    pilgrimName: string;
    completedCount: number;
    verifiedCount?: number;
    totalCount: number;
    completedDate?: string;
    format: BadgeFormat;
    tier?: BadgeTier;
    themeId?: ThemeId;
  }
): Promise<void> {
  const {
    group,
    pilgrimName,
    completedCount,
    verifiedCount = completedCount,
    totalCount,
    completedDate,
    format,
    tier = verifiedCount > 0 ? "gold" : "silver",
    themeId = "all",
  } = params;
  const activeTheme = getTheme(themeId);
  const resolvedTier: BadgeTier =
    tier ??
    (verifiedCount > 0 && completedCount > verifiedCount
      ? "mixed"
      : verifiedCount > 0
      ? "gold"
      : completedCount > 0
      ? "silver"
      : "gold");
  const isSilver = resolvedTier === "silver";
  const isMixed = resolvedTier === "mixed";
  const displayCount = resolvedTier === "gold" ? verifiedCount : completedCount;
  const isStory = format === "story";
  const W = 1080;
  const H = isStory ? 1920 : 1080;
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const isUnlocked = displayCount >= totalCount && totalCount > 0;

  // Metallic palettes:
  // - Gold: royal gold outer & inner
  // - Mixed (both verified & past visits): ROYAL GOLD outer border/bezel + STERLING SILVER inner
  // - Silver: sterling silver outer & inner
  const outerPrimary = isSilver ? "#F1F5F9" : "#FFF1C2";
  const outerMid = isSilver ? "#CBD5E1" : "#D4AF37";
  const outerDeep = isSilver ? "#64748B" : "#B45309";
  const innerPrimary = isSilver || isMixed ? "#F8FAFC" : "#FFF1C2";
  const innerMid = isSilver || isMixed ? "#CBD5E1" : "#D4AF37";
  const innerDeep = isSilver || isMixed ? "#64748B" : "#B45309";
  const outerFrameColor = isSilver ? "#CBD5E1" : isMixed ? "#D4AF37" : activeTheme.canvasFrame;
  const innerFrameColor = isSilver || isMixed ? "#CBD5E1" : activeTheme.canvasFrame;
  const accentText = isSilver ? "#E2E8F0" : isMixed ? "#F1F5F9" : activeTheme.primary;
  const labelAccent = isSilver || isMixed ? "#CBD5E1" : activeTheme.canvasAccent;

  try {
    await document.fonts?.ready;
  } catch {
    // fallback gracefully
  }

  const probe = document.createElement("span");
  probe.className = "font-display";
  probe.style.position = "absolute";
  probe.style.opacity = "0";
  document.body.appendChild(probe);
  const displayFont = getComputedStyle(probe).fontFamily || '"Yatra One", Georgia, serif';
  probe.className = "font-sanskrit";
  const sanskritFont = getComputedStyle(probe).fontFamily || '"Tiro Devanagari Sanskrit", Georgia, serif';
  probe.className = "font-sans";
  const bodyFont = getComputedStyle(probe).fontFamily || '"Plus Jakarta Sans", system-ui, sans-serif';
  document.body.removeChild(probe);

  // Load iconic group artwork
  const artwork = await loadImage(group.image);

  // Background deep sacred gradient (Silver uses cool moonlit platinum wash; Gold uses warm deity palette)
  const bg = ctx.createRadialGradient(
    W / 2,
    isStory ? H * 0.42 : H * 0.46,
    60,
    W / 2,
    H / 2,
    isStory ? 1150 : 760
  );
  bg.addColorStop(0, (isSilver ? "#CBD5E1" : activeTheme.primary) + "36");
  bg.addColorStop(0.35, isSilver ? "#18212E" : activeTheme.canvasBgTop);
  bg.addColorStop(0.75, isSilver ? "#0E151F" : activeTheme.canvasBgMid);
  bg.addColorStop(1, isSilver ? "#070B11" : activeTheme.canvasBgBot);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative background artwork wash
  if (artwork) {
    ctx.save();
    ctx.globalAlpha = isSilver ? 0.12 : 0.16;
    const scale = Math.max(W / artwork.width, H / artwork.height);
    const dw = artwork.width * scale;
    const dh = artwork.height * scale;
    ctx.drawImage(artwork, (W - dw) / 2, (H - dh) / 2, dw, dh);
    ctx.restore();
    const vig = ctx.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, isStory ? 1100 : 720);
    vig.addColorStop(0, isSilver ? "rgba(15, 23, 35, 0.45)" : "rgba(26, 6, 9, 0.45)");
    vig.addColorStop(1, isSilver ? "rgba(7, 11, 17, 0.94)" : "rgba(12, 3, 5, 0.92)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }

  // Central Circular Medallion Seal (faces & central subject cropped proportionally, NEVER squished!)
  const sealY = isStory ? 745 : 430;
  const sealR = isStory ? 220 : 144;

  drawMandala(
    ctx,
    W / 2,
    sealY,
    isStory ? 445 : 310,
    isSilver || isMixed ? "rgba(203, 213, 225, 0.22)" : "rgba(246, 215, 118, 0.22)"
  );

  // Double temple frame — for Mixed: Gold outer frame, Sterling Silver inner frame!
  const pad = isStory ? 54 : 40;
  ctx.strokeStyle = outerFrameColor;
  ctx.lineWidth = isMixed ? 6 : 4;
  ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);

  ctx.strokeStyle = isMixed ? innerFrameColor + "CC" : innerFrameColor + "70";
  ctx.lineWidth = isMixed ? 3 : 2;
  ctx.strokeRect(pad + 18, pad + 18, W - (pad + 18) * 2, H - (pad + 18) * 2);

  const cSize = isStory ? 74 : 56;
  const flourishColor = isSilver ? "#E2E8F0" : isMixed ? "#F6D776" : activeTheme.primary;
  drawCornerFlourish(ctx, pad + 8, pad + 8, 1, 1, cSize, flourishColor);
  drawCornerFlourish(ctx, W - pad - 8, pad + 8, -1, 1, cSize, flourishColor);
  drawCornerFlourish(ctx, pad + 8, H - pad - 8, 1, -1, cSize, flourishColor);
  drawCornerFlourish(ctx, W - pad - 8, H - pad - 8, -1, -1, cSize, flourishColor);

  ctx.textAlign = "center";

  // Top Header — Sacred invocation from deity theme
  ctx.fillStyle = isSilver ? "#E2E8F0" : isMixed ? "#F6D776" : activeTheme.primary;
  ctx.font = `600 ${isStory ? 34 : 24}px ${sanskritFont}`;
  ctx.fillText(activeTheme.canvasMantra, W / 2, isStory ? 170 : 106);

  // Refined tier emblem pill (short, dignified — no clunky technical words!)
  const tierLabel = isMixed
    ? "✦  GOLD  •  SILVER"
    : isSilver
    ? "◇  SILVER SEAL"
    : "✦  GOLD SEAL";
  ctx.font = `700 ${isStory ? 22 : 16}px ${bodyFont}`;
  const tPillW = Math.min(W - 220, ctx.measureText(tierLabel).width + 58);
  const tPillH = isStory ? 46 : 34;
  const tPillY = isStory ? 198 : 124;

  ctx.fillStyle = isSilver
    ? "rgba(203, 213, 225, 0.16)"
    : isMixed
    ? "rgba(203, 213, 225, 0.18)"
    : "rgba(212, 175, 55, 0.22)";
  ctx.strokeStyle = isSilver
    ? "rgba(226, 232, 240, 0.72)"
    : isMixed
    ? "rgba(246, 215, 118, 0.90)"
    : "rgba(246, 215, 118, 0.85)";
  ctx.lineWidth = isMixed ? 2.5 : 2;
  ctx.beginPath();
  ctx.roundRect(W / 2 - tPillW / 2, tPillY, tPillW, tPillH, 999);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isSilver || isMixed ? "#F8FAFC" : "#FFF3C4";
  ctx.fillText(tierLabel, W / 2, tPillY + tPillH * 0.66);

  ctx.fillStyle = labelAccent;
  ctx.font = `700 ${isStory ? 22 : 16}px ${bodyFont}`;
  ctx.letterSpacing = "4px";
  ctx.fillText(
    isUnlocked
      ? isSilver || isMixed
        ? "SACRED JOURNEY COMPLETED"
        : "SACRED ACHIEVEMENT UNLOCKED"
      : displayCount >= 1
      ? "PILGRIMAGE MILESTONE"
      : "PILGRIMAGE IN PROGRESS",
    W / 2,
    isStory ? 284 : 186
  );
  ctx.letterSpacing = "0px";

  // Radiant halo behind circular medallion seal
  const halo = ctx.createRadialGradient(
    W / 2,
    sealY,
    sealR * 0.2,
    W / 2,
    sealY,
    sealR * 1.48
  );
  halo.addColorStop(0, (isSilver || isMixed ? "#CBD5E1" : group.accent) + "80");
  halo.addColorStop(0.55, (isSilver || isMixed ? "#475569" : group.accentSecondary) + "48");
  halo.addColorStop(1, "transparent");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(W / 2, sealY, sealR * 1.48, 0, Math.PI * 2);
  ctx.fill();

  // Outer metallic ring bezel (Gold for Gold & Mixed; Sterling Silver for Silver)
  const sealGrad = ctx.createLinearGradient(
    W / 2 - sealR,
    sealY - sealR,
    W / 2 + sealR,
    sealY + sealR
  );
  sealGrad.addColorStop(0, outerPrimary);
  sealGrad.addColorStop(0.45, outerMid);
  sealGrad.addColorStop(1, outerDeep);

  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = sealGrad;
  ctx.beginPath();
  ctx.arc(W / 2, sealY, sealR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // For Mixed tier, draw a crisp brushed Sterling Silver inner bezel band inside the Gold outer border!
  const innerR = isMixed ? sealR - 22 : sealR - 14;
  if (isMixed) {
    const innerRingGrad = ctx.createLinearGradient(
      W / 2 - (sealR - 11),
      sealY - (sealR - 11),
      W / 2 + (sealR - 11),
      sealY + (sealR - 11)
    );
    innerRingGrad.addColorStop(0, innerPrimary);
    innerRingGrad.addColorStop(0.5, innerMid);
    innerRingGrad.addColorStop(1, innerDeep);
    ctx.fillStyle = innerRingGrad;
    ctx.beginPath();
    ctx.arc(W / 2, sealY, sealR - 11, 0, Math.PI * 2);
    ctx.fill();
  }

  // Clip square-cropped focal center (face / main deity) cleanly inside the circle — NEVER squished!
  ctx.save();
  ctx.beginPath();
  ctx.arc(W / 2, sealY, innerR, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (artwork) {
    // True 1:1 aspect-preserving cover crop so the painting keeps 100% natural proportions!
    const sqSide = Math.min(artwork.width, artwork.height);
    const sx = (artwork.width - sqSide) / 2;
    // Bias upward slightly if taller than wide so faces/crowns stay centered inside the circle
    const sy =
      artwork.height > artwork.width
        ? (artwork.height - sqSide) * 0.16
        : 0;
    const dSize = innerR * 2;
    ctx.drawImage(
      artwork,
      sx,
      sy,
      sqSide,
      sqSide,
      W / 2 - innerR,
      sealY - innerR,
      dSize,
      dSize
    );
    if (displayCount === 0) {
      ctx.fillStyle = "rgba(18, 12, 16, 0.42)";
      ctx.fillRect(W / 2 - innerR, sealY - innerR, dSize, dSize);
    }
  } else {
    ctx.fillStyle = isSilver ? "#0F172A" : "#24090E";
    ctx.fillRect(W / 2 - innerR, sealY - innerR, innerR * 2, innerR * 2);
  }
  ctx.restore();

  ctx.strokeStyle = isSilver
    ? "rgba(241, 245, 249, 0.45)"
    : "rgba(255, 241, 194, 0.40)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(W / 2, sealY, innerR, 0, Math.PI * 2);
  ctx.stroke();

  // Radial progress arc on the outer bezel when still in progress
  if (!isUnlocked && totalCount > 0 && displayCount > 0) {
    const pct = Math.min(1, displayCount / totalCount);
    ctx.strokeStyle = isSilver ? "#F8FAFC" : activeTheme.primary;
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(
      W / 2,
      sealY,
      sealR - 7,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * pct
    );
    ctx.stroke();
    ctx.lineCap = "butt";
  }

  // Group Sanskrit Title
  const titleY = isStory ? 1068 : 644;
  ctx.fillStyle = accentText;
  ctx.font = `400 ${isStory ? 44 : 30}px ${sanskritFont}`;
  ctx.fillText(group.badgeSanskrit, W / 2, titleY);

  // Badge Title (Silver gradient for Silver & Mixed interior; Gold gradient for Gold)
  const headlineGrad = ctx.createLinearGradient(W / 2 - 340, 0, W / 2 + 340, 0);
  if (isSilver || isMixed) {
    headlineGrad.addColorStop(0, "#FFFFFF");
    headlineGrad.addColorStop(0.5, "#E2E8F0");
    headlineGrad.addColorStop(1, "#94A3B8");
  } else {
    headlineGrad.addColorStop(0, "#FFF3C4");
    headlineGrad.addColorStop(0.5, "#F6D776");
    headlineGrad.addColorStop(1, "#FF9933");
  }
  ctx.fillStyle = headlineGrad;
  ctx.font = `400 ${isStory ? 82 : 58}px ${displayFont}`;
  ctx.fillText(group.badgeTitle, W / 2, titleY + (isStory ? 92 : 64));

  // Clean group name pill — no clunky "VERIFIED" or "LOGGED" labels!
  const pillY = titleY + (isStory ? 136 : 94);
  const pillText = `${group.title.toUpperCase()}  •  ${displayCount} / ${totalCount}`;
  ctx.font = `700 ${isStory ? 25 : 18}px ${bodyFont}`;
  const pillW = Math.min(W - 180, ctx.measureText(pillText).width + 62);
  const pillH = isStory ? 58 : 44;

  ctx.fillStyle =
    isSilver || isMixed
      ? "rgba(203, 213, 225, 0.14)"
      : "rgba(212, 175, 55, 0.16)";
  ctx.strokeStyle = isMixed
    ? "rgba(246, 215, 118, 0.78)"
    : isSilver
    ? "rgba(226, 232, 240, 0.65)"
    : "rgba(246, 215, 118, 0.65)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(W / 2 - pillW / 2, pillY, pillW, pillH, 999);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isSilver || isMixed ? "#F8FAFC" : "#FDF4DF";
  ctx.fillText(pillText, W / 2, pillY + pillH * 0.64);

  // Clean, devotional subtitle — zero awkward "verified / unverified" copy!
  const remaining = Math.max(0, totalCount - displayCount);
  const subtitleText = isUnlocked
    ? group.badgeSubtitle
    : displayCount >= 1
    ? `${displayCount} of ${totalCount} sacred sites visited — ${remaining} more to complete this yatra`
    : `${totalCount} sacred site${totalCount === 1 ? "" : "s"} await on this pilgrimage`;

  ctx.fillStyle =
    isSilver || isMixed
      ? "rgba(241, 245, 249, 0.88)"
      : "rgba(253, 244, 223, 0.88)";
  ctx.font = `400 ${isStory ? 31 : 22}px ${bodyFont}`;
  wrapText(
    ctx,
    subtitleText,
    W / 2,
    pillY + (isStory ? 126 : 82),
    W - 210,
    isStory ? 44 : 30
  );

  // Pilgrim award block
  const awardY = isStory ? 1515 : 886;
  ctx.fillStyle =
    isSilver || isMixed
      ? "rgba(226, 232, 240, 0.72)"
      : "rgba(246, 215, 118, 0.72)";
  ctx.font = `600 ${isStory ? 24 : 18}px ${bodyFont}`;
  ctx.fillText(isUnlocked ? "AWARDED TO" : "PILGRIM", W / 2, awardY);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 ${isStory ? 54 : 38}px ${bodyFont}`;
  ctx.fillText(pilgrimName.trim() || "Devoted Yatri", W / 2, awardY + (isStory ? 64 : 46));

  ctx.fillStyle = labelAccent;
  ctx.font = `600 ${isStory ? 24 : 18}px ${bodyFont}`;
  ctx.fillText(
    isUnlocked
      ? completedDate
        ? `Completed on ${completedDate}`
        : "Sacred Seal Earned"
      : displayCount >= 1
      ? `${Math.round((displayCount / Math.max(1, totalCount)) * 100)}% Journey Complete`
      : `Locked Preview • 0% Complete`,
    W / 2,
    awardY + (isStory ? 112 : 80)
  );

  // Footer watermark — pure & timeless
  ctx.fillStyle = isSilver ? "#E2E8F0" : isMixed ? "#F6D776" : activeTheme.primary;
  ctx.font = `400 ${isStory ? 34 : 24}px ${displayFont}`;
  ctx.fillText("पुण्य यात्रा  •  Punya Yatra", W / 2, H - (isStory ? 135 : 88));

  ctx.fillStyle =
    isSilver || isMixed
      ? "rgba(203, 213, 225, 0.65)"
      : "rgba(215, 194, 163, 0.65)";
  ctx.font = `500 ${isStory ? 20 : 15}px ${bodyFont}`;
  ctx.fillText(
    "Sacred Pilgrimages of Bharat",
    W / 2,
    H - (isStory ? 96 : 62)
  );
}
