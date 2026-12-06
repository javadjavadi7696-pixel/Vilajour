import { HostShell } from "../../components/HostShell";
import { HostWizard } from "../../components/HostWizard";

export function HostNew() {
  return (
    <HostShell title="افزودن اقامتگاه" active="listings">
      <HostWizard />
    </HostShell>
  );
}
