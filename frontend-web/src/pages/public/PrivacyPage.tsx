import { LegalDocumentView } from "../../components/common/LegalDocumentView";
import { usePreferences } from "../../contexts/PreferencesContext";

export function PrivacyPage() {
  const { t } = usePreferences();
  return (
    <LegalDocumentView
      title={t.legal.privacy.title}
      subtitle={t.legal.privacy.subtitle}
      sections={t.legal.privacy.sections}
    />
  );
}
