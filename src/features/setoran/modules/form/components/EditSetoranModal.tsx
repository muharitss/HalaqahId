import { type SetoranPayload, type SetoranRecord } from "../../../types";
import { EditSetoranSheet } from "./EditSetoranSheet";

interface EditSetoranModalProps {
  isOpen: boolean;
  onClose: () => void;
  setoran: SetoranRecord | null;
  onSubmit: (
    id: number,
    payload: Partial<SetoranPayload>
  ) => Promise<{ success: boolean; offlineQueued?: boolean }>;
}

export function EditSetoranModal(props: EditSetoranModalProps) {
  return <EditSetoranSheet {...props} />;
}
