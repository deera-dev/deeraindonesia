import { Card, CardBody, CardHeader, CardTitle } from "../../../shared/components/ui/Card";

interface SectionProps {
  step: number;
  title: string;
  hint?: string;
  children: React.ReactNode;
}

export function Section({ step, title, hint, children }: SectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <span className="mr-2 text-gold-soft">{step}.</span>
          {title}
        </CardTitle>
        {hint && <p className="mt-1 text-xs text-text-muted">{hint}</p>}
      </CardHeader>
      <CardBody>{children}</CardBody>
    </Card>
  );
}
