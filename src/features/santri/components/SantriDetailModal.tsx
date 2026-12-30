import {
  SantriDetailDrawer,
  type SantriDetailDrawerProps,
} from "./SantriDetailDrawer";

export type SantriDetailModalProps = SantriDetailDrawerProps;

export function SantriDetailModal(props: SantriDetailModalProps) {
  return <SantriDetailDrawer {...props} />;
}
