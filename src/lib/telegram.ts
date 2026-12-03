export type ReportNotification = {
  objectNameUz: string;
  date: string;
  visitorCount: number;
  cashAmount: number;
  cardAmount: number;
  transferAmount: number;
  qrAmount: number;
  totalAmount: number;
  comment?: string;
  organizations: { name: string; visitorCount: number }[];
};

export type VoucherSoldNotification = {
  code: string;
  objectNameUz: string;
  serviceName?: string | null;
  organizationNameUz: string;
  cashierUsername: string;
  guestCount: number;
  cashAmount: number;
  cardAmount: number;
  transferAmount: number;
  qrAmount: number;
  totalAmount: number;
  soldAt: Date | string;
};

export type VoucherRedeemedNotification = {
  code: string;
  objectNameUz: string;
  serviceName?: string | null;
  organizationNameUz: string;
  redeemedByUsername: string;
  guestCount: number;
  totalAmount: number;
  usedAt: Date | string;
};

export type TelegramSendResult =
  | { ok: true }
  | { ok: false; error: string };

function formatNumber(n: number) {
  return n.toLocaleString("en-US");
}

export function formatDateTimeTashkent(value: Date | string): string {
  if (typeof value === "string") return value;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tashkent",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(value);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  const hour = get("hour") === "24" ? "00" : get("hour");
  return `${get("year")}-${get("month")}-${get("day")} ${hour}:${get("minute")}`;
}

export function buildMessage(r: ReportNotification): string {
  const lines = [
    `📋 <b>${escapeHtml(r.objectNameUz)}</b>`,
    `Sana: ${r.date}`,
    `Odam soni: ${r.visitorCount}`,
  ];
  for (const org of r.organizations) {
    lines.push(`  • ${escapeHtml(org.name)}: ${org.visitorCount}`);
  }
  lines.push(
    `💰 Naqd: ${formatNumber(r.cashAmount)}`,
    `💳 Karta: ${formatNumber(r.cardAmount)}`,
    `🏦 Perechisleniye: ${formatNumber(r.transferAmount)}`,
    `📱 QR-kod: ${formatNumber(r.qrAmount)}`,
    `💵 Jami: ${formatNumber(r.totalAmount)}`,
  );
  if (r.comment) {
    lines.push(`📝 ${escapeHtml(r.comment)}`);
  }
  return lines.join("\n");
}

export function buildVoucherSoldMessage(v: VoucherSoldNotification): string {
  const lines = [
    `🎟️ <b>Yangi vaucher sotildi</b>`,
    `🔑 Kod: <code>${escapeHtml(v.code)}</code>`,
    `📍 Obyekt: <b>${escapeHtml(v.objectNameUz)}</b>`,
  ];
  if (v.serviceName) {
    lines.push(`🏷️ Xizmat: ${escapeHtml(v.serviceName)}`);
  }
  lines.push(
    `🏢 Tashkilot: ${escapeHtml(v.organizationNameUz)}`,
    `👤 Kassir: ${escapeHtml(v.cashierUsername)}`,
    `👥 Mehmon soni: ${v.guestCount}`,
  );
  if (v.cashAmount > 0) {
    lines.push(`💰 Naqd: ${formatNumber(v.cashAmount)} so'm`);
  }
  if (v.cardAmount > 0) {
    lines.push(`💳 Karta: ${formatNumber(v.cardAmount)} so'm`);
  }
  if (v.transferAmount > 0) {
    lines.push(`🏦 Perechisleniye: ${formatNumber(v.transferAmount)} so'm`);
  }
  if (v.qrAmount > 0) {
    lines.push(`📱 QR-kod: ${formatNumber(v.qrAmount)} so'm`);
  }
  lines.push(
    `💵 Jami: <b>${formatNumber(v.totalAmount)} so'm</b>`,
    `🕒 Vaqt: ${escapeHtml(formatDateTimeTashkent(v.soldAt))}`,
  );
  return lines.join("\n");
}

export function buildVoucherRedeemedMessage(
  v: VoucherRedeemedNotification,
): string {
  const lines = [
    `✅ <b>Vaucher qabul qilindi</b>`,
    `🔑 Kod: <code>${escapeHtml(v.code)}</code>`,
    `📍 Obyekt: <b>${escapeHtml(v.objectNameUz)}</b>`,
  ];
  if (v.serviceName) {
    lines.push(`🏷️ Xizmat: ${escapeHtml(v.serviceName)}`);
  }
  lines.push(
    `🏢 Tashkilot: ${escapeHtml(v.organizationNameUz)}`,
    `👤 Qabul qildi: ${escapeHtml(v.redeemedByUsername)}`,
    `👥 Mehmon soni: ${v.guestCount}`,
    `💵 Jami: <b>${formatNumber(v.totalAmount)} so'm</b>`,
    `🕒 Vaqt: ${escapeHtml(formatDateTimeTashkent(v.usedAt))}`,
  );
  return lines.join("\n");
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export async function sendTelegramMessage(
  token: string,
  chatId: string,
  text: string,
): Promise<TelegramSendResult> {
  try {
    const res = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
        signal: AbortSignal.timeout(8000),
      },
    );
    const body = (await res.json().catch(() => null)) as {
      ok?: boolean;
      description?: string;
    } | null;

    if (!res.ok || body?.ok === false) {
      return {
        ok: false,
        error: body?.description || `HTTP ${res.status}`,
      };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

async function loadTelegramConfig() {
  const { getEffectiveTelegramConfig } = await import("@/lib/telegramSettings");
  return getEffectiveTelegramConfig();
}

export async function notifyReportSaved(
  report: ReportNotification,
): Promise<void> {
  try {
    const cfg = await loadTelegramConfig();
    if (!cfg.botToken || !cfg.reportChatId) return;

    const result = await sendTelegramMessage(
      cfg.botToken,
      cfg.reportChatId,
      buildMessage(report),
    );
    if (!result.ok) {
      console.error("Telegram report notification failed:", result.error);
    }
  } catch (err) {
    console.error("Telegram report notification failed:", err);
  }
}

export async function notifyVoucherSold(
  voucher: VoucherSoldNotification,
): Promise<void> {
  try {
    const cfg = await loadTelegramConfig();
    if (!cfg.notifyOnVoucherSold || !cfg.botToken || !cfg.voucherChatId) return;

    const result = await sendTelegramMessage(
      cfg.botToken,
      cfg.voucherChatId,
      buildVoucherSoldMessage(voucher),
    );
    if (!result.ok) {
      console.error("Telegram voucher sold notification failed:", result.error);
    }
  } catch (err) {
    console.error("Telegram voucher sold notification failed:", err);
  }
}

export async function notifyVoucherRedeemed(
  voucher: VoucherRedeemedNotification,
): Promise<void> {
  try {
    const cfg = await loadTelegramConfig();
    if (!cfg.notifyOnVoucherRedeemed || !cfg.botToken || !cfg.voucherChatId) {
      return;
    }

    const result = await sendTelegramMessage(
      cfg.botToken,
      cfg.voucherChatId,
      buildVoucherRedeemedMessage(voucher),
    );
    if (!result.ok) {
      console.error(
        "Telegram voucher redeemed notification failed:",
        result.error,
      );
    }
  } catch (err) {
    console.error("Telegram voucher redeemed notification failed:", err);
  }
}
