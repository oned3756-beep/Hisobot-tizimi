"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { telegramSettingsSchema } from "@/lib/validation";
import {
  getEffectiveTelegramConfig,
  upsertTelegramSettings,
} from "@/lib/telegramSettings";
import { formatDateTimeTashkent, sendTelegramMessage } from "@/lib/telegram";

export type TelegramSettingsFormState = {
  success: boolean;
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export type TelegramTestState = {
  success: boolean;
  error?: string;
  target?: "voucher" | "report";
};

async function isAdmin(): Promise<boolean> {
  const session = await auth();
  return !!session?.user && session.user.role === "ADMIN";
}

export async function saveTelegramSettingsAction(
  _prevState: TelegramSettingsFormState,
  formData: FormData,
): Promise<TelegramSettingsFormState> {
  if (!(await isAdmin())) {
    return { success: false, error: "Ruxsat yo'q" };
  }

  const parsed = telegramSettingsSchema.safeParse({
    botToken: String(formData.get("botToken") ?? ""),
    clearBotToken: formData.get("clearBotToken") === "on",
    voucherChatId: String(formData.get("voucherChatId") ?? ""),
    reportChatId: String(formData.get("reportChatId") ?? ""),
    notifyOnVoucherSold: formData.get("notifyOnVoucherSold") === "on",
    notifyOnVoucherRedeemed: formData.get("notifyOnVoucherRedeemed") === "on",
  });

  if (!parsed.success) {
    return {
      success: false,
      error: "Ma'lumotlarda xatolik bor",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    await upsertTelegramSettings(parsed.data);
  } catch (err) {
    console.error("Failed to save Telegram settings:", err);
    return { success: false, error: "Sozlamalarni saqlashda xatolik yuz berdi" };
  }

  revalidatePath("/admin/telegram");
  return { success: true };
}

export async function testTelegramAction(
  _prevState: TelegramTestState,
  formData: FormData,
): Promise<TelegramTestState> {
  if (!(await isAdmin())) {
    return { success: false, error: "Ruxsat yo'q" };
  }

  const rawTarget = formData.get("target");
  const target: "voucher" | "report" =
    rawTarget === "report" ? "report" : "voucher";

  const cfg = await getEffectiveTelegramConfig();
  const chatId = target === "report" ? cfg.reportChatId : cfg.voucherChatId;

  if (!cfg.botToken) {
    return {
      success: false,
      target,
      error: "Bot token kiritilmagan. Avval tokenni kiritib saqlang.",
    };
  }
  if (!chatId) {
    return {
      success: false,
      target,
      error: "Kanal ID kiritilmagan. Avval kanal ID'ni kiritib saqlang.",
    };
  }

  const now = formatDateTimeTashkent(new Date());
  const label =
    target === "report" ? "Kunlik hisobotlar kanali" : "Vaucherlar kanali";
  const text = [
    `🧪 <b>Test xabar — Hisobot tizimi</b>`,
    `📢 ${label} muvaffaqiyatli ulandi!`,
    `🕒 Vaqt: ${now}`,
  ].join("\n");

  const result = await sendTelegramMessage(cfg.botToken, chatId, text);
  if (!result.ok) {
    return {
      success: false,
      target,
      error: `Telegram xatoligi: ${result.error}`,
    };
  }

  return { success: true, target };
}
