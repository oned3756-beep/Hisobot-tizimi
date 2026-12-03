import { describe, it, expect, vi, afterEach } from "vitest";
import {
  buildMessage,
  buildVoucherSoldMessage,
  buildVoucherRedeemedMessage,
  escapeHtml,
  formatDateTimeTashkent,
  sendTelegramMessage,
  type ReportNotification,
  type VoucherSoldNotification,
  type VoucherRedeemedNotification,
} from "./telegram";

describe("escapeHtml", () => {
  it("escapes HTML special characters", () => {
    expect(escapeHtml("<b>Tour & Co</b>")).toBe("&lt;b&gt;Tour &amp; Co&lt;/b&gt;");
  });

  it("leaves plain text unchanged", () => {
    expect(escapeHtml("Kanatka yo'li")).toBe("Kanatka yo'li");
  });
});

describe("buildMessage", () => {
  const base: ReportNotification = {
    objectNameUz: "Kanatka yo'li",
    date: "2026-07-16",
    visitorCount: 42,
    cashAmount: 150000,
    cardAmount: 80000,
    transferAmount: 20000,
    qrAmount: 10000,
    totalAmount: 260000,
    organizations: [],
  };

  it("includes the object name, date, and totals", () => {
    const msg = buildMessage(base);
    expect(msg).toContain("Kanatka yo'li");
    expect(msg).toContain("2026-07-16");
    expect(msg).toContain("42");
    expect(msg).toContain("260,000");
  });

  it("lists organization breakdown when present", () => {
    const msg = buildMessage({
      ...base,
      organizations: [{ name: "ABC Tour", visitorCount: 20 }],
    });
    expect(msg).toContain("ABC Tour: 20");
  });

  it("omits the comment line when there is no comment", () => {
    const msg = buildMessage(base);
    expect(msg).not.toContain("📝");
  });

  it("includes and escapes the comment when present", () => {
    const msg = buildMessage({ ...base, comment: "<script>alert(1)</script>" });
    expect(msg).toContain("📝");
    expect(msg).not.toContain("<script>");
    expect(msg).toContain("&lt;script&gt;");
  });

  it("escapes organization names to prevent HTML injection", () => {
    const msg = buildMessage({
      ...base,
      organizations: [{ name: "<b>Evil</b>", visitorCount: 1 }],
    });
    expect(msg).not.toContain("<b>Evil</b>");
  });
});

describe("formatDateTimeTashkent", () => {
  it("formats UTC dates in Asia/Tashkent (UTC+5)", () => {
    const d = new Date("2026-12-03T15:25:00.000Z");
    expect(formatDateTimeTashkent(d)).toBe("2026-12-03 20:25");
  });

  it("formats midnight cleanly as 00:xx", () => {
    const d = new Date("2026-12-03T19:05:00.000Z");
    expect(formatDateTimeTashkent(d)).toBe("2026-12-04 00:05");
  });
});

describe("buildVoucherSoldMessage", () => {
  const baseVoucher: VoucherSoldNotification = {
    code: "ABCD-2345",
    objectNameUz: "Kanatka yo'li",
    serviceName: "Kattalar chiptasi",
    organizationNameUz: "ABC Tour",
    cashierUsername: "kassir1",
    guestCount: 3,
    cashAmount: 100000,
    cardAmount: 50000,
    transferAmount: 0,
    qrAmount: 0,
    totalAmount: 150000,
    soldAt: new Date("2026-12-03T15:25:00.000Z"),
  };

  it("includes all sold voucher fields and non-zero payments", () => {
    const msg = buildVoucherSoldMessage(baseVoucher);
    expect(msg).toContain("Yangi vaucher sotildi");
    expect(msg).toContain("<code>ABCD-2345</code>");
    expect(msg).toContain("Kanatka yo'li");
    expect(msg).toContain("Kattalar chiptasi");
    expect(msg).toContain("ABC Tour");
    expect(msg).toContain("kassir1");
    expect(msg).toContain("Mehmon soni: 3");
    expect(msg).toContain("Naqd: 100,000 so'm");
    expect(msg).toContain("Karta: 50,000 so'm");
    expect(msg).not.toContain("Perechisleniye");
    expect(msg).not.toContain("QR-kod");
    expect(msg).toContain("Jami: <b>150,000 so'm</b>");
    expect(msg).toContain("2026-12-03 20:25");
  });

  it("omits service line when serviceName is null", () => {
    const msg = buildVoucherSoldMessage({ ...baseVoucher, serviceName: null });
    expect(msg).not.toContain("Xizmat:");
  });

  it("escapes HTML special characters in user-supplied fields", () => {
    const msg = buildVoucherSoldMessage({
      ...baseVoucher,
      objectNameUz: "<script>x</script>",
      serviceName: "A & B",
      organizationNameUz: "<b>Org</b>",
      cashierUsername: "user<1>",
    });
    expect(msg).not.toContain("<script>");
    expect(msg).toContain("&lt;script&gt;x&lt;/script&gt;");
    expect(msg).toContain("A &amp; B");
    expect(msg).toContain("&lt;b&gt;Org&lt;/b&gt;");
    expect(msg).toContain("user&lt;1&gt;");
  });
});

describe("buildVoucherRedeemedMessage", () => {
  const baseRedeemed: VoucherRedeemedNotification = {
    code: "WXYZ-6789",
    objectNameUz: "Kanatka yo'li",
    serviceName: "VIP",
    organizationNameUz: "ABC Tour",
    redeemedByUsername: "xodim1",
    guestCount: 2,
    totalAmount: 200000,
    usedAt: new Date("2026-12-03T16:10:00.000Z"),
  };

  it("includes redeemed voucher details", () => {
    const msg = buildVoucherRedeemedMessage(baseRedeemed);
    expect(msg).toContain("Vaucher qabul qilindi");
    expect(msg).toContain("<code>WXYZ-6789</code>");
    expect(msg).toContain("Kanatka yo'li");
    expect(msg).toContain("VIP");
    expect(msg).toContain("ABC Tour");
    expect(msg).toContain("Qabul qildi: xodim1");
    expect(msg).toContain("Mehmon soni: 2");
    expect(msg).toContain("200,000 so'm");
    expect(msg).toContain("2026-12-03 21:10");
  });
});

describe("sendTelegramMessage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns ok: true when Telegram responds ok", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, result: { message_id: 1 } }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await sendTelegramMessage("123:TOKEN", "-100123", "Hello");
    expect(res).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.telegram.org/bot123:TOKEN/sendMessage",
      expect.objectContaining({
        method: "POST",
      }),
    );
  });

  it("returns Telegram error description when API fails", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({
        ok: false,
        description: "Forbidden: bot is not a member of the channel chat",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await sendTelegramMessage("123:TOKEN", "-100123", "Hello");
    expect(res).toEqual({
      ok: false,
      error: "Forbidden: bot is not a member of the channel chat",
    });
  });
});
