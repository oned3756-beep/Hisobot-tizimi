import { getDictionary } from "@/lib/i18n/getLocale";
import { getTelegramSettingsForAdmin } from "@/lib/telegramSettings";
import TelegramSettingsForm from "@/components/TelegramSettingsForm";

export default async function AdminTelegramPage() {
  const [{ t }, settings] = await Promise.all([
    getDictionary(),
    getTelegramSettingsForAdmin(),
  ]);

  return (
    <div className="max-w-2xl">
      <h1 className="mb-4 text-lg font-semibold text-slate-900">
        {t.telegramTitle}
      </h1>
      <TelegramSettingsForm settings={settings} t={t} />
    </div>
  );
}
