import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { useTracker } from '../hooks/useTracker.js';
import { useTheme } from '../hooks/useTheme.js';
import { Card } from '../components/ui/Card.jsx';
import { CategoryManager } from '../components/categories/CategoryManager.jsx';
import { DataManagement } from '../components/settings/DataManagement.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';

const THEME_OPTIONS = [
  { value: 'light', label: 'Light', icon: Sun, description: 'Always light' },
  { value: 'dark', label: 'Dark', icon: Moon, description: 'Always dark' },
  { value: 'system', label: 'System', icon: Monitor, description: 'Match device' },
];

function AppearancePanel() {
  const state = useTracker();
  const { theme, setTheme } = useTheme(state.settings.theme);

  return (
    <Card>
      <div className="border-b border-border px-4 py-3 sm:px-5">
        <h2 className="text-md font-semibold text-text">Appearance</h2>
        <p className="text-sm text-text-muted">Choose how the app looks on this device.</p>
      </div>
      <div className="grid grid-cols-1 gap-2 p-4 sm:grid-cols-3 sm:p-5">
        {THEME_OPTIONS.map((option) => {
          const Icon = option.icon;
          const active = theme === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => setTheme(option.value)}
              aria-pressed={active}
              className={[
                'flex items-center gap-2.5 rounded-field border px-3 py-2.5 text-left transition-colors',
                active
                  ? 'border-primary bg-primary-soft'
                  : 'border-border hover:border-border-strong hover:bg-surface-hover',
              ].join(' ')}
            >
              <span
                className={[
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-field',
                  active ? 'bg-primary text-primary-fg' : 'bg-surface-muted text-text-muted',
                ].join(' ')}
                aria-hidden="true"
              >
                <Icon size={14} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-text">{option.label}</span>
                <span className="block text-xs text-text-muted">{option.description}</span>
              </span>
              {active ? <Check size={14} className="shrink-0 text-primary" aria-hidden="true" /> : null}
            </button>
          );
        })}
      </div>
    </Card>
  );
}

export function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Appearance, categories, and your data." />

      <div className="space-y-2.5 sm:space-y-3">
        <AppearancePanel />

        <Card>
          <CategoryManager />
        </Card>

        <Card>
          <div className="border-b border-border px-4 py-3 sm:px-5">
            <h2 className="text-md font-semibold text-text">Data management</h2>
            <p className="text-sm text-text-muted">
              Everything is stored in this browser only. Back it up before switching devices.
            </p>
          </div>
          <DataManagement />
        </Card>
      </div>
    </>
  );
}