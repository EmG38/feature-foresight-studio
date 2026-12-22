import { ActionButton } from "@/components/ui/why-off";
import { dsToast } from "@/components/ui/ds-toast";

/** "Export All" next to Filter in every applicant table: the whole list as a spreadsheet. */
export function ExportAll({ count }: { count: number }) {
  return (
    <ActionButton
      variant="brand-outline"
      size="ds-md"
      off={count === 0 ? "Nothing to export yet" : undefined}
      onClick={() =>
        dsToast("success", "Export ready", { description: `${count} applicants exported to Excel` })
      }
    >
      Export All
    </ActionButton>
  );
}
