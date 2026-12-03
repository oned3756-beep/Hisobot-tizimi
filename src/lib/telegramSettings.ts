import { prisma } from "@/lib/prisma";

const DEFAULT_ID = "default";

export type EffectiveTelegramConfig = {
  botToken: string | null;
  voucherChatId: string | null;
  reportChatId: string | null;
  notifyOnVoucherSold: boolean;
  notifyOnVoucherRedeemed: boolean;
};

export type AdminTelegramSettingsView = {
  hasDbBotToken: boolean;
  maskedDbBotToken: string | null;
  hasEnvBotToken: boolean;
  hasEffectiveBotToken: boolean;
  dbVoucherChatId: string;
  dbReportChatId: string;
  envVoucherChatId: string | null;
  envReportChatId: string | null;
  effectiveVoucherChatId: string | null;
  effectiveReportChatId: string | null;
  notifyOnVoucherSold: boolean;
  notifyOnVoucherRedeemed: boolean;
};

export function maskBotToken(token: string): string {
  const trimmed = token.trim();
  const colonIndex = trimmed.indexOf(":");
  if (colonIndex > 0 && trimmed.length - colonIndex > 10) {
    const prefix = trimmed.slice(0, colonIndex + 4);
    const suffix = trimmed.slice(-4);
    return `${prefix}...${suffix}`;
  }
  if (trimmed.length > 8) {
    return `${trimmed.slice(0, 4)}...${trimmed.slice(-4)}`;
  }
  return "****";
}

function isMissingTableError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as {
    code?: string;
    message?: string;
    cause?: { code?: string };
  };
  if (e.code === "P2021") return true;
  if (e.cause?.code === "42P01") return true;
  if (
    typeof e.message === "string" &&
    e.message.includes("TelegramSettings") &&
    e.message.includes("does not exist")
  ) {
    return true;
  }
  return false;
}

async function ensureTelegramSettingsTable(): Promise<void> {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "TelegramSettings" (
      "id" TEXT NOT NULL DEFAULT 'default',
      "botToken" TEXT,
      "reportChatId" TEXT,
      "voucherChatId" TEXT,
      "notifyOnVoucherSold" BOOLEAN NOT NULL DEFAULT true,
      "notifyOnVoucherRedeemed" BOOLEAN NOT NULL DEFAULT true,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "TelegramSettings_pkey" PRIMARY KEY ("id")
    )
  `);
}

async function getRow() {
  try {
    return await prisma.telegramSettings.findUnique({
      where: { id: DEFAULT_ID },
    });
  } catch (err) {
    if (isMissingTableError(err)) {
      await ensureTelegramSettingsTable();
      return null;
    }
    throw err;
  }
}

function cleanEnv(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export async function getEffectiveTelegramConfig(): Promise<EffectiveTelegramConfig> {
  let row = null;
  try {
    row = await getRow();
  } catch (err) {
    console.error("Failed to load TelegramSettings from DB, using env fallback:", err);
  }

  const envBotToken = cleanEnv(process.env.TELEGRAM_BOT_TOKEN);
  const envVoucherChatId = cleanEnv(process.env.TELEGRAM_VOUCHER_CHAT_ID);
  const envReportChatId = cleanEnv(process.env.TELEGRAM_CHAT_ID);

  const dbBotToken = cleanEnv(row?.botToken ?? undefined);
  const dbVoucherChatId = cleanEnv(row?.voucherChatId ?? undefined);
  const dbReportChatId = cleanEnv(row?.reportChatId ?? undefined);

  return {
    botToken: dbBotToken ?? envBotToken,
    voucherChatId: dbVoucherChatId ?? envVoucherChatId ?? envReportChatId,
    reportChatId: dbReportChatId ?? envReportChatId,
    notifyOnVoucherSold: row ? row.notifyOnVoucherSold : true,
    notifyOnVoucherRedeemed: row ? row.notifyOnVoucherRedeemed : true,
  };
}

export async function getTelegramSettingsForAdmin(): Promise<AdminTelegramSettingsView> {
  const row = await getRow();

  const envBotToken = cleanEnv(process.env.TELEGRAM_BOT_TOKEN);
  const envVoucherChatId = cleanEnv(process.env.TELEGRAM_VOUCHER_CHAT_ID);
  const envReportChatId = cleanEnv(process.env.TELEGRAM_CHAT_ID);

  const dbBotToken = cleanEnv(row?.botToken ?? undefined);
  const dbVoucherChatId = cleanEnv(row?.voucherChatId ?? undefined);
  const dbReportChatId = cleanEnv(row?.reportChatId ?? undefined);

  return {
    hasDbBotToken: !!dbBotToken,
    maskedDbBotToken: dbBotToken ? maskBotToken(dbBotToken) : null,
    hasEnvBotToken: !!envBotToken,
    hasEffectiveBotToken: !!(dbBotToken ?? envBotToken),
    dbVoucherChatId: dbVoucherChatId ?? "",
    dbReportChatId: dbReportChatId ?? "",
    envVoucherChatId,
    envReportChatId,
    effectiveVoucherChatId: dbVoucherChatId ?? envVoucherChatId ?? envReportChatId,
    effectiveReportChatId: dbReportChatId ?? envReportChatId,
    notifyOnVoucherSold: row ? row.notifyOnVoucherSold : true,
    notifyOnVoucherRedeemed: row ? row.notifyOnVoucherRedeemed : true,
  };
}

export async function upsertTelegramSettings(input: {
  botToken: string;
  clearBotToken: boolean;
  voucherChatId: string;
  reportChatId: string;
  notifyOnVoucherSold: boolean;
  notifyOnVoucherRedeemed: boolean;
}): Promise<void> {
  const trimmedToken = input.botToken.trim();
  const voucherChatId = input.voucherChatId.trim() || null;
  const reportChatId = input.reportChatId.trim() || null;

  const updateData: {
    botToken?: string | null;
    voucherChatId: string | null;
    reportChatId: string | null;
    notifyOnVoucherSold: boolean;
    notifyOnVoucherRedeemed: boolean;
  } = {
    voucherChatId,
    reportChatId,
    notifyOnVoucherSold: input.notifyOnVoucherSold,
    notifyOnVoucherRedeemed: input.notifyOnVoucherRedeemed,
  };

  if (input.clearBotToken) {
    updateData.botToken = null;
  } else if (trimmedToken) {
    updateData.botToken = trimmedToken;
  }

  const createData = {
    id: DEFAULT_ID,
    botToken: input.clearBotToken ? null : trimmedToken || null,
    voucherChatId,
    reportChatId,
    notifyOnVoucherSold: input.notifyOnVoucherSold,
    notifyOnVoucherRedeemed: input.notifyOnVoucherRedeemed,
  };

  const runUpsert = () =>
    prisma.telegramSettings.upsert({
      where: { id: DEFAULT_ID },
      update: updateData,
      create: createData,
    });

  try {
    await runUpsert();
  } catch (err) {
    if (isMissingTableError(err)) {
      await ensureTelegramSettingsTable();
      await runUpsert();
      return;
    }
    throw err;
  }
}
