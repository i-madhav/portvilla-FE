import { StepActions } from '../components/StepActions';
import { StepForm, type StepProps } from '../components/StepForm';

/** Placeholder: this screen is being rebuilt. */
export function DescribeStep({ flow }: StepProps) {
  return <StepForm flow={flow}><StepActions flow={flow} /></StepForm>;
}
