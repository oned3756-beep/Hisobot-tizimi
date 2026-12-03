"use client";

import { useActionState } from "react";
import {
  saveTelegramSettingsAction,
  testTelegramAction,
  type TelegramSettingsFormState,
  type TelegramTestState,
} from "@/lib/actions/telegram";
import type { AdminTelegramSettingsView } from "@/lib/telegramSettings";
import type { Dictionary } from "@/lib/i18n/dictionaries";

const initialSaveState: TelegramSettingsFormState = { success: false };
const initialTestState: TelegramTestState = { success: false };

export default function TelegramSettingsForm({
  settings,
  t,
}: {
  settings: AdminTelegramSettingsView;
  t: Dictionary;
}) {
  const [saveState, saveAction, savePending] = useActionState(
    saveTelegramSettingsAction,
    initialSaveState,
  );
  const [testState, testAction, testPending] = useActionState(
    testTelegramAction,
    initialTestState,
  );

  const isVoucherActive =
    settings.hasEffectiveBotToken &&
    !!settings.effectiveVoucherChatId &&
    (settings.notifyOnVoucherSold || settings.notifyOnVoucherRedeemed);

  const fieldError = (field: string) => saveState.fieldErrors?.[field]?.[0];

  return (
    <div className="space-y-6">
      <div
        className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
          isVoucherActive
            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
            : "border-amber-200 bg-amber-50 text-amber-800"
        }`}
      >
        <div className="flex items-center gap-2 font-medium">
          <span
            className={`inline-block h-2.5 w-2.5 rounded-full ${
              isVoucherActive ? "bg-emerald-500" : "bg-amber-500"
            }`}
          />
          <span>
            {isVoucherActive
              ? t.telegramStatusActive
              : t.telegramStatusInactive}
          </span>
        </div>
        {settings.effectiveVoucherChatId && (
          <span className="font-mono text-xs opacity-80">
            {settings.effectiveVoucherChatId}
          </span>
        )}
      </div>

      <form
        action={saveAction}
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        {saveState.error && (
          <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {saveState.error}
          </div>
        )}
        {saveState.success && (
          <div className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            {t.telegramSaved}
          </div>
        )}

        <div>
          <label
            htmlFor="botToken"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            {t.telegramBotToken}
          </label>
          {settings.hasDbBotToken && settings.maskedDbBotToken && (
            <div className="mb-2 flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-slate-700">
                {t.telegramBotTokenSaved}: {settings.maskedDbBotToken}
              </span>
              <label className="flex items-center gap-1.5 text-red-600">
                <input
                  key={`clear-${settings.maskedDbBotToken}`}
                  type="checkbox"
                  name="clearBotToken"
                  className="rounded border-slate-300"
                />
                <span>{t.telegramBotTokenClear}</span>
              </label>
            </div>
          )}
          {!settings.hasDbBotToken && settings.hasEnvBotToken && (
            <p className="mb-2 text-xs text-emerald-700">
              {t.telegramEnvFallback} (<code>TELEGRAM_BOT_TOKEN</code>)
            </p>
          )}
          <input
            key={`token-${settings.maskedDbBotToken ?? "empty"}`}
            id="botToken"
            name="botToken"
            type="password"
            autoComplete="new-password"
            placeholder={t.telegramBotTokenPlaceholder}
            className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-slate-500 focus:outline-none"
          />
          {settings.hasDbBotToken && (
            <p className="mt-1 text-xs text-slate-500">
              {t.telegramBotTokenKeepHint}
            </p>
          )}
          {fieldError("botToken") && (
            <p className="mt-1 text-xs text-red-600">
              {fieldError("botToken")}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="voucherChatId"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            {t.telegramVoucherChatId}
          </label>
          <input
            key={`vchat-${settings.dbVoucherChatId}`}
            id="voucherChatId"
            name="voucherChatId"
            type="text"
            defaultValue={settings.dbVoucherChatId}
            placeholder={t.telegramVoucherChatIdPlaceholder}
            className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-slate-500 focus:outline-none"
          />
          <p className="mt-1 text-xs text-slate-500">
            {t.telegramVoucherChatIdHint}
          </p>
          {!settings.dbVoucherChatId && settings.effectiveVoucherChatId && (
            <p className="mt-1 text-xs text-emerald-700">
              {t.telegramEnvFallback}:{" "}
              <code>{settings.effectiveVoucherChatId}</code>
            </p>
          )}
          {fieldError("voucherChatId") && (
            <p className="mt-1 text-xs text-red-600">
              {fieldError("voucherChatId")}
            </p>
          )}
        </div>

        <fieldset className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <legend className="px-1 text-xs font-medium text-slate-600">
            {t.telegramEventsTitle}
          </legend>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              key={`sold-${settings.notifyOnVoucherSold}`}
              type="checkbox"
              name="notifyOnVoucherSold"
              defaultChecked={settings.notifyOnVoucherSold}
              className="rounded border-slate-300"
            />
            <span>{t.telegramNotifyVoucherSold}</span>
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              key={`redeemed-${settings.notifyOnVoucherRedeemed}`}
              type="checkbox"
              name="notifyOnVoucherRedeemed"
              defaultChecked={settings.notifyOnVoucherRedeemed}
              className="rounded border-slate-300"
            />
            <span>{t.telegramNotifyVoucherRedeemed}</span>
          </label>
        </fieldset>

        <div>
          <label
            htmlFor="reportChatId"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            {t.telegramReportChatId}
          </label>
          <input
            key={`rchat-${settings.dbReportChatId}`}
            id="reportChatId"
            name="reportChatId"
            type="text"
            defaultValue={settings.dbReportChatId}
            placeholder={t.telegramVoucherChatIdPlaceholder}
            className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-slate-500 focus:outline-none"
          />
          <p className="mt-1 text-xs text-slate-500">
            {t.telegramReportChatIdHint}
          </p>
          {!settings.dbReportChatId && settings.envReportChatId && (
            <p className="mt-1 text-xs text-emerald-700">
              {t.telegramEnvFallback}: <code>{settings.envReportChatId}</code>
            </p>
          )}
          {fieldError("reportChatId") && (
            <p className="mt-1 text-xs text-red-600">
              {fieldError("reportChatId")}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={savePending}
          className="rounded-md bg-slate-900 px-5 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:opacity-50"
        >
          {savePending ? t.saving : t.save}
        </button>
      </form>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">
          {t.telegramTestTitle}
        </h2>
        <div className="flex flex-wrap gap-3">
          <form action={testAction}>
            <input type="hidden" name="target" value="voucher" />
            <button
              type="submit"
              disabled={testPending}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              {testPending ? t.telegramTestSending : t.telegramTestVoucherBtn}
            </button>
          </form>

          {settings.effectiveReportChatId && (
            <form action={testAction}>
              <input type="hidden" name="target" value="report" />
              <button
                type="submit"
                disabled={testPending}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                {testPending ? t.telegramTestSending : t.telegramTestReportBtn}
              </button>
            </form>
          )}
        </div>

        {testState.error && (
          <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {testState.error}
          </p>
        )}
        {testState.success && (
          <p className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            {t.telegramTestSuccess}
          </p>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">
          {t.telegramGuideTitle}
        </h2>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-600">
          <li>{t.telegramGuideStep1}</li>
          <li>{t.telegramGuideStep2}</li>
          <li>{t.telegramGuideStep3}</li>
          <li>{t.telegramGuideStep4}</li>
        </ol>
      </div>
    </div>
  );
}
