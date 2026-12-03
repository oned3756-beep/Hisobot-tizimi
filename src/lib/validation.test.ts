import { describe, it, expect } from "vitest";
import {
  reportSchema,
  objectSchema,
  createUserSchema,
  resetPasswordSchema,
  voucherSchema,
  normalizeTelegramChatId,
  telegramSettingsSchema,
} from "./validation";

describe("reportSchema", () => {
  it("accepts a valid report payload", () => {
    const result = reportSchema.safeParse({
      date: "2026-07-16",
      cashAmount: "150000",
      cardAmount: "80000",
      transferAmount: "0",
      qrAmount: "10000",
      comment: "",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a malformed date", () => {
    const result = reportSchema.safeParse({
      date: "16/07/2026",
      cashAmount: "0",
      cardAmount: "0",
      transferAmount: "0",
      qrAmount: "0",
    });
    expect(result.success).toBe(false);
  });

  it("rejects negative amounts", () => {
    const result = reportSchema.safeParse({
      date: "2026-07-16",
      cashAmount: "-100",
      cardAmount: "0",
      transferAmount: "0",
      qrAmount: "0",
    });
    expect(result.success).toBe(false);
  });
});

describe("objectSchema", () => {
  it("accepts a valid object/organization payload", () => {
    const result = objectSchema.safeParse({
      nameUz: "Kafe",
      nameRu: "Кафе",
      slug: "kafe",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a slug with uppercase or spaces", () => {
    expect(objectSchema.safeParse({ nameUz: "A", nameRu: "A", slug: "Kafe 1" }).success).toBe(false);
    expect(objectSchema.safeParse({ nameUz: "A", nameRu: "A", slug: "KAFE" }).success).toBe(false);
  });

  it("rejects empty names", () => {
    expect(objectSchema.safeParse({ nameUz: "", nameRu: "A", slug: "a" }).success).toBe(false);
  });
});

describe("createUserSchema", () => {
  it("accepts a valid staff account payload", () => {
    const result = createUserSchema.safeParse({
      username: "kafe",
      password: "kafe12345",
      role: "STAFF",
      objectId: "abc123",
    });
    expect(result.success).toBe(true);
  });

  it("accepts a valid cashier account payload with an organizationId", () => {
    const result = createUserSchema.safeParse({
      username: "kassir",
      password: "kassir123",
      role: "CASHIER",
      organizationId: "org123",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a cashier account without an organizationId", () => {
    const result = createUserSchema.safeParse({
      username: "kassir",
      password: "kassir123",
      role: "CASHIER",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a staff account without an objectId", () => {
    const result = createUserSchema.safeParse({
      username: "kafe",
      password: "kafe12345",
      role: "STAFF",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a too-short username or password", () => {
    expect(
      createUserSchema.safeParse({
        username: "ab",
        password: "kafe12345",
        role: "STAFF",
        objectId: "x",
      }).success,
    ).toBe(false);
    expect(
      createUserSchema.safeParse({
        username: "kafe",
        password: "123",
        role: "STAFF",
        objectId: "x",
      }).success,
    ).toBe(false);
  });
});

describe("resetPasswordSchema", () => {
  it("accepts a valid reset payload", () => {
    expect(
      resetPasswordSchema.safeParse({ userId: "abc", password: "newpass1" }).success,
    ).toBe(true);
  });

  it("rejects a too-short password", () => {
    expect(
      resetPasswordSchema.safeParse({ userId: "abc", password: "short" }).success,
    ).toBe(false);
  });
});

describe("voucherSchema", () => {
  it("accepts a valid voucher payload", () => {
    const result = voucherSchema.safeParse({
      objectId: "abc123",
      guestCount: "4",
      cashAmount: "50000",
      cardAmount: "0",
      transferAmount: "0",
      qrAmount: "0",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a guest count below 1", () => {
    const result = voucherSchema.safeParse({
      objectId: "abc123",
      guestCount: "0",
      cashAmount: "50000",
      cardAmount: "0",
      transferAmount: "0",
      qrAmount: "0",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a missing objectId", () => {
    const result = voucherSchema.safeParse({
      objectId: "",
      guestCount: "2",
      cashAmount: "50000",
      cardAmount: "0",
      transferAmount: "0",
      qrAmount: "0",
    });
    expect(result.success).toBe(false);
  });
});

describe("normalizeTelegramChatId & telegramSettingsSchema", () => {
  it("normalizes public and private t.me links", () => {
    expect(normalizeTelegramChatId("https://t.me/my_vouchers")).toBe(
      "@my_vouchers",
    );
    expect(normalizeTelegramChatId("https://t.me/my_vouchers/42")).toBe(
      "@my_vouchers",
    );
    expect(normalizeTelegramChatId("https://t.me/c/2145678901/15")).toBe(
      "-1002145678901",
    );
    expect(normalizeTelegramChatId(" -1001234567890 ")).toBe("-1001234567890");
  });

  it("accepts valid telegram settings and normalizes chat IDs", () => {
    const result = telegramSettingsSchema.safeParse({
      botToken: "123456789:AAHdqTcvCH1vGWJxfSeofSAs0K5PALDsaw",
      clearBotToken: false,
      voucherChatId: "https://t.me/c/2145678901/5",
      reportChatId: "@hisobot_kanali",
      notifyOnVoucherSold: true,
      notifyOnVoucherRedeemed: true,
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.voucherChatId).toBe("-1002145678901");
      expect(result.data.reportChatId).toBe("@hisobot_kanali");
    }
  });

  it("accepts empty token and chat IDs when keeping/clearing settings", () => {
    const result = telegramSettingsSchema.safeParse({
      botToken: "",
      clearBotToken: false,
      voucherChatId: "",
      reportChatId: "",
      notifyOnVoucherSold: true,
      notifyOnVoucherRedeemed: false,
    });
    expect(result.success).toBe(true);
  });

  it("rejects invite links and malformed tokens", () => {
    expect(
      telegramSettingsSchema.safeParse({
        botToken: "not-a-token",
        clearBotToken: false,
        voucherChatId: "-1001234567890",
        reportChatId: "",
        notifyOnVoucherSold: true,
        notifyOnVoucherRedeemed: true,
      }).success,
    ).toBe(false);

    expect(
      telegramSettingsSchema.safeParse({
        botToken: "",
        clearBotToken: false,
        voucherChatId: "https://t.me/+abcdef123456",
        reportChatId: "",
        notifyOnVoucherSold: true,
        notifyOnVoucherRedeemed: true,
      }).success,
    ).toBe(false);
  });
});
