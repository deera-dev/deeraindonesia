import { Card, CardBody, CardHeader, CardTitle } from "../../../shared/components/ui/Card";

interface SectionProps {
  title: string;
  hint?: string;
  children: React.ReactNode;
}

export function Section({ title, hint, children }: SectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {hint && <p className="mt-1 text-xs text-aurum-text-muted">{hint}</p>}
      </CardHeader>
      <CardBody>{children}</CardBody>
    </Card>
  );
}
