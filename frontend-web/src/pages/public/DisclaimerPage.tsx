import { LegalDocumentView } from "../../components/common/LegalDocumentView";
import { usePreferences } from "../../contexts/PreferencesContext";

export function DisclaimerPage() {
  const { t } = usePreferences();
  return (
    <LegalDocumentView
      title={t.legal.disclaimer.title}
      subtitle={t.legal.disclaimer.subtitle}
      sections={t.legal.disclaimer.sections}
    />
  );
}
