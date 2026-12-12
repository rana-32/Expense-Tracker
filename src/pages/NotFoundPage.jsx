import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { EmptyState } from '../components/ui/States.jsx';

export function NotFoundPage() {
  return (
    <Card>
      <EmptyState
        icon={Compass}
        title="Page not found"
        description="That link does not exist in this app."
        action={
          <Button as="span">
            <Link to="/" className="text-primary-fg">
              Back to dashboard
            </Link>
          </Button>
        }
      />
    </Card>
  );
}