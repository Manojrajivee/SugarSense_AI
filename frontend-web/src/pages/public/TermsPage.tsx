import { LegalDocumentView } from "../../components/common/LegalDocumentView";
import { usePreferences } from "../../contexts/PreferencesContext";

export function TermsPage() {
  const { t } = usePreferences();
  return (
    <LegalDocumentView
      title={t.legal.terms.title}
      subtitle={t.legal.terms.subtitle}
      sections={t.legal.terms.sections}
    />
  );
}
