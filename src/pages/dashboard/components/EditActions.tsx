import { Button } from '@shared-components/ui';

interface EditActionsProps {
  onCancel: () => void;
  saving: boolean;
  saveLabel?: string;
  /**
   * Block the save while the form holds something the API will reject.
   * A refused PATCH surfaces as a generic toast with no pointer to the field
   * that caused it, so it is worth catching one step earlier.
   */
  disabled?: boolean;
}

export function EditActions({ onCancel, saving, saveLabel = 'Save', disabled = false }: EditActionsProps) {
  return (
    <div className="pv-form-actions">
      <Button onClick={onCancel} disabled={saving}>Cancel</Button>
      <Button type="submit" variant="primary" icon="check" loading={saving} disabled={disabled}>{saveLabel}</Button>
    </div>
  );
}
