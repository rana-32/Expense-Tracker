import { useEffect, useId, useRef, useState } from 'react';
import { CATEGORY_COLORS, CATEGORY_ICONS, CATEGORY_ICON_KEYS } from '../../lib/categories.js';
import { NAME_MAX_LENGTH, validateCategoryForm } from '../../lib/validation.js';
import { addCategory, updateCategory } from '../../store/trackerStore.js';
import { Modal } from '../ui/Modal.jsx';
import { Button } from '../ui/Button.jsx';
import { Field, Input } from '../ui/Field.jsx';
import { useToast } from '../ui/Toast.jsx';
import { CategoryIcon } from './CategoryIcon.jsx';

export function CategoryFormModal({ open, onClose, category = null, categories, suggestedColor }) {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', color: CATEGORY_COLORS[0], icon: 'tag' });
  const [errors, setErrors] = useState({});
  const nameRef = useRef(null);
  const uid = useId();
  const isEdit = Boolean(category);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      category
        ? { name: category.name, color: category.color, icon: category.icon }
        : { name: '', color: suggestedColor || CATEGORY_COLORS[0], icon: 'tag' }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, category?.id]);

  const submit = (event) => {
    event.preventDefault();
    const result = validateCategoryForm(form, { categories, editingId: category?.id });

    if (!result.valid) {
      setErrors(result.errors);
      if (result.errors.name) nameRef.current?.focus();
      return;
    }

    try {
      if (isEdit) {
        updateCategory(category.id, result.values);
        toast.success('Category updated.');
      } else {
        addCategory(result.values);
        toast.success('Category added.');
      }
      onClose(true);
    } catch (error) {
      toast.error(error?.message || 'Could not save the category.');
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => onClose(false)}
      title={isEdit ? 'Edit category' : 'New category'}
      description={
        isEdit ? 'Rename it or change its look.' : 'Custom categories sit alongside the defaults.'
      }
      footer={
        <>
          <Button variant="secondary" onClick={() => onClose(false)} fullWidth className="sm:w-auto">
            Cancel
          </Button>
          <Button type="submit" form={`category-form-${uid}`} fullWidth className="sm:w-auto">
            {isEdit ? 'Save changes' : 'Add category'}
          </Button>
        </>
      }
    >
      <form id={`category-form-${uid}`} onSubmit={submit} noValidate className="space-y-3.5">
        <Field label="Name" htmlFor="category-name" error={errors.name} required>
          <Input
            id="category-name"
            ref={nameRef}
            data-autofocus
            value={form.name}
            onChange={(event) => {
              setForm((current) => ({ ...current, name: event.target.value }));
              if (errors.name) setErrors((current) => ({ ...current, name: undefined }));
            }}
            error={errors.name}
            maxLength={NAME_MAX_LENGTH}
            placeholder="For example: Transport"
            autoComplete="off"
          />
        </Field>

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-text">Color</span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Category color">
            {CATEGORY_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setForm((current) => ({ ...current, color }))}
                aria-label={`Color ${color}`}
                aria-pressed={form.color === color}
                className={[
                  'h-7 w-7 rounded-full border-2 transition-transform',
                  form.color === color
                    ? 'scale-110 border-text'
                    : 'border-transparent hover:scale-105',
                ].join(' ')}
                style={{ backgroundColor: color }}
              >
                {form.color === color ? <span className="sr-only">Selected</span> : null}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-text">Icon</span>
          <div className="grid grid-cols-5 gap-1 sm:grid-cols-8" role="group" aria-label="Category icon">
            {CATEGORY_ICON_KEYS.map((iconKey) => {
              const Icon = CATEGORY_ICONS[iconKey].icon;
              const active = form.icon === iconKey;
              return (
                <button
                  key={iconKey}
                  type="button"
                  onClick={() => setForm((current) => ({ ...current, icon: iconKey }))}
                  aria-label={CATEGORY_ICONS[iconKey].label}
                  aria-pressed={active}
                  title={CATEGORY_ICONS[iconKey].label}
                  className={[
                    'flex h-8 items-center justify-center rounded-field border transition-colors',
                    active
                      ? 'border-primary bg-primary-soft text-primary'
                      : 'border-border text-text-muted hover:bg-surface-hover',
                  ].join(' ')}
                >
                  <Icon size={14} aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-field bg-surface-muted px-2.5 py-2">
          <CategoryIcon category={{ ...form, color: form.color }} size="sm" />
          <span className="text-sm font-medium text-text">{form.name || 'Preview'}</span>
        </div>
      </form>
    </Modal>
  );
}