/** How domains are sold. One record. */
export interface DomainSettingInterface {
  /** Always "domains", so there is only one. */
  key: string;
  /** Added to the yearly cost. Null until an admin sets it: none are sold. */
  markupPercent: number | null;
  /** Without the first dot, in the order customers see them. */
  endings: string[];
}

export const DEFAULT_ENDINGS = ["com", "id", "my.id", "net", "org"];
