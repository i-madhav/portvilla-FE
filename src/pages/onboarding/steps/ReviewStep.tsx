import { Button, Skeleton } from '@shared-components/ui';
import type { GeneratedSection, ProfileDataResponseDto, ProfileDraftResponseDto } from '@typings/profileApi';
import { DraftReview } from '@pages/public-profile/slides/deck/DraftReview';
import { StepHeader } from '../components/StepHeader';

interface ReviewStepProps {
  result: ProfileDraftResponseDto;
  /** The profile Describe created; the review counts against it. */
  profile: ProfileDataResponseDto | null;
  accepting: boolean;
  onAccept: (sections: GeneratedSection[]) => void;
  onRegenerate: () => void;
  onFixByHand: () => void;
}

/**
 * Review (plan §10): the drafted deck on the owner's player, what to keep,
 * and what was left out. **Accept** saves the chosen sections, **Regenerate**
 * drafts again, **Fix by hand** goes to the dashboard's Knowledge tabs with
 * nothing more saved.
 */
export function ReviewStep({ result, profile, accepting, onAccept, onRegenerate, onFixByHand }: ReviewStepProps) {
  return (
    <div className="pv-step-form">
      <StepHeader
        title="Your deck, drafted"
        subtitle="This is what visitors will see and what your agent will say. Walk through it, keep what is right, and change anything later."
      />

      {profile ? (
        <DraftReview
          result={result}
          profile={profile}
          accepting={accepting}
          onAccept={onAccept}
          secondaryActions={
            <>
              <Button size="lg" icon="refresh" onClick={onRegenerate} disabled={accepting}>Regenerate</Button>
              <Button variant="tertiary" onClick={onFixByHand} disabled={accepting}>Fix by hand</Button>
            </>
          }
        />
      ) : (
        <Skeleton height={320} shape="tile" />
      )}
    </div>
  );
}
